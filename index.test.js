import test from "node:test";
import assert from "node:assert/strict";
import { parseAmount, exact, toCents, formatCents, monthlyCost } from "./index.js";

const bill = (over = {}) => ({ planFee: "100", clients: "10", usage: [{ name: "Texts", quantity: "500", rate: "0.10" }], ...over });

test("blank, zero and invalid stay apart", () => {
  assert.equal(parseAmount(""), null);
  assert.equal(parseAmount(undefined), null);
  assert.equal(parseAmount("0"), 0);
  assert.equal(parseAmount("1,200"), 1200);
  for (const bad of ["1,2", "1e3", "-1", ".5", "abc", "0x10"]) assert.ok(Number.isNaN(parseAmount(bad)), bad);
});

test("rounds half up to the cent, once", () => {
  assert.equal(toCents(exact("1.005")), 101n);
  assert.equal(toCents(exact("1.25 ")), 125n);
  assert.equal(formatCents(5n), "0.05");
  // three lines of 0.004 are 0.012; rounding each line first would give 0.00
  const third = { quantity: "1", rate: "0.004" };
  assert.equal(monthlyCost({ planFee: "0", clients: "1", usage: [third, third, third] }).total, "0.01");
});

test("a normal bill", () => {
  assert.deepEqual(monthlyCost(bill()), { total: "150.00", perClient: "15.00" });
  assert.equal(monthlyCost(bill({ otherFees: [{ name: "Number", amount: "2.50" }] })).total, "152.50");
});

test("a missing value gives an error and no total", () => {
  const cases = [
    [{ planFee: "" }, "planFee"],
    [{ usage: [{ quantity: "", rate: "0.10" }] }, "usage.0.quantity"],
    [{ usage: [{ quantity: "500", rate: "" }] }, "usage.0.rate"],
    [{ otherFees: [{ amount: "" }] }, "otherFees.0"],
    [{ clients: "" }, "clients"], [{ clients: "0" }, "clients"], [{ clients: "2.5" }, "clients"],
    [{ clients: "1.0000000000000001" }, "clients"],
  ];
  for (const [over, field] of cases) {
    const r = monthlyCost(bill(over));
    assert.deepEqual(Object.keys(r.errors), [field]);
    assert.equal("total" in r, false);
  }
});

test("a confirmed zero needs no rate, but a bad rate is still an error", () => {
  assert.equal(monthlyCost(bill({ usage: [{ quantity: "0", rate: "" }] })).total, "100.00");
  assert.ok(monthlyCost(bill({ usage: [{ quantity: "0", rate: "x" }] })).errors["usage.0.rate"]);
});
