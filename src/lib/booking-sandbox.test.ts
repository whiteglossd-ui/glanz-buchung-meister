import assert from "node:assert/strict";
import { it } from "node:test";
import { sandboxInquiryReceipt } from "./booking-sandbox.ts";

it("keeps live inquiries when the sandbox flag is absent", () => {
  assert.equal(sandboxInquiryReceipt({}), null);
  assert.equal(sandboxInquiryReceipt({ WG_SANDBOX: "0" }), null);
});

it("returns a receipt that sends nothing", () => {
  const receipt = sandboxInquiryReceipt({ WG_SANDBOX: "1" });
  assert.ok(receipt);
  assert.equal(receipt.reference, "SANDBOX");
  assert.equal(receipt.panelSaved, false);
  assert.equal(receipt.emailStatus, "sandbox");
});
