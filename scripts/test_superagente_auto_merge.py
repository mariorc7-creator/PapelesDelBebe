"""Offline integration test with real Git and a fake GitHub CLI; no network."""
import os,subprocess,tempfile,unittest
from pathlib import Path
SCRIPT=Path(__file__).with_name("superagente_auto_merge.sh").resolve()
class MergeGate(unittest.TestCase):
    def test_exact_commit_and_blockers(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d); work=root/"work"; work.mkdir()
            def git(*args):
                return subprocess.check_output(["git","-C",str(work),*args],text=True,stderr=subprocess.DEVNULL).strip()
            git("init","-b","main")
            git("config","user.name","QA");git("config","user.email","qa@example.invalid")
            (work/"facts.js").write_text("old")
            git("add",".");git("commit","-m","base")
            base=git("rev-parse","HEAD")
            git("init","--bare",str(root/"remote.git"))
            git("remote","add","origin",str(root/"remote.git"));git("push","origin","main")
            git("checkout","-b","batch")
            (work/"facts.js").write_text("new")
            git("commit","-am","fact")
            head=git("rev-parse","HEAD")
            mock=root/"gh"; mock.write_text('#!/bin/bash\nif [[ "$1 $2" == "pr merge" ]]; then touch "$MARKER"; exit 0; fi\nif [[ "$*" == *headRefOid* ]]; then echo "$HEAD_SHA main OPEN false"; else echo MERGED; fi\n')
            mock.chmod(0o755)
            marker=root/"merged"; summary=root/"summary"
            env=dict(os.environ,PATH=str(root)+":"+os.environ["PATH"],GH_TOKEN="fake",GITHUB_REPOSITORY="test/repo",GITHUB_STEP_SUMMARY=str(summary),HEAD_SHA=head,MARKER=str(marker))
            def run(b,h,path):
                return subprocess.run(["bash",str(SCRIPT),b,"123",h,path],cwd=work,env=env,capture_output=True).returncode
            self.assertNotEqual(run(base,head,"other.js"),0);self.assertFalse(marker.exists())
            self.assertNotEqual(run("a"*40,head,"facts.js"),0);self.assertFalse(marker.exists())
            self.assertNotEqual(run(base,"b"*40,"facts.js"),0);self.assertFalse(marker.exists())
            (work/"facts.js").write_text("dirty")
            self.assertNotEqual(run(base,head,"facts.js"),0);self.assertFalse(marker.exists())
            git("restore","facts.js")
            self.assertEqual(run(base,head,"facts.js"),0);self.assertTrue(marker.exists())
