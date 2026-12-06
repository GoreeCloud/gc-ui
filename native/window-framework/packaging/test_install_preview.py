"""Disposable signing/activation qualification; never uses production keys or trust."""
import argparse
import gzip
import os
from pathlib import Path
import subprocess
import tempfile
import install_preview as installer

def denied(fn):
    try: fn()
    except (OSError,ValueError): return
    raise AssertionError("unsafe operation was accepted")

def main():
    os.umask(0o077)
    p=argparse.ArgumentParser()
    p.add_argument("archive",type=Path);p.add_argument("source_ref");p.add_argument("sha256")
    a=p.parse_args()
    original=a.archive.read_bytes()
    assert installer.sha(original)==a.sha256
    with tempfile.TemporaryDirectory(prefix="gwf-install-fixture-") as tmp:
        root=Path(tmp);bundle=root/"bundle";trust_dir=root/"trust";keys=root/"fixture-keys"
        for d in (bundle,trust_dir,keys):d.mkdir(mode=0o700)
        key=keys/"fixture-only"
        subprocess.run(["/usr/bin/ssh-keygen","-q","-t","ed25519","-N","","-f",str(key),"-C","disposable-window-studio-test"],check=True,capture_output=True)
        trust=trust_dir/"allowed"
        trust.write_text(installer.PRINCIPAL+" "+key.with_suffix(".pub").read_text())
        trust.chmod(0o600)
        first=bundle/"one.tar.gz";second=bundle/"two.tar.gz"
        first.write_bytes(original)
        # Same payload, different compressed bytes; tests pointer rollback, not version downgrade.
        second.write_bytes(gzip.compress(gzip.decompress(original),compresslevel=1,mtime=0))
        assert installer.sha(second.read_bytes())!=a.sha256
        for arc in (first,second):
            subprocess.run(["/usr/bin/ssh-keygen","-Y","sign","-f",str(key),"-n",installer.NAMESPACE,str(arc)],check=True,capture_output=True)
        prefix=root/"install"
        installer.initialize(prefix)
        def activate(arc,expected,trustfile=trust,signature=None,digest=None):
            return installer.activate(prefix,arc,signature or Path(str(arc)+".sig"),trustfile,a.source_ref,digest or installer.sha(arc.read_bytes()),expected)
        assert installer.status(prefix)=="none"
        denied(lambda:activate(first,"none",signature=bundle/"missing.sig"))
        denied(lambda:activate(first,"none",digest="0"*64))
        denied(lambda:activate(second,"none",signature=Path(str(first)+".sig")))
        assert installer.status(prefix)=="none"
        one=activate(first,"none")
        assert installer.status(prefix)==one
        env={"HOME":str(Path.home()),"PATH":"/usr/bin:/bin","LANG":"C.UTF-8","QT_QPA_PLATFORM":"offscreen","QT_QUICK_BACKEND":"software"}
        def smoke():
            exe=prefix/"current"/installer.BINARY
            subprocess.run([str(exe),"--smoke-test"],env=env,check=True,timeout=20)
        smoke()
        denied(lambda:activate(second,"none"))
        two=activate(second,one);assert one!=two and installer.status(prefix)==two
        smoke()
        assert activate(first,two)==one;smoke()
        # Independent trust withdrawal denies reactivation, even with retained bytes.
        trust.write_text("")
        denied(lambda:activate(second,one))
        trust.write_text(installer.PRINCIPAL+" "+key.with_suffix(".pub").read_text())
        modified=prefix/two/installer.MANIFEST
        modified.write_bytes(modified.read_bytes()+b" ")
        denied(lambda:activate(second,one))
        denied(lambda:installer.deactivate(prefix,two))
        assert installer.status(prefix)==one
        installer.deactivate(prefix,one)
        assert installer.status(prefix)=="none" and (prefix/one).is_dir() and (prefix/two).is_dir()
        print("PASS signed fixture activation, stale/digest/signature denial, same-payload pointer upgrade/rollback, trust withdrawal, retained tampering, smoke, deactivation")
    assert not root.exists()
    assert installer.sha(a.archive.read_bytes())==a.sha256
    print("PASS disposable trust, keys and installation cleaned; original archive unchanged")

if __name__=="__main__": main()
