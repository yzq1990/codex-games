"""Run trial in a temporary copy. Only approved numeric fields may be reconciled."""
import json
import re
import shutil
import sys
import tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from studio.runner import execute
from studio.core import ROOT, Project, validate

TRIAL=Path('examples/trial')
CATALOG=Path('src/heroes/catalog.mjs')


def run(mode):
    with tempfile.TemporaryDirectory() as tmp:
        base=Path(tmp)
        for folder in [TRIAL,Path('shared')]:
            shutil.copytree(ROOT/folder,base/folder)
        (base/'tests').mkdir()
        for name in ['game.test.mjs','catalog.mjs']:
            shutil.copy(ROOT/'tests'/name,base/'tests')
        gdd=Path('games/cubetrail/docs/GDD.md')
        (base/gdd.parent).mkdir(parents=True)
        shutil.copy(ROOT/gdd,base/gdd)
        shutil.copytree(ROOT/gdd.parent.parent/'contracts', base/gdd.parent.parent/'contracts')
        if mode=='flow':
            page=base/TRIAL/'src/gameplay/main.mjs'
            page.write_text(page.read_text().replace('draw.disabled = true','draw.disabled = false',1))
        catalog=base/TRIAL/CATALOG
        if mode=='cooldown':
            catalog.write_text(catalog.read_text().replace('cooldownSeconds: 4','cooldownSeconds: 99',1))
        if mode=='unknown':
            catalog.write_text(catalog.read_text().replace('烬羽','未知',1))
        project=Project(TRIAL)
        tasks=project.tasks()

        def repair(task,result):
            if task['id']!='A' or task['owner']!='arsenal' or str(CATALOG) not in task['write']:
                return None
            # Only reconcile cooldown values from the design table. Never edit QA.
            design=(base/gdd).read_text()
            values=dict(re.findall(r'^\| (\w+) \|[^\n]+?\| (\d+) 秒 \|',design,re.M))
            changes=[]
            def fix(m):
                key,old=m.group(1,2)
                if key in values and old!=values[key]:
                    changes.append(dict(id=key,old=old,new=values[key]))
                    return m[0][:-len(old)]+values[key]
                return m[0]
            updated=re.sub(r"id: '(\w+)'[^}\n]*?cooldownSeconds: (\d+)\b",fix,catalog.read_text())
            if not changes:
                return None
            role=project.owner(str(CATALOG))
            if role != task['owner']:
                raise ValueError('没有授权任务')
            catalog.write_text(updated)
            return dict(role=role,path=str(CATALOG),changes=changes)

        return execute(tasks,lambda task:project.check(task,base),repair,project=project)


if __name__=='__main__':
    validate()
    expected={
        'clean': {'A':[True],'B':[True],'C':[True]},
        'cooldown': {'A':[False,True],'B':[True],'C':[True]},
        'unknown': {'A':[False]},
        'flow': {'A':[True],'B':[False]},
    }
    report={mode:run(mode) for mode in expected}
    target=ROOT/'reports/trial.json'
    target.parent.mkdir(exist_ok=True)
    target.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    for mode,r in report.items():
        actual={e['task']:[a['ok'] for a in e['attempts']] for e in r['history']}
        print(mode,r['status'],actual)
        status='done' if 'C' in expected[mode] else 'blocked'
        if (actual!=expected[mode] or r['status']!=status
                or any('error' in a for e in r['history'] for a in e['attempts'])
                or any('repair_error' in e for e in r['history'])):
            raise SystemExit('示例结果与预期不符，见 reports/trial.json')
