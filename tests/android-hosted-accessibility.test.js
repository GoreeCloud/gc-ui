import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const root=new URL('../',import.meta.url);
const matrix=readFileSync(new URL('scripts/hosted-android-visual-matrix.py',root),'utf8');
test('accessibility smoke is separate from baseline and retains narrow claims',()=>{
 assert.match(matrix,/font_scale", "1.5"/);
 assert.match(matrix,/wait\("Show lab configuration"\)/);
 assert.match(matrix,/action_node\(nodes, "Unavailable action", enabled=False\)/);
 assert.match(matrix,/require_target\(action_node\(nodes, "Count local action"\)/);
 assert.match(matrix,/wait\("Local actions: 1"\)/);
 assert.match(matrix,/"talkBackAcceptance": False/);
 assert.match(matrix,/"motionTimingMeasured": False/);
 assert.match(matrix,/"stableReleaseReady": False/);
});
test('semantic checker validates actual exposed node state and target bounds',()=>{
 const code=`
import sys, xml.etree.ElementTree as ET
sys.path.insert(0,'scripts')
from hosted_android_accessibility import action_node, require_target
def node(**kw):
    return ET.Element('node', dict(package='com.goreecloud.ui.samples.interop',text='Action',enabled='true',clickable='true',bounds='[0,0][48,48]', **kw))
a=node()
assert require_target(action_node([a],'Action'),1280,800,160)=={'widthDp':48.0,'heightDp':48.0}
def rejected(fn):
    try: fn()
    except AssertionError: return
    raise AssertionError('Expected rejection')
a.set('bounds','[0,0][47,48]')
rejected(lambda: require_target(a,1280,800,160))
a.set('bounds','[0,0][96,96]')
assert require_target(a,1280,800,320)['widthDp']==48
a.set('enabled','false')
assert action_node([a],'Action',enabled=False) is a
rejected(lambda: action_node([a],'Action'))
a.set('enabled','true')
a.set('checkable','true'); a.set('checked','true')
assert action_node([a],'Action',checkable=True) is a
# A separately exposed text label may be enabled even under a disabled control.
parent=ET.Element('node',dict(package='com.goreecloud.ui.samples.interop',**{'class':'android.widget.Button'},enabled='false',clickable='false',bounds='[0,0][96,96]'))
child=ET.SubElement(parent,'node',dict(package='com.goreecloud.ui.samples.interop',text='Disabled child',enabled='true',clickable='false',bounds='[8,8][80,40]'))
assert action_node([parent,child],'Disabled child',enabled=False) is parent
parent.set('enabled','true')
rejected(lambda: action_node([parent,child],'Disabled child',enabled=False))
rejected(lambda: action_node([child],'Disabled child',enabled=False))
a.set('package','unrelated.app')
rejected(lambda: action_node([a],'Action'))
`;
 const r=spawnSync('python3',['-B','-c',code],{cwd:root.pathname,encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);
});
