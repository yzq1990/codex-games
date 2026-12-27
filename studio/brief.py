"""Render one dispatch from explicit facts. Never inherit transcripts or run checks."""
from .core import ROOT, plan

KINDS = {'implement': '实现', 'search': '检索', 'review': '独立复核',
         'test': '独立测试', 'recent': '依赖近期讨论', 'continue': '主会话接续'}


def brief(project, task_id, context=None):
    tasks = project.tasks()
    batches = plan(tasks, project)
    task = next((t for t in tasks if t['id'] == task_id), None)
    if not task:
        raise ValueError(f'未知任务 {task_id}')
    if not batches or task not in batches[0]:
        raise ValueError(f'{task_id} 不在首批可调度任务中，请核对状态、依赖和冲突')

    data = task.get('brief') if context is None else context
    if not isinstance(data, dict) or not isinstance(data.get('kind'), str) or data['kind'] not in KINDS:
        raise ValueError('请提供 brief.kind 或使用 --context，类型可选 ' + ' / '.join(KINDS))
    kind = data['kind']
    if kind == 'continue':
        return {'producer': task_id, 'reason': '原样接续，主会话直接处理，不委派'}
    if not isinstance(task['goal'], str) or not task['goal'].strip():
        raise ValueError('请补齐任务 goal，需为非空文字')

    role = project.assignment(task['owner'])
    if role['template'] == 'qa' and kind not in ('review', 'test'):
        raise ValueError('qa 独立验收请选择 review 或 test')
    fields = ('decisions', 'pitfalls', 'user_requirements')
    missing = [key for key in fields if not isinstance(data.get(key), list)
               or not all(isinstance(v, str) and v.strip() for v in data[key])]
    if kind == 'recent' and (not isinstance(data.get('summary'), str) or not data['summary'].strip()):
        missing.append('summary')
    if missing:
        raise ValueError('请补齐 brief 字段，确认无相关条目用空数组，近期摘要用非空文字：'
                         + '、'.join(missing))

    def items(values):
        return '；'.join(values) or '无'

    # Keep the scope no wider than the scheduled task, even for one-off context.
    read_only = kind in ('review', 'search') or (kind == 'test' and role['template'] != 'qa')
    reads = task['read'] + (task['write'] if read_only else [])
    writes = [] if read_only else task['write']
    restriction = '禁止任何写入' if read_only else '禁止改动其他路径，不覆盖他人修改'
    action = {'search': '定位相关实现与验证入口', 'review': '独立核对是否达标',
              'test': '独立验证'}.get(kind, '完成')
    if kind == 'test':
        restriction += '，不得修改产品或放宽断言'
    decisions = items(data['decisions'])
    if kind == 'recent':
        decisions += '\n近期讨论摘要｜' + data['summary']

    lines = [
        f"{project.folder.relative_to(ROOT)} · {task_id} · {task['owner']} · {KINDS[kind]}",
        f"1. 目标｜{action}「{task['goal']}」。验收｜{items(task['acceptance'])}。登记检查｜{task['check']}",
        f"2. 范围｜项目内只读 {items(reads)}，可读写 {items(writes)}。{restriction}。"
        f"按需读技能（仓库相对路径）{items(role['skills'])}",
        f"3. 已定决策与原因｜{decisions}",
        f"4. 已知坑与失败方案｜{items(data['pitfalls'])}",
        f"5. 用户要求原话｜{items(data['user_requirements'])}",
        "6. 返回｜结论、改动文件、验证结果（含证据路径和未测项）、不确定点。"
        "缺信息先列明缺项并返回，不猜测，不再委派。"
    ]
    return dict(agent_type=role['template'], fork_turns='none', message='\n'.join(lines))
