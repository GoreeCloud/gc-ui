import test from "node:test";
import assert from "node:assert/strict";
import {availabilityFixtureInventory as inventory, auditAvailabilityInventory as audit} from "./availability-inventory.mjs";

const fixture = () => inventory.map(item => ({...item, visible:true, labelVisible:true, focusable:true, safeButton:true}));
test("independent planned-feature inventory accepts matching visible controls", () => {
  assert.deepEqual(audit(inventory, fixture()), []);
});
test("completeness audit rejects missing, duplicate, unknown and wrong-state controls", () => {
  const rows = fixture();
  assert.match(audit(inventory, rows.slice(1)).join(" "), /sync: expected exactly one/);
  assert.match(audit(inventory, [...rows, rows[0]]).join(" "), /sync: expected exactly one/);
  assert.match(audit(inventory, [...rows, {...rows[0],id:"extra"}]).join(" "), /Unexpected feature/);
  assert.match(audit(inventory, [{...rows[0],state:"available"},...rows.slice(1)]).join(" "), /incorrect state/);
});
test("audit detects invisible status, missing focus, and unsafe controls", () => {
  const rows = fixture();
  for (const patch of [{label:""},{labelVisible:false},{visible:false},{focusable:false},{safeButton:false}]) {
    assert.notEqual(audit(inventory,[{...rows[0],...patch},...rows.slice(1)]).length,0);
  }
  assert.throws(() => audit([],rows),TypeError);
  assert.throws(() => audit([...inventory,inventory[0]],rows),TypeError);
});

test("inventory observations require literal boolean evidence, not truthy placeholders", () => {
  for (const field of ["visible", "labelVisible", "focusable", "safeButton"]) {
    for (const value of ["true", "false", 1, [], {}, null, undefined]) {
      const rows = fixture();
      rows[0][field] = value;
      assert.notEqual(audit(inventory, rows).length, 0, field + ": " + String(value));
    }
  }
});
