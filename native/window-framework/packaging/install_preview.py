"""Owner-local Window Studio preview activation, with independent SSH signature trust.
Adapted from the reviewed CLI-ADM private installation pattern (MIT).
No system changes, runtime launch, trust provisioning or production authorization.
Trusted owner-controlled ancestors and cooperating same-UID processes required.
"""
import argparse
import base64
import binascii
import hmac
from contextlib import contextmanager
import fcntl
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import platform
import re
import stat
import struct
import subprocess
import tarfile
import tempfile

NAMESPACE = "goreecloud-window-studio-preview-v1"
PRINCIPAL = "window-studio-preview"
MARKER = b"goreecloud-window-studio-private-install-v1\n"
BASE = "share/gwf-window-studio/"
BINARY = "bin/gwf-window-studio-preview"
MANIFEST = BASE + "PREVIEW-MANIFEST.json"
PAYLOAD = frozenset([BINARY, BASE+"LICENSE", BASE+"tokens/gc.tokens.json",
    BASE+"native/window-framework/profile.mjs",
    *[BASE+"native/window-framework/qt/"+name for name in
      ("CommandNode.qml","GcWindow.qml","StudioEditor.qml","StudioWindow.qml")]])
MEMBERS = PAYLOAD | {MANIFEST}
LIMIT = 16*1024*1024
RELEASE = re.compile(r"release-[0-9a-f]{40}-[0-9a-f]{64}")

def sha(data):
    return hashlib.sha256(data).hexdigest()

def private_dir(path):
    p = Path(path)
    if not p.is_absolute() or p.resolve(strict=True) != p:
        raise ValueError("canonical absolute path required")
    s = p.stat()
    if s.st_uid != os.geteuid() or not stat.S_ISDIR(s.st_mode) or stat.S_IMODE(s.st_mode)!=0o700:
        raise ValueError("owner-only directory required")
    return p

def read_private(path, limit, mode=0o600):
    fd = os.open(path, os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK|os.O_CLOEXEC)
    with os.fdopen(fd,"rb") as f:
        s=os.fstat(f.fileno())
        if not stat.S_ISREG(s.st_mode) or s.st_uid!=os.geteuid() or s.st_nlink!=1 or stat.S_IMODE(s.st_mode)!=mode or s.st_size>limit:
            raise ValueError("unsafe file")
        data=f.read(limit+1)
        if len(data)>limit or len(data)!=s.st_size:
            raise ValueError("invalid size")
        return data

def sync_dir(p):
    fd=os.open(p,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW)
    try: os.fsync(fd)
    finally: os.close(fd)

def write_new(p,data,mode=0o600):
    fd=os.open(p,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW|os.O_CLOEXEC,mode)
    with os.fdopen(fd,"wb") as f:
        os.fchmod(f.fileno(),mode)
        f.write(data)
        f.flush()
        os.fsync(f.fileno())

def initialize(prefix):
    p=Path(prefix)
    private_dir(p.parent)
    p.mkdir(mode=0o700)
    write_new(p/"marker",MARKER)
    write_new(p/"lock",b"")
    sync_dir(p)
    sync_dir(p.parent)

