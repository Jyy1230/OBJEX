import test from "node:test";
import assert from "node:assert/strict";
import { validSupplierUrl, supplierUrlForEquipment } from "../src/features/planning/supplier-url";
import { findEquipment } from "../src/features/planning/catalogue";

test("supplier actions use the corresponding researched product URL only", () => {
  assert.equal(supplierUrlForEquipment("wc-001"), findEquipment("wc-001")?.research?.source);
  assert.equal(supplierUrlForEquipment("care-bed"), undefined);
  assert.equal(supplierUrlForEquipment("user-11111111-1111-4111-8111-111111111111"), undefined);
});
test("invalid, unsafe and credential-bearing URLs do not expose supplier actions", () => {
  for (const value of [undefined, "", "bad", "/local", "javascript:alert(1)", "data:text/html,test", "https://user:password@example.com"])
    assert.equal(validSupplierUrl(value), undefined);
  assert.equal(validSupplierUrl("https://example.com/product"), "https://example.com/product");
});
