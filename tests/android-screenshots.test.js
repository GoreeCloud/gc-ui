import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const library=read("android/material3-expressive/gc-ui-compose/src/main/java/com/goreecloud/ui/material3/GoreeScreenshots.kt");
const script=new URL("../scripts/hosted-android-screenshots.py",import.meta.url).pathname;
test("the screenshot setting offers the three required choices and starts closed",()=>{
 assert.match(library,/enum class GoreeScreenshotMode \{ Block, UntilLeaving, Always \}/);
 assert.match(library,/startsBlocked: Boolean = true/);
 assert.match(library,/registerActivityLifecycleCallbacks/,"every screen is covered without extra work");
 assert.doesNotMatch(library,/http|Log\.|MODE_WORLD/);
});
test("the hosted check runs after the visual matrix and refuses any other machine",()=>{
 const shell=read("scripts/hosted-android-lab-smoke.sh");
 assert.ok(shell.indexOf("hosted-android-screenshots.py")>shell.indexOf("hosted-android-visual-matrix.py"));
 assert.notEqual(spawnSync("python3",[script],{env:{PATH:process.env.PATH}}).status,0);
});
test("the hosted check reads window flags and black captures correctly",()=>{
 const code=`
import importlib.util,struct,sys
spec=importlib.util.spec_from_file_location("s",sys.argv[1]);s=importlib.util.module_from_spec(spec);spec.loader.exec_module(s)
p=s.PACKAGE
dump=f"""WINDOW MANAGER WINDOWS
  Window #0 Window{{aa1 u0 StatusBar}}:
    mAttrs={{(0,0) fl=NOT_FOCUSABLE SECURE
  Window #1 Window{{bb2 u0 {p}/{p}.A}}:
    mAttrs={{(0,0)(fillxfill)
      fl=LAYOUT_IN_SCREEN SECURE HARDWARE_ACCELERATED
      pfl=NO_MOVE_ANIMATION
  Window #2 Window{{cc3 u0 {p}/{p}.B}}:
      fl=LAYOUT_IN_SCREEN INSECURE_LOOKALIKE
"""
assert s.secure_windows(dump)=={"bb2":True,"cc3":False},s.secure_windows(dump)
w,h=30,100;head=struct.pack("<IIII",w,h,1,1);black=b"\\0\\0\\0\\xff"*(w*h)
def lit(x,y,color):
    image=bytearray(black);i=(y*w+x)*4;image[i:i+3]=color;return bytes(image)
assert s.is_black(head+black) and s.is_black(head[:12]+black)
assert s.is_black(head+lit(3,2,b"\\xff\\xff\\xff")) and s.is_black(head+lit(3,95,b"\\xff\\xff\\xff")),"system bars are ignored"
assert not s.is_black(head+lit(15,12,b"\\0\\0\\1")) and not s.is_black(head+lit(29,89,b"\\1\\0\\0"))
assert not s.is_black(head+b"\\xf7\\xf7\\xf7\\xff"*(w*h)),"an empty light screen is not a blocked one"
`;
 const run=spawnSync("python3",["-B","-c",code,script],{encoding:"utf8"});
 assert.equal(run.status,0,run.stderr);
});
