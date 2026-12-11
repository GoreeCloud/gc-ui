import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initAvailabilityFeedback } from '../src/availability.js';

function node(tagName, attributes = {}, parentNode = null) {
  return {
    tagName, parentNode,
    type: attributes.type || 'button',
    getAttribute(key) { return attributes[key] ?? null; },
  };
}
function fixture() {
  const handlers = new Map();
  const root = {
    addEventListener(name, handler, capture) { assert.equal(capture, true); handlers.set(name, handler); },
    removeEventListener(name, handler, capture) { assert.equal(capture, true); if (handlers.get(name) === handler) handlers.delete(name); },
  };
  const messages = [];
  const dispose = initAvailabilityFeedback(root, { notify: message => messages.push(message) });
  function fire(target, type = 'click', submitter = null) {
    const event = {
      target, submitter, prevented: false, stopped: false,
      preventDefault() { this.prevented = true; },
      stopImmediatePropagation() { this.stopped = true; },
    };
    handlers.get(type)?.(event);
    return event;
  }
  return { root, messages, fire, dispose, handlers };
}

test('planned native actions announce without navigation or downstream execution', () => {
  const f = fixture();
  const button = node('BUTTON', {'data-gc-availability':'planned','data-gc-feature':'Mesh status'}, f.root);
  const inner = node('SPAN', {}, button);
  const event = f.fire(inner);
  assert.equal(event.prevented, true);
  assert.equal(event.stopped, true);
  assert.deepEqual(f.messages, ['Mesh status is not available yet.']);
  f.dispose();
  assert.equal(f.handlers.size, 0);
  assert.equal(f.fire(button).prevented, false);
});

test('native anchor/submit actions are intercepted; implemented controls unaffected', () => {
  const f = fixture();
  for (const control of [node('A', {'data-gc-availability':'unavailable'}, f.root),
    node('INPUT', {type:'submit', 'data-gc-availability':'planned'}, f.root)]) {
    assert.equal(f.fire(control).prevented, true);
  }
  assert.equal(f.fire(node('BUTTON', {'data-gc-availability':'implemented'}, f.root)).prevented, false);
  assert.equal(f.fire(node('DIV', {'data-gc-availability':'planned'}, f.root)).prevented, false);
  assert.deepEqual(f.messages, ['Not available yet.']); // duplicate notifications collapse
  f.dispose();
});

test('untrusted feature names are text passed to notifier, never executed or rendered as HTML', () => {
  const f = fixture();
  const label = '<img onerror=alert(1)>';
  f.fire(node('BUTTON', {'data-gc-availability':'planned','data-gc-feature':label},f.root));
  assert.equal(f.messages[0], label + ' is not available yet.');
  f.dispose();
});

test('invalid roots and notifiers reject before registering listeners', () => {
  assert.throws(() => initAvailabilityFeedback(null), TypeError);
  assert.throws(() => initAvailabilityFeedback({}, {notify:()=>{}}), TypeError);
  assert.throws(() => initAvailabilityFeedback({addEventListener(){}, removeEventListener(){}}, {notify:'bad'}), TypeError);
});


test('planned form submit from Enter or requestSubmit is blocked and announces the feature', () => {
  const f = fixture();
  const form = node('FORM', {'data-gc-availability':'planned','data-gc-feature':'Cloud sync setup'}, f.root);
  const input = node('INPUT', { type:'text' }, form);
  assert.equal(f.fire(input).prevented, false, 'normal input clicks remain usable');
  const submit = f.fire(form, 'submit');
  assert.equal(submit.prevented, true);
  assert.equal(submit.stopped, true);
  assert.deepEqual(f.messages, ['Cloud sync setup is not available yet.']);
  f.dispose();
  assert.equal(f.handlers.size, 0);
  assert.equal(f.fire(form, 'submit').prevented, false);
});

test('a planned submitter is blocked even when its parent form is implemented', () => {
  const f = fixture();
  const form = node('FORM', {}, f.root);
  const save = node('BUTTON', {'data-gc-availability':'planned','data-gc-feature':'Export'}, form);
  assert.equal(f.fire(form, 'submit', save).prevented, true);
  assert.equal(f.fire(form, 'submit').prevented, false);
  assert.equal(f.fire(node('DIV', {}, f.root), 'submit', save).prevented, false);
  assert.deepEqual(f.messages, ['Export is not available yet.']);
  f.dispose();
});


test('planned action on the event root itself cannot escape interception', () => {
  const f=fixture();
  f.root.tagName='BUTTON';
  f.root.getAttribute=key=>key==='data-gc-availability'?'planned':key==='data-gc-feature'?'Root action':null;
  const event=f.fire(f.root);
  assert.equal(event.prevented,true);
  assert.equal(event.stopped,true);
  assert.deepEqual(f.messages,['Root action is not available yet.']);
  f.dispose();
});

test('composed shadow DOM paths intercept inner planned actions even when retargeted', () => {
  const f=fixture();
  const host=node('GC-ACTION',{},f.root);
  const inner=node('BUTTON',{'data-gc-availability':'planned','data-gc-feature':'Private export'},host);
  const event={
    target:host,
    composedPath:()=>[inner,host,f.root],
    prevented:false,stopped:false,
    preventDefault(){this.prevented=true;},
    stopImmediatePropagation(){this.stopped=true;}
  };
  f.handlers.get('click')(event);
  assert.equal(event.prevented,true);
  assert.equal(event.stopped,true);
  assert.deepEqual(f.messages,['Private export is not available yet.']);
  f.dispose();
});

