"""Exercise the actual publication script against two stale local Git checkouts."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT=Path(__file__).resolve().parents[1]/'scripts'/'publish-job-metadata.sh'

def git(cwd,*args):
    return subprocess.check_output(['git',*args],cwd=cwd,text=True,stderr=subprocess.STDOUT).strip()

class PublishingTest(unittest.TestCase):
    def test_stale_scanner_preserves_new_main_and_replays_metadata(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp);remote=root/'remote.git';a=root/'a';b=root/'b'
            git(root,'init','--bare','--initial-branch=main',str(remote))
            git(root,'clone',str(remote),str(a))
            for key,value in [('user.name','Fixture'),('user.email','fixture@example.test')]:git(a,'config',key,value)
            (a/'jobs').mkdir();(a/'jobs/feed.json').write_text('{"version":1}')
            (a/'jobs/notification-status.json').write_text('{"status":"unknown"}')
            (a/'README.md').write_text('baseline')
            git(a,'add','.');git(a,'commit','-m','baseline');git(a,'push','origin','main')
            git(root,'clone',str(remote),str(b))
            # Another workflow saves metadata and an independent author updates code.
            (a/'jobs/feed.json').write_text('{"version":2}')
            (a/'README.md').write_text('preserve the new upstream documentation')
            git(a,'add','.');git(a,'commit','-m','upstream change');git(a,'push','origin','main')
            upstream=git(a,'rev-parse','HEAD')
            (b/'jobs/feed.json').write_text('{"version":3}')
            (b/'jobs/notification-status.json').write_text('{"status":"delivered"}')
            run=subprocess.run(['bash',str(SCRIPT)],cwd=b,text=True,capture_output=True,env={**os.environ,'GIT_TERMINAL_PROMPT':'0'})
            self.assertEqual(run.returncode,0,run.stdout+run.stderr)
            self.assertEqual(git(b,'show','origin/main:README.md'),'preserve the new upstream documentation')
            self.assertEqual(git(b,'show','origin/main:jobs/feed.json'),'{"version":3}')
            self.assertEqual(git(b,'rev-parse','HEAD^'),upstream)
            self.assertEqual(git(b,'rev-parse','HEAD'),git(b,'rev-parse','origin/main'))
            head=git(b,'rev-parse','HEAD')
            unchanged=subprocess.run(['bash',str(SCRIPT)],cwd=b,text=True,capture_output=True)
            self.assertEqual(unchanged.returncode,0)
            self.assertEqual(git(b,'rev-parse','HEAD'),head)

if __name__=='__main__':unittest.main()
