import json
import subprocess
import sys
import unittest
from unittest.mock import patch

from studio.brief import brief
from studio.core import ROOT, Project
from usage import dispatch_metrics, usage


class BriefTests(unittest.TestCase):
    def setUp(self):
        self.project = Project('examples/lights')
        self.context = dict(kind='implement', decisions=['按契约保留接口，兼容旧调用'],
                            pitfalls=['直接替换导致旧调用失败'], user_requirements=['保留现有接口'])

    def test_inline_and_template_mapping(self):
        task = self.project.tasks()[0]
        task.update(brief=self.context, evidence=['HUGE_LOG' * 1000])
        with patch.object(self.project, 'tasks', return_value=[task]):
            result = brief(self.project, 'L1')
        self.assertEqual(result['agent_type'], 'gameplay')
        self.assertEqual(result['fork_turns'], 'none')
        msg = result['message']
        for part in [task['goal'], *task['acceptance'], task['check'], *task['write'],
                     *self.context['decisions'], *self.context['pitfalls'],
                     *self.context['user_requirements'], '禁止改动其他路径', 'grid-rules',
                     '改动文件', '验证结果', '不确定点', '不猜测']:
            self.assertIn(part, msg)
        self.assertNotIn('HUGE_LOG', msg)

    def test_missing_context_is_not_invented(self):
        task = self.project.tasks()[0]
        for goal in (' ', 42, {'unknown': True}):
            with patch.object(self.project, 'tasks', return_value=[dict(task, goal=goal)]):
                with self.assertRaisesRegex(ValueError, 'goal'):
                    brief(self.project, 'L1', self.context)
        with self.assertRaisesRegex(ValueError, '--context'):
            brief(self.project, 'L1')
        template = json.loads((ROOT / 'templates/task.json').read_text())
        for data in [template['brief'], dict(kind='implement', decisions='x',
                                             pitfalls=['  '], user_requirements=[None])]:
            with self.assertRaisesRegex(ValueError, 'decisions.*pitfalls.*user_requirements'):
                brief(self.project, 'L1', data)

    def test_read_only_and_qa(self):
        for kind in ('search', 'review', 'test'):
            result = brief(self.project, 'L1', dict(self.context, kind=kind, write=['secret']))
            self.assertEqual(result['fork_turns'], 'none')
            self.assertIn('只读 src/board', result['message'])
            self.assertIn('禁止任何写入', result['message'])
            self.assertNotIn('secret', result['message'])
        trial = Project('examples/trial')
        tasks = trial.tasks()
        for task in tasks[:2]:
            task.update(status='done', evidence=['internal trace'])
        with patch.object(trial, 'tasks', return_value=tasks):
            with self.assertRaisesRegex(ValueError, 'qa'):
                brief(trial, 'C', self.context)
            result = brief(trial, 'C', dict(self.context, kind='test'))
            self.assertEqual(result['agent_type'], 'qa')
            self.assertIn('可读写 reports/trial.json', result['message'])
            self.assertIn('不得修改产品', result['message'])
            self.assertNotIn('internal trace', result['message'])

    def test_recent_and_continuation(self):
        recent = dict(self.context, kind='recent')
        with self.assertRaisesRegex(ValueError, 'summary'):
            brief(self.project, 'L1', recent)
        result = brief(self.project, 'L1', dict(recent, summary='最近决定', fork_turns='all'))
        self.assertEqual(result['fork_turns'], 'none')
        self.assertIn('最近决定', result['message'])
        local = brief(self.project, 'L1', dict(kind='continue'))
        self.assertNotIn('message', local)
        self.assertNotIn('fork_turns', local)

    def test_scheduling_gates(self):
        trial = Project('examples/trial')
        for task_id in ('B', 'unknown'):
            with self.assertRaises(ValueError):
                brief(trial, task_id, self.context)
        task = self.project.tasks()[0]
        for status in ('proposed', 'blocked', 'running', 'review'):
            with patch.object(self.project, 'tasks', return_value=[dict(task, status=status)]):
                with self.assertRaisesRegex(ValueError, '首批'):
                    brief(self.project, 'L1', self.context)

    def test_cli_context_does_not_change_task(self):
        original = self.project.tasks()
        args = [sys.executable, str(ROOT/'scripts/studio.py'), '--brief', 'examples/lights',
                'L1', '--context', '-']
        data = dict(kind='search', decisions=[], pitfalls=[], user_requirements=[])
        result = subprocess.check_output(args, input=json.dumps(data), text=True)
        self.assertEqual(json.loads(result), brief(self.project, 'L1', data))
        self.assertEqual(self.project.tasks(), original)


class DispatchMetricsTests(unittest.TestCase):
    def test_first_input_never_backfilled_from_later_turns(self):
        def local(last, total):
            return json.dumps(dict(type='event_msg', payload=dict(type='token_count',
                info=dict(last_token_usage=last, total_token_usage=total))))

        def completed(stats):
            return json.dumps(dict(type='turn.completed', usage=stats))

        a, b = dict(input_tokens=20), dict(input_tokens=50)
        for lines in [[local(None, a), local(b, b)], [completed(None), completed(b)]]:
            self.assertIsNone(usage(lines)['first_observed_input_tokens'])
        stats = usage([local(None, None), local(a, None)])
        self.assertEqual(stats['first_observed_input_tokens'], 20)
        self.assertIsNone(stats['total_tokens'])

    def test_pair_only_confirmed_dispatches(self):
        def row(role, n):
            turn = json.dumps(dict(type='turn.completed', usage=dict(input_tokens=n)))
            return dict(role=role, usage=usage([turn, turn]))
        rows = [row('producer', 1000), row('A', 20), row('B', 40), row('unrelated', 100)]
        metrics = dispatch_metrics(rows, ['A=0', 'B=2'])
        self.assertEqual(metrics, dict(dispatches=2, missing_first_inputs=0,
                                       mean_first_input_tokens=30, rework_count=2, mean_reworks=1))
        self.assertNotIn('rework_count', rows[-1])
        self.assertEqual(rows[1]['rework_count'], 0)

    def test_missing_or_ambiguous_data(self):
        rows = [dict(role=r, usage=None) for r in ('producer', 'A', 'B', 'B')]
        metrics = dispatch_metrics(rows, ['A=1'])
        self.assertIsNone(metrics['mean_first_input_tokens'])
        self.assertEqual(metrics['missing_first_inputs'], 1)
        for entries in [['A=1', 'A=0'], ['producer=0'], ['A=-1'], ['B=1'], ['Z=0']]:
            with self.assertRaises(ValueError):
                dispatch_metrics(rows, entries)