test('failed submit registration rolls back capturing click listener', () => {
  const active = new Map();
  const calls = [];
  const root = {
    addEventListener(type, handler, capture) {
      assert.equal(capture, true);
      calls.push('add:' + type);
      if (type === 'submit') throw new Error('unsupported submit listener');
      active.set(type, handler);
    },
    removeEventListener(type, handler, capture) {
      assert.equal(capture, true);
      calls.push('remove:' + type);
      if (active.get(type) === handler) active.delete(type);
    },
  };
  assert.throws(() => initAvailabilityFeedback(root, { notify() {} }), /unsupported submit listener/);
  assert.equal(active.size, 0, 'failed init must not leave a live click capture');
  assert.deepEqual(calls, ['add:click', 'add:submit', 'remove:click', 'remove:submit']);
});

test('disposal is idempotent and never detaches unrelated capture handlers', () => {
  const handlers = new Map();
  const removals = [];
  const root = {
    addEventListener(type, handler, capture) {
      assert.equal(capture, true);
      handlers.set(type, handler);
    },
    removeEventListener(type, handler, capture) {
      assert.equal(capture, true);
      removals.push(type);
      if (handlers.get(type) === handler) handlers.delete(type);
    },
  };
  const dispose = initAvailabilityFeedback(root, { notify() {} });
  assert.equal(handlers.size, 2);
  dispose();
  dispose();
  assert.equal(handlers.size, 0);
  assert.deepEqual(removals, ['click', 'submit']);
});

test('late click-listener registration failures roll back an already attached capture', () => {
  const active = new Map();
  const root = {
    addEventListener(type, handler, capture) {
      assert.equal(capture, true);
      active.set(type, handler);
      if (type === 'click') throw new Error('failed after click attachment');
    },
    removeEventListener(type, handler, capture) {
      assert.equal(capture, true);
      if (active.get(type) === handler) active.delete(type);
    },
  };
  assert.throws(() => initAvailabilityFeedback(root, { notify() {} }), /after click attachment/);
  assert.equal(active.size, 0);
});

test('late submit-listener registration failures remove both attempted captures', () => {
  const active = new Map();
  const removed = [];
  const root = {
    addEventListener(type, handler, capture) {
      assert.equal(capture, true);
      active.set(type, handler);
      if (type === 'submit') throw new Error('failed after submit attachment');
    },
    removeEventListener(type, handler, capture) {
      assert.equal(capture, true);
      removed.push(type);
      if (active.get(type) === handler) active.delete(type);
    },
  };
  assert.throws(() => initAvailabilityFeedback(root, { notify() {} }), /after submit attachment/);
  assert.deepEqual(removed, ['click', 'submit']);
  assert.equal(active.size, 0);
});

test('cleanup attempts remaining capture removal when one removal throws', () => {
  const active = new Map();
  const attemptedRemoval = [];
  const root = {
    addEventListener(type, handler) { active.set(type, handler); },
    removeEventListener(type, handler) {
      attemptedRemoval.push(type);
      if (type === 'click') throw new Error('unsupported click removal');
      if (active.get(type) === handler) active.delete(type);
    },
  };
  const dispose = initAvailabilityFeedback(root, { notify() {} });
  dispose();
  dispose();
  assert.deepEqual(attemptedRemoval, ['click', 'submit', 'click']);
  assert.equal(active.has('submit'), false, 'other captures must be removed after one fails');
});

test('a transient listener removal failure can be retried on repeated disposal', () => {
  const active = new Map();
  let failedOnce = false;
  const root = {
    addEventListener(type, handler) { active.set(type, handler); },
    removeEventListener(type, handler) {
      if (type === 'click' && !failedOnce) {
        failedOnce = true;
        throw new Error('temporary detach failure');
      }
      if (active.get(type) === handler) active.delete(type);
    },
  };
  const dispose = initAvailabilityFeedback(root, { notify() {} });
  dispose();
  assert.equal(active.has('click'), true);
  assert.equal(active.has('submit'), false);
  dispose();
  assert.equal(active.size, 0, 'a second disposal should retry the failed removal');
});


test('in-development actions and forms block activation and announce their actual state', () => {
  const f = fixture();
  const button = node('BUTTON', {'data-gc-availability':'in-development','data-gc-feature':'Backup automation'}, f.root);
  const form = node('FORM', {'data-gc-availability':'in-development'}, f.root);
  const submitter = node('BUTTON', {'data-gc-availability':'in-development','data-gc-feature':'Export'}, form);
  for (const event of [f.fire(button), f.fire(form, 'submit'), f.fire(form, 'submit', submitter)]) {
    assert.equal(event.prevented, true);
    assert.equal(event.stopped, true);
  }
  assert.deepEqual(f.messages, ['Backup automation is in development.', 'In development.', 'Export is in development.']);
  f.dispose();
});

test('operational beta and setup workflows are not blocked by the availability controller', () => {
  const f = fixture();
  for (const state of ['beta', 'setup-required', 'implemented', 'available']) {
    const button = node('BUTTON', {'data-gc-availability':state}, f.root);
    const event = f.fire(button);
    assert.equal(event.prevented, false);
    assert.equal(event.stopped, false);
  }
  assert.deepEqual(f.messages, []);
  f.dispose();
});
