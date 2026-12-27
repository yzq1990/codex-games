"""Compatibility CLI. Only --run and --build execute trusted project commands."""
import argparse
import json
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from studio.core import LIMIT, ROOT, Project, config_for, overlap, plan, validate
from studio.brief import brief
from studio.runner import execute


def focus(project, targets):
    """Read-only routing. Keep full task history and logs out of the preview."""
    tasks=project.tasks()
    batches=plan(tasks,project)
    by_id={t['id']:t for t in tasks}
    roles=set()
    matches={}
    for target in targets:
        if target in by_id:
            task=by_id[target]
            roles.add(task['owner'])
            selected=[task]
        else:
            roles.add(project.owner(target))
            selected=[t for t in tasks if any(overlap(target,p) for p in t['write'])]
        for t in selected:
            matches[t['id']]=[t['status'],t['check']]
    return dict(next=[t['id'] for t in batches[0]] if batches else [],
                roles=[project.assignment(r) for r in sorted(roles)],
                tasks=matches)


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('paths',nargs='*')
    group=cli.add_mutually_exclusive_group()
    group.add_argument('--brief',metavar='DIR',help='只为首批可调度的单个任务生成派发说明')
    cli.add_argument('--context',type=Path,help='用 JSON 文件或 - (标准输入) 提供本次 brief')
    for option in ['project','plan','run','build','focus']:
        group.add_argument('--'+option,metavar='DIR')
    args=cli.parse_args()
    try:
        if args.context and not args.brief:
            cli.error('--context 仅用于 --brief')
        if args.brief:
            if len(args.paths)!=1:
                cli.error('--brief 需要项目目录和一个任务 ID')
            context=None
            if args.context:
                context=json.loads(sys.stdin.read() if str(args.context)=='-' else args.context.read_text())
                if not isinstance(context,dict):
                    cli.error('--context 需要 JSON 对象')
            print(json.dumps(brief(Project(args.brief),args.paths[0],context),ensure_ascii=False))
            return
        folder=args.focus or args.project or args.plan or args.run or args.build
        if not folder and not args.paths:
            print('通过项目校验',*[str(p) for p in sorted(validate())])
            return
        project=Project(folder or config_for(ROOT)['defaultProject'])
        if args.focus:
            print(json.dumps(focus(project,args.paths),ensure_ascii=False))
        elif args.paths:
            if args.run or args.build or args.plan:
                cli.error('路径预览请使用 --project')
            for i,role in enumerate(sorted({project.owner(p) for p in args.paths})):
                print(i//LIMIT+1,json.dumps(project.assignment(role),ensure_ascii=False))
        elif args.build:
            if not project.build:
                cli.error('未登记构建命令')
            result=project.command(project.build)
            print(result['detail'])
            if not result['ok']:
                raise SystemExit(1)
        elif args.run:
            tasks=project.tasks()
            for role in {t['owner'] for t in tasks if t['status']=='ready'}:
                project.assignment(role)
            report=execute(tasks,project.check,lambda *_:None,project=project)
            print(json.dumps(report,indent=2,ensure_ascii=False))
            if report['status']!='done':
                raise SystemExit(1)
        else:
            print([[t['id'] for t in b] for b in plan(project.tasks(),project)])
    except (ValueError,KeyError,OSError,TypeError) as e:
        cli.error(str(e))


if __name__=='__main__':
    main()
