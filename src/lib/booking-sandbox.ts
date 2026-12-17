export type SandboxReceipt = {
  sandbox: true;
  id: 0;
  reference: "SANDBOX";
  total: 0;
  pickupOnRequest: false;
  confirmed: false;
  panelSaved: false;
  emailStatus: "sandbox";
};

/** Set only on the sandbox copy. The live site leaves this unset and keeps real inquiries. */
export function sandboxInquiryReceipt(env: NodeJS.ProcessEnv = process.env): SandboxReceipt | null {
  if (env.WG_SANDBOX !== "1") return null;
  return {
    sandbox: true,
    id: 0,
    reference: "SANDBOX",
    total: 0,
    pickupOnRequest: false,
    confirmed: false,
    panelSaved: false,
    emailStatus: "sandbox",
  };
}
