"""Project policy tests. Use the parent planner, skill resolver and brief renderer."""
import sys
from pathlib import Path
from unittest.mock import patch

GAME = Path(__file__).resolve().parents[1]
ROOT = GAME.parents[1]
sys.path.insert(0, str(ROOT))
from studio.core import LIMIT, Project, plan, conflict
from studio.brief import brief
from scripts.studio import focus

project = Project(GAME.relative_to(ROOT))
tasks = project.tasks()
by_id = {t['id']: t for t in tasks}


def render(task):
    # Check archived handoff examples in isolation without reactivating the queue.
    sample = dict(task, status='ready', depends_on=[])
    with patch.object(project, 'tasks', return_value=[sample]):
        return brief(project, sample['id'])


def validate_queue(items):
    batches = plan(items, project)
    busy = [t for t in items if t['status'] in ('running', 'review')]
    assert len(busy) <= LIMIT
    done = {t['id'] for t in items if t['status'] == 'done'}
    for i, task in enumerate(busy):
        assert set(task['depends_on']) <= done, task['id']
        assert not any(conflict(task, other) for other in busy[:i]), task['id']
    for task in items:
        if task['status'] == 'blocked':
            assert task.get('blocker', '').strip(), task['id']
        if task['status'] in ('ready', 'running', 'review') or 'brief' in task:
            message = render(task)
            assert message.get('fork_turns') == 'none' or message.get('producer') == task['id']
        if task['status'] == 'ready':
            assert not any(by_id[d]['status'] in ('blocked', 'proposed') for d in task['depends_on']), task['id']
    if any(t['status'] == 'ready' for t in items) and not busy:
        assert batches, '存在待办但无可调度任务'
    for task in (batches[0] if batches else []):
        brief(project, task['id'])
    return batches


for role in project.roles:
    project.assignment(role)
for task_id in ('R-06', 'R-07', 'R-08', 'QA-LEGACY'):
    assert by_id[task_id]['status'] == 'blocked', '旧发行目标需先重定范围 ' + task_id
actual = validate_queue(tasks)
assert project.owner('docs/GDD.md') == 'designer'
assert project.owner('src/systems/yard.ts') == 'systems'
assert project.owner('src/art/yard.ts') == 'artist'
assert project.owner('tests/yard-01.mjs') == 'qa'
assert 'QA-CURRENT' in focus(project, ['tests/yard-01.mjs'])['tasks']
assert 'QA-CURRENT' in focus(project, ['reports/yard/walk.mjs'])['tasks']
for task_id in ('LIFE-01', 'LIFE-ART', 'LIFE-TOWN', 'FOLK-01', 'FOLK-ART', 'YARD-01', 'YARD-ART'):
    note = render(by_id[task_id])
    assert note['fork_turns'] == 'none' and 'docs/STATE.md#' in note['message']
    assert 'contracts' not in by_id[task_id]['read']
assert 'livelihood/SKILL.md' in render(by_id['YARD-01'])['message']
assert render(by_id['QA-CURRENT'])['agent_type'] == 'qa'

# Preserve the complete dependency-graph simulation, including draft edges.
seen = set()
for batch in plan([dict(t, status='ready') for t in tasks], project):
    assert len(batch) <= LIMIT
    assert all(set(t['depends_on']) <= seen for t in batch)
    seen.update(t['id'] for t in batch)
assert len(seen) == len(tasks)

# Two new disjoint tasks must be able to start together after historical work stops.
examples = [dict(by_id[key], id='probe-' + key, depends_on=[], status='ready', evidence=[])
            for key in ('YARD-01', 'YARD-ART')]
assert plan(examples, project) == [examples]
assert not plan([*examples, dict(by_id['R-06'], status='running', depends_on=[]),
                 dict(by_id['R-08'], status='running', depends_on=[])], project)
print(f'{len(tasks)} tasks, {len(project.roles)} roles, next: {[t["id"] for t in actual[0]] if actual else []}')
