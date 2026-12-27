import json
import subprocess
import sys
import unittest
from studio.core import ROOT
from usage import usage


class CompactPreview(unittest.TestCase):
    def test_route(self):
        result=json.loads(subprocess.check_output([
            sys.executable, str(ROOT/'scripts/studio.py'), '--focus', 'examples/trial',
            'src/heroes/catalog.mjs', 'A']))
        self.assertEqual(result['tasks'], {'A':['ready','catalog']})
        self.assertIn('A', result['next'])
        self.assertEqual([r['role'] for r in result['roles']], ['arsenal'])

    def test_cache(self):
        def event(n):
            u=dict(input_tokens=n,cached_input_tokens=n-5,output_tokens=2)
            return json.dumps(dict(type='event_msg',payload=dict(type='token_count',
                info=dict(total_token_usage=u,last_token_usage=u))))
        stats=usage([event(10),event(20),event(20)])
        self.assertEqual(stats['first_observed_input_tokens'],10)
        self.assertEqual(stats['uncached_input_tokens'],5)
        self.assertEqual(stats['total_tokens'],22)
