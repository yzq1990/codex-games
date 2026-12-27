"""Read local token counters only. Never sum repeated cumulative snapshots."""
import argparse
import json
import os
import re
from pathlib import Path


def usage(lines):
    cumulative = None
    first = None
    turns = []
    for line in lines:
        if 'token_count' not in line and 'turn.completed' not in line:
            continue
        item=json.loads(line)
        payload=item.get('payload',{})
        if item.get('type')=='event_msg' and payload.get('type')=='token_count':
            info=payload.get('info') or {}
            # Rate-limit notifications can arrive before the first usage snapshot.
            if first is None and (info.get('total_token_usage') or info.get('last_token_usage')):
                first=info.get('last_token_usage') or {}
            cumulative=info.get('total_token_usage') or cumulative
        elif item.get('type')=='turn.completed':
            if first is None:
                first=item.get('usage') or {}
            if item.get('usage'):
                turns.append(item['usage'])
    records=[cumulative] if cumulative else turns
    initial=(first or {}).get('input_tokens')
    if not records:
        if initial is None:
            return None
        return dict(first_observed_input_tokens=initial, input_tokens=None,
                    cached_input_tokens=None, uncached_input_tokens=None,
                    output_tokens=None, total_tokens=None)
    stats={k:sum(x.get(k,0) for x in records) for k in
           ['input_tokens','cached_input_tokens','output_tokens']}
    stats['uncached_input_tokens']=stats['input_tokens']-stats['cached_input_tokens']
    stats['first_observed_input_tokens']=initial
    stats['total_tokens']=stats['input_tokens']+stats['output_tokens']
    return stats


def current():
    thread=os.environ.get('CODEX_THREAD_ID','')
    if not re.fullmatch('[0-9a-f-]{36}',thread):
        raise SystemExit('请在 Codex 会话内运行或传入 JSONL 文件')
    base=Path(os.environ.get('CODEX_HOME',Path.home()/'.codex'))/'sessions'
    parent=next(base.rglob(f'*-{thread}.jsonl'),None)
    if not parent:
        raise SystemExit('未找到当前会话')
    yield 'producer',parent
    for path in sorted(parent.parent.glob('*.jsonl')):
        if path==parent:
            continue
        with path.open() as f:
            meta=json.loads(next(f,'{}')).get('payload',{})
        source=meta.get('source')
        if isinstance(source,dict):
            agent=source.get('subagent')
            if isinstance(agent,dict):
                child=agent.get('thread_spawn',{})
                if child.get('parent_thread_id')==thread:
                    yield child.get('agent_path') or path.name,path


def dispatch_metrics(rows, entries):
    """Pair observed input with producer-confirmed rework for the same dispatches."""
    measured = {}
    for entry in entries:
        role, _, count = entry.rpartition('=')
        matches = [r for r in rows if r['role'] == role]
        if (not re.fullmatch('[0-9]+', count) or role == 'producer'
                or len(matches) != 1 or role in measured):
            raise ValueError(f'请为唯一子会话指定一次 角色或文件名=非负返工次数：{entry}')
        measured[role] = int(count)
    inputs = []
    for row in rows:
        if row['role'] in measured:
            row['rework_count'] = measured[row['role']]
            value = (row['usage'] or {}).get('first_observed_input_tokens')
            if value is not None:
                inputs.append(value)
    n = len(measured)
    total = sum(measured.values())
    return dict(dispatches=n, missing_first_inputs=n-len(inputs),
                mean_first_input_tokens=sum(inputs)/n if n and len(inputs)==n else None,
                rework_count=total, mean_reworks=total/n if n else None)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('files',nargs='*',type=Path)
    parser.add_argument('--rework', action='append', default=[], metavar='ROLE=N',
                        help='标注一次派发实际退回重做的次数，可重复指定不同子会话')
    args=parser.parse_args()
    files=([(p.name,p) for p in dict.fromkeys(x.resolve() for x in args.files)]
           if args.files else current())
    rows=[]
    for role,path in files:
        with path.open() as f:
            rows.append(dict(role=role,usage=usage(f)))
    report=dict(sessions=rows,known_total=sum(
        r['usage']['total_tokens'] or 0 for r in rows if r['usage']))
    if args.rework:
        try:
            report['dispatch_metrics']=dispatch_metrics(rows,args.rework)
        except ValueError as exc:
            parser.error(str(exc))
    print(json.dumps(report,indent=2))
