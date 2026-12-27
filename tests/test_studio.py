import json
import unittest
from functools import partial
from studio.core import ROOT, LIMIT, plan as schedule, load, Project, validate
from studio.runner import execute as run_tasks

trial=Project('examples/trial')
plan=partial(schedule,project=trial)
execute=partial(run_tasks,project=trial)
owner=trial.owner

from usage import usage


class Studio(unittest.TestCase):
    def setUp(self):
        self.tasks=load(ROOT/'examples/trial')
        self.a,self.b,self.c=self.tasks

    def test_minimal_roles(self):
        self.assertEqual({owner(p) for p in ['src/heroes/a','src/weapons/b']},{'arsenal'})
        self.assertEqual(owner('src/ui/cards.ts'),'artist')
        for p in ['../tests/x','src/heroes/../../etc','/tmp/x','unknown']:
            with self.assertRaises(ValueError):
                owner(p)

    def test_dependencies(self):
        self.assertEqual(plan(self.tasks),[[self.a],[self.b],[self.c]])
        cube=Project('games/cubetrail')
        self.assertEqual(schedule(cube.tasks(),cube),[])
        self.b['status']='blocked'
        self.assertEqual(plan(self.tasks),[[self.a]])

    def test_conflict(self):
        self.b.update(read=[],depends_on=[])
        self.assertEqual(plan(self.tasks),[[self.a,self.b],[self.c]])
        self.b['read']=['src/heroes']
        self.assertEqual(plan(self.tasks),[[self.a],[self.b],[self.c]])

    def test_bad_tasks(self):
        for data in [dict(owner='qa'),dict(depends_on=['C']),dict(depends_on=['X']),
                     dict(id='B'),dict(status='done'),dict(acceptance=[])]:
            with self.assertRaises(ValueError):
                plan([{**self.a,**data},self.b,self.c])

    def test_limit(self):
        extra=[dict(self.a,id=r,owner=r,write=[p]) for r,p in
               [('artist','src/ui/x'),('level','src/levels/a'),('enemy','src/enemies/b')]]
        batches=plan([self.a,self.b,*extra])
        self.assertEqual(sum(map(len,batches)),5)
        self.assertLessEqual(max(map(len,batches)),LIMIT)

    def test_retry_cap_and_stop(self):
        report=execute(self.tasks,lambda t:dict(ok=t['id']!='A'),lambda t,r:'attempt')
        self.assertEqual(report['status'],'blocked')
        self.assertEqual(len(report['history'][0]['attempts']),3)
        self.assertNotIn('C',[e['task'] for e in report['history']])

    def test_token_accounting(self):
        u=dict(input_tokens=100,cached_input_tokens=80,output_tokens=10)
        event=json.dumps(dict(type='event_msg',payload=dict(type='token_count',info=dict(total_token_usage=u))))
        self.assertEqual(usage([event,event])['total_tokens'],110)
        turn=json.dumps(dict(type='turn.completed',usage=u))
        self.assertEqual(usage([turn,turn])['total_tokens'],220)
        self.assertIsNone(usage([]))

    def test_shared_routes(self):
        for ext in ['mts','mjs']:
            self.assertEqual(owner('shared/draw.'+ext),'gameplay')
            self.assertEqual(owner('shared/skills.'+ext),'arsenal')

    def test_timeout_blocks_initial_and_retry(self):
        from subprocess import TimeoutExpired
        for timeout_at in (1,2):
            calls=[]
            def check(task):
                if task['id']!='A':
                    return dict(ok=True)
                calls.append(task['id'])
                if len(calls)==timeout_at:
                    raise TimeoutExpired(['node'],1)
                return dict(ok=False)
            report=execute(self.tasks,check,lambda t,r:'repair')
            self.assertEqual(report['status'],'blocked')
            self.assertEqual(len(calls),timeout_at)
            self.assertEqual(report['history'][0]['attempts'][-1]['error'],'TimeoutExpired')
            self.assertNotIn('C',[e['task'] for e in report['history']])
            json.dumps(report)

    def test_repair_failure(self):
        def repair(task,result):
            raise RuntimeError('repair failed')
        report=execute([self.a],lambda t:dict(ok=False),repair)
        self.assertEqual(report['status'],'blocked')
        self.assertIn('repair failed',report['history'][0]['repair_error'])

    def test_project_isolation(self):
        lights=Project('examples/lights')
        self.assertEqual(set(lights.roles),{'puzzle'})
        self.assertEqual(lights.owner('src/board/game.mjs'),'puzzle')
        self.assertEqual(lights.assignment('puzzle')['template'],'gameplay')
        self.assertEqual(lights.assignment('puzzle')['skills'],['examples/lights/skills/grid-rules/SKILL.md'])
        self.assertIn('games/cubetrail/skills/draw-flow/SKILL.md',trial.assignment('gameplay')['skills'])
        with self.assertRaises(ValueError):
            lights.owner('src/heroes/a')
        with self.assertRaises(ValueError):
            trial.owner('src/board/game.mjs')
        self.assertEqual(schedule(lights.tasks(),lights),[lights.tasks()])

    def test_unregistered_check_never_runs(self):
        for key in ['not-registered',None,'node --check game.js']:
            with self.assertRaises(ValueError):
                execute([dict(self.a,check=key)],lambda _:self.fail('unregistered'),lambda *_:None)

    def test_check_follows_key_not_task_id(self):
        lights=Project('examples/lights')
        task=dict(lights.tasks()[0],id='renamed')
        report=run_tasks([task],lights.check,lambda *_:None,project=lights)
        self.assertEqual(report['status'],'done')
        self.assertEqual(report['history'][0]['check'],'toggle')