@contextmanager
def locked(prefix):
    p=private_dir(prefix)
    if read_private(p/"marker",128)!=MARKER: raise ValueError("wrong installation marker")
    fd=os.open(p/"lock",os.O_RDWR|os.O_NOFOLLOW|os.O_NONBLOCK|os.O_CLOEXEC)
    try:
        s=os.fstat(fd)
        if not stat.S_ISREG(s.st_mode) or s.st_uid!=os.geteuid() or s.st_nlink!=1 or stat.S_IMODE(s.st_mode)!=0o600:
            raise ValueError("unsafe lock")
        fcntl.flock(fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
        yield p
    finally: os.close(fd)

def current(p):
    link=p/"current"
    if not os.path.lexists(link): return "none"
    s=link.lstat()
    if not stat.S_ISLNK(s.st_mode) or s.st_uid!=os.geteuid(): raise ValueError("unexpected pointer")
    target=os.readlink(link)
    if not RELEASE.fullmatch(target): raise ValueError("unsafe pointer")
    private_dir(p/target)
    return target

def unique_object(pairs):
    obj={}
    for k,v in pairs:
        if k in obj: raise ValueError("duplicate manifest key")
        obj[k]=v
    return obj

def parse_package(data,ref,qt_lib):
    if platform.system()!="Linux" or platform.machine()!="x86_64": raise ValueError("unsupported platform")
    with gzip.GzipFile(fileobj=io.BytesIO(data)) as g:
        raw=g.read(LIMIT+1)
    if len(raw)>LIMIT: raise ValueError("expanded package too large")
    files={}
    with tarfile.open(fileobj=io.BytesIO(raw),mode="r:") as tar:
        for m in tar:
            if m.name not in MEMBERS or m.name in files or m.type!=tarfile.REGTYPE or m.pax_headers or m.uid!=0 or m.gid!=0 or m.mtime!=0 or m.mode!=(0o700 if m.name==BINARY else 0o600) or not 0<m.size<=LIMIT:
                raise ValueError("invalid archive member")
            b=tar.extractfile(m).read(LIMIT+1)
            if len(b)!=m.size: raise ValueError("invalid member size")
            files[m.name]=b
    if files.keys()!=MEMBERS: raise ValueError("missing package member")
    binary=files[BINARY]
    if len(binary)<64 or binary[:6]!=b"\x7fELF\x02\x01" or struct.unpack_from("<H",binary,18)[0]!=62:
        raise ValueError("wrong ELF architecture")
    if len(files[MANIFEST])>32768: raise ValueError("manifest too large")
    m=json.loads(files[MANIFEST],object_pairs_hook=unique_object)
    fixed={"name":"GoreeCloud Window Studio","channel":"owner-local-developer-preview","architecture":"linux-x86_64","source_commit":ref,"production_authorized":False,"signature_status":"unsigned","external_runtime":{"Qt":"6.12.0","host_specific_RUNPATH":str(qt_lib)}}
    if set(m)!=set(fixed)|{"version","files"} or any(m[k]!=v for k,v in fixed.items()) or m["production_authorized"] is not False or not isinstance(m["version"],str) or not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+-dev\.[0-9]+",m["version"]):
        raise ValueError("unexpected manifest identity")
    expected=[{"path":n,"sha256":sha(files[n]),"bytes":len(files[n]),"mode":"0700" if n==BINARY else "0600"} for n in sorted(PAYLOAD)]
    if m["files"]!=expected: raise ValueError("manifest payload mismatch")
    return files

def validate_signer(keys,expected_fingerprint):
    """One independently pinned Ed25519 key; no options, wildcards or aliases."""
    if not isinstance(expected_fingerprint,str) or not re.fullmatch(r"SHA256:[A-Za-z0-9+/]{43}",expected_fingerprint):
        raise ValueError("independently approved signer fingerprint required")
    if len(keys)>4096 or keys.count(b"\n")!=1 or not keys.endswith(b"\n"):
        raise ValueError("exactly one signer entry required")
    # Only the canonical principal, algorithm and public-key blob are accepted.
    match=re.fullmatch(rb"window-studio-preview ssh-ed25519 ([A-Za-z0-9+/]{68})\n",keys)
    if not match: raise ValueError("invalid Studio signer entry")
    try: blob=base64.b64decode(match[1],validate=True)
    except binascii.Error: raise ValueError("invalid public key encoding") from None
    if len(blob)!=51 or blob[:19]!=b"\x00\x00\x00\x0bssh-ed25519\x00\x00\x00\x20" or base64.b64encode(blob)!=match[1]:
        raise ValueError("invalid Ed25519 public key")
    actual="SHA256:"+base64.b64encode(hashlib.sha256(blob).digest()).decode("ascii").rstrip("=")
    if not hmac.compare_digest(actual,expected_fingerprint):
        raise ValueError("signer fingerprint mismatch")
    return actual

def verify(p,archive,signature,trust,ref,digest,qt_lib,signer_fingerprint):
    if not re.fullmatch(r"[0-9a-f]{40}",ref) or not re.fullmatch(r"[0-9a-f]{64}",digest):
        raise ValueError("exact reviewed source and archive digest required")
    paths=[Path(x) for x in (archive,signature,trust)]
    for path in paths:
        private_dir(path.parent)
        if p==path or p in path.parents or path.resolve(strict=True)!=path:
            raise ValueError("inputs must be canonical and outside installation")
    if len(set(paths))!=3 or paths[2].parent==paths[0].parent or paths[2].parent==paths[1].parent:
        raise ValueError("independent trust directory required")
    data=read_private(paths[0],LIMIT)
    if sha(data)!=digest: raise ValueError("archive digest mismatch")
    sig=read_private(paths[1],16384)
    keys=read_private(paths[2],4096)
    validate_signer(keys,signer_fingerprint)
    # Verify exact buffered archive, with copies of independent trust and signature.
    with tempfile.TemporaryDirectory(prefix=".verify-",dir=p) as t:
        t=Path(t)
        write_new(t/"trust",keys)
        write_new(t/"signature",sig)
        r=subprocess.run(["/usr/bin/ssh-keygen","-Y","verify","-f",str(t/"trust"),"-I",PRINCIPAL,"-n",NAMESPACE,"-s",str(t/"signature")],input=data,capture_output=True,timeout=15)
        if r.returncode: raise ValueError("signature verification failed")
    return parse_package(data,ref,qt_lib)

def expected_layout(files):
    dirs=set()
    for name in files:
        dirs.update(str(p) for p in Path(name).parents if str(p)!=".")
    return dirs

def check_retained(dest,files):
    private_dir(dest)
    dirs=expected_layout(files)
    # Enumerate only exact expected tree; never follow unexpected paths.
    for rel in sorted(dirs|{"."},key=lambda x:(x.count("/"),x)):
        folder=dest/rel
        private_dir(folder)
        children={str(Path(name).relative_to(rel)) for name in dirs|files.keys() if Path(name).parent==Path(rel)}
        if set(x.name for x in folder.iterdir())!=children: raise ValueError("retained layout changed")
    for name,blob in files.items():
        if read_private(dest/name,LIMIT,0o700 if name==BINARY else 0o600)!=blob:
            raise ValueError("retained bytes changed")

def activate(prefix,archive,signature,trust,ref,digest,expected_current,signer_fingerprint):
    with locked(prefix) as p:
        if current(p)!=expected_current: raise ValueError("stale current pointer")
        qt_lib=Path.home()/"Qt/6.12.0/gcc_64/lib"
        if not (qt_lib/"libQt6Core.so.6").is_file(): raise ValueError("external SDK unavailable")
        files=verify(p,archive,signature,trust,ref,digest,qt_lib,signer_fingerprint)
        release="release-"+ref+"-"+digest
        dest=p/release
        if os.path.lexists(dest):
            check_retained(dest,files)
        else:
            with tempfile.TemporaryDirectory(prefix=".stage-",dir=p) as t:
                stage=Path(t)/"release"
                stage.mkdir(mode=0o700)
                dirs=expected_layout(files)
                for rel in sorted(dirs,key=lambda x:(x.count("/"),x)): (stage/rel).mkdir(mode=0o700)
                for name,blob in files.items(): write_new(stage/name,blob,0o700 if name==BINARY else 0o600)
                for rel in sorted(dirs,key=lambda x:-x.count("/")): sync_dir(stage/rel)
                check_retained(stage,files)
                sync_dir(stage)
                os.rename(stage,dest)
                sync_dir(p)
        with tempfile.TemporaryDirectory(prefix=".pointer-",dir=p) as t:
            link=Path(t)/"next"
            link.symlink_to(release)
            os.replace(link,p/"current")
            sync_dir(p)
        return release

def verified_active(p,archive,signature,trust,ref,digest,expected_current,signer_fingerprint):
    release="release-"+ref+"-"+digest
    if not RELEASE.fullmatch(release) or current(p)!=expected_current or expected_current!=release:
        raise ValueError("active release does not match reviewed package")
    qt_lib=Path.home()/"Qt/6.12.0/gcc_64/lib"
    if not (qt_lib/"libQt6Core.so.6").is_file(): raise ValueError("external SDK unavailable")
    files=verify(p,archive,signature,trust,ref,digest,qt_lib,signer_fingerprint)
    dest=p/release
    check_retained(dest,files)
    return dest

def verify_active(prefix,archive,signature,trust,ref,digest,expected_current,signer_fingerprint):
    with locked(prefix) as p:
        verified_active(p,archive,signature,trust,ref,digest,expected_current,signer_fingerprint)
        return expected_current

def launch(prefix,archive,signature,trust,ref,digest,expected_current,signer_fingerprint,smoke=False,persistent=False):
    if smoke and persistent: raise ValueError("smoke must use temporary preferences")
    with locked(prefix) as p:
        dest=verified_active(p,archive,signature,trust,ref,digest,expected_current,signer_fingerprint)
        args=[str(dest/BINARY)]
        if smoke:
            args.append("--smoke-test")
        elif persistent:
            # Never accept an arbitrary preference path; preserve this separate
            # preview directory across package pointer changes and deactivation.
            parent=p/"preview-preferences"
            if not os.path.lexists(parent):
                parent.mkdir(mode=0o700)
                sync_dir(p)
            private_dir(parent)
            args.extend(["--profile-root",str(parent)])
        # Do not propagate arbitrary loader, Qt plugin or QML import overrides.
        session_vars=("LANG","LANGUAGE","LC_ALL","LC_CTYPE","DISPLAY","WAYLAND_DISPLAY",
                      "XAUTHORITY","DBUS_SESSION_BUS_ADDRESS","XDG_RUNTIME_DIR",
                      "XDG_SESSION_TYPE","XDG_CURRENT_DESKTOP","XDG_SESSION_DESKTOP")
        env={k:os.environ[k] for k in session_vars if k in os.environ}
        env.update(HOME=str(Path.home()),PATH="/usr/bin:/bin")
        if smoke: env.update(QT_QPA_PLATFORM="offscreen",QT_QUICK_BACKEND="software")
        # Launch the verified versioned path, not the mutable current symlink.
        # Cooperative activation retains old versions; release the lock after spawn.
        child=subprocess.Popen(args,cwd=dest,env=env)
    try:
        return child.wait(timeout=20 if smoke else None)
    except subprocess.TimeoutExpired:
        child.kill()
        child.wait()
        raise

def desktop_entry(prefix,archive,signature,trust,ref,digest,expected_current,signer_fingerprint,persistent=False):
    # This returns text only, never writes to an application menu or launches code.
    verify_active(prefix,archive,signature,trust,ref,digest,expected_current,signer_fingerprint)
    script=Path(__file__).resolve(strict=True)
    private_dir(script.parent)
    read_private(script,256*1024)
    args=["/usr/bin/python3","-I","-B",str(script),"launch","--prefix",str(prefix),
          "--archive",str(archive),"--signature",str(signature),"--trust",str(trust),
          "--source-ref",ref,"--archive-sha256",digest,"--expected-current",expected_current,
          "--signer-fingerprint",signer_fingerprint]
    if persistent: args.append("--persistent-preview")
    # Deliberately support only uncomplicated local paths. No shell, substitutions,
    # field codes, quoting ambiguity, newlines or user-controlled desktop fields.
    if not all(re.fullmatch(r"[A-Za-z0-9_./:+-]+",arg) for arg in args):
        raise ValueError("unsupported desktop argument characters")
    return ("\n".join(["[Desktop Entry]","Type=Application","Version=1.0",
            "Name=GoreeCloud Window Studio (Preview)",
            "Comment=Verified owner-local window profile editor preview",
            "Exec="+" ".join(args),"Terminal=false","Categories=Settings;",""]))

def status(prefix):
    with locked(prefix) as p: return current(p)

def deactivate(prefix,expected):
    with locked(prefix) as p:
        if expected=="none" or current(p)!=expected: raise ValueError("stale current pointer")
        (p/"current").unlink()
        sync_dir(p)

def main():
    os.umask(0o077)
    if os.geteuid()==0: raise ValueError("not a system installer")
    parser=argparse.ArgumentParser(description=__doc__)
    subs=parser.add_subparsers(dest="action",required=True)
    for name in ("init","status","activate","deactivate","verify-active","launch","desktop-entry"):
        s=subs.add_parser(name);s.add_argument("--prefix",required=True)
        if name in ("activate","deactivate","verify-active","launch","desktop-entry"): s.add_argument("--expected-current",required=True)
        if name in ("activate","verify-active","launch","desktop-entry"):
            for arg in ("archive","signature","trust","source-ref","archive-sha256","signer-fingerprint"): s.add_argument("--"+arg,required=True)
        if name in ("launch","desktop-entry"): s.add_argument("--persistent-preview",action="store_true")
        if name=="launch": s.add_argument("--smoke-test",action="store_true")
    a=parser.parse_args()
    if a.action=="init": initialize(a.prefix)
    elif a.action=="status": print(status(a.prefix))
    elif a.action=="deactivate": deactivate(a.prefix,a.expected_current)
    else:
        args=(a.prefix,a.archive,a.signature,a.trust,a.source_ref,a.archive_sha256,a.expected_current,a.signer_fingerprint)
        if a.action=="activate": print(activate(*args))
        elif a.action=="verify-active": print(verify_active(*args))
        elif a.action=="desktop-entry": print(desktop_entry(*args,persistent=a.persistent_preview),end="")
        elif a.action=="launch": raise SystemExit(launch(*args,smoke=a.smoke_test,persistent=a.persistent_preview))

if __name__=="__main__":
    try: main()
    except (OSError,ValueError,TypeError,KeyError,EOFError,subprocess.SubprocessError,tarfile.TarError):
        raise SystemExit("Private activation failed; inspect current status. No automatic promotion.")
