"""Validate the studio, preview routing and plan non-conflicting batches."""
import subprocess
import json
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = tomllib.loads((ROOT/'.codex/config.toml').read_text())['agents']
LIMIT = CONFIG['max_concurrent_threads_per_session']


def safe(path):
    p = Path(path)
    if not p.parts or p.is_absolute() or '..' in p.parts:
        raise ValueError(f'非法路径 {path}')
    return p


def overlap(a, b):
    return safe(a).is_relative_to(b) or safe(b).is_relative_to(a)


def conflict(a,b):
    return (a['owner']==b['owner'] or any(
        overlap(x,y) for l,r in [(a,b),(b,a)] for x in l['write']
        for y in r['write']+r['read']))


def plan(tasks, project):
    by_id = {t['id']:t for t in tasks}
    if len(by_id)!=len(tasks):
        raise ValueError('重复任务 ID')
    for t in tasks:
        for key in ['read','write','acceptance','depends_on','evidence']:
            if not isinstance(t[key],list) or not all(isinstance(v,str) and v.strip() for v in t[key]):
                raise ValueError(key)
        if not t['id'] or not t['goal'] or not t['write'] or not t['acceptance']:
            raise ValueError('任务信息不完整')
        if set(t['depends_on'])-by_id.keys():
            raise ValueError('缺少依赖')
        if t.get('check') not in project.checks:
            raise ValueError(f"{t['id']} 未登记验收项")
        for p in t['read']:
            safe(p)
        if any(project.owner(p)!=t['owner'] for p in t['write']):
            raise ValueError(f"{t['id']} 越权写入")
        if t['status'] not in ('proposed','ready','running','review','blocked','done'):
            raise ValueError('未知状态')
        if t['status']=='done' and not t['evidence']:
            raise ValueError('缺少验收证据')
    remaining = dict(by_id)
    while remaining:
        free = [k for k,t in remaining.items() if not (remaining.keys() & set(t['depends_on']))]
        if not free:
            raise ValueError('循环依赖')
        for k in free:
            del remaining[k]
    done = {t['id'] for t in tasks if t['status']=='done'}
    busy = [t for t in tasks if t['status'] in ('running','review')]
    batches = []
    while True:
        batch = []
        for t in tasks:
            if len(batch)+len(busy)>=LIMIT:
                break
            if t['status']=='ready' and t['id'] not in done and set(t['depends_on'])<=done:
                if not any(conflict(t,b) for b in batch+busy):
                    batch.append(t)
        if not batch:
            return batches
        batches.append(batch)
        done.update(t['id'] for t in batch)


def load(folder):
    return [json.loads(p.read_text()) for p in sorted((folder/'tasks').glob('*.json'))]


def config_for(folder):
    file=folder/'studio.json'
    if not file.resolve().is_relative_to(ROOT):
        raise ValueError('项目越出仓库')
    return json.loads(file.read_text())


def valid_command(command):
    return isinstance(command,list) and bool(command) and all(
        isinstance(arg,str) and arg.strip() for arg in command)


class Project:
    """Project roles map logical responsibilities to reusable Codex templates."""
    def __init__(self, folder):
        self.folder=ROOT/safe(folder)
        config=config_for(self.folder)
        self.source=self.folder
        if 'rolesFrom' in config:
            if 'roles' in config:
                raise ValueError('roles 与 rolesFrom 不可同时设置')
            self.source=ROOT/safe(config['rolesFrom'])
            self.roles=config_for(self.source)['roles']
        else:
            self.roles=config['roles']
        self.checks=config['checks']
        self.build=config.get('build')
        self.cwd=config.get('cwd','project')
        if self.cwd not in ('project','workspace'):
            raise ValueError('工作目录无效')
        if not isinstance(self.checks,dict) or not self.checks:
            raise ValueError('缺少检查注册表')
        for key,cmd in self.checks.items():
            if not key or not valid_command(cmd) or cmd==self.build:
                raise ValueError(f'检查命令无效 {key}')
        if self.build is not None and not valid_command(self.build):
            raise ValueError('构建命令无效')
        if not isinstance(self.roles,dict) or not self.roles:
            raise ValueError('缺少角色')
        for name,spec in self.roles.items():
            paths=spec['paths']
            if not isinstance(paths,list) or not paths or not isinstance(spec['skills'],list):
                raise ValueError(f'角色无效 {name}')
            for path in paths:
                safe(path)
        for spec in self.roles.values():
            for path in spec['paths']:
                self.owner(path)

    def owner(self,path):
        p=safe(path)
        matches=[r for r,s in self.roles.items() if any(p.is_relative_to(x) for x in s['paths'])]
        if len(matches)!=1:
            raise ValueError(f'{path} 需要制作人确认职责范围')
        return matches[0]

    def assignment(self,role):
        spec=self.roles[role]
        template=spec.get('template',role)
        if not isinstance(template,str) or not template.isidentifier():
            raise ValueError('无效角色模板')
        file=ROOT/'.codex/agents'/(template+'.toml')
        meta=tomllib.loads(file.read_text())
        if meta['name']!=template or not meta['description'] or not meta['developer_instructions']:
            raise ValueError(file)
        skills=[]
        for skill in spec['skills']:
            if safe(skill).name!=skill:
                raise ValueError('无效技能名')
            local=self.source/'skills'/skill/'SKILL.md'
            path=local if local.is_file() else ROOT/'.agents/skills'/skill/'SKILL.md'
            if f'name: {skill}\n' not in path.read_text():
                raise ValueError(path)
            skills.append(str(path.relative_to(ROOT)))
        return dict(role=role,template=template,skills=skills)

    def command(self,argv,workspace=ROOT):
        cwd=workspace if self.cwd=='workspace' else workspace/self.folder.relative_to(ROOT)
        args=[x.replace('{root}',str(ROOT)) for x in argv]
        result=subprocess.run(args,cwd=cwd,capture_output=True,text=True,timeout=45)
        text=(result.stdout+result.stderr).replace(str(workspace.resolve()),'<workspace>').replace(str(ROOT),'<root>')
        return dict(ok=result.returncode==0,command=argv,detail=text.strip()[:900])

    def check(self,task,workspace=ROOT):
        return self.command(self.checks[task['check']],workspace)

    def tasks(self):
        return load(self.folder)


def validate():
    if CONFIG['max_depth']!=1 or LIMIT<1:
        raise ValueError('并发配置异常')
    projects=set()
    for parent in ('games','examples'):
        for folder in (ROOT/parent).iterdir():
            if (folder/'tasks').is_dir() or (folder/'studio.json').is_file():
                project=Project(folder.relative_to(ROOT))
                for role in project.roles:
                    project.assignment(role)
                plan(project.tasks(),project)
                projects.add(folder.relative_to(ROOT))
    if safe(config_for(ROOT)['defaultProject']) not in projects:
        raise ValueError('未登记默认项目')
    return projects
