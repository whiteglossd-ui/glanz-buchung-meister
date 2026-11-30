/** The selected CRM owns accounting documents; only approved messages leave the queue. */
export const CUSTOMER_MAIL_RESTRICTED = true;

export function assertLegacyBillingDisabled(): never {
  throw new Error("Aufträge und Rechnungen werden ausschließlich im angeschlossenen CRM geführt.");
}

export function isApprovedCustomerNotification(
  key: string | null | undefined,
  event: string | null | undefined,
) {
  if (!key || !event) return false;
  // The website acknowledges receipt; the White-Gloss panel owns later customer mail.
  // Old app/CRM confirmations and invoices must not leave a stale local queue.
  return key.includes(":customer-v2:email:") && event === "booking.created";
}

export function isOwnerNotification(
  key: string | null | undefined,
  event: string | null | undefined,
) {
  return Boolean(
    key?.includes(":owner:") || event === "notification.alert" || event === "booking.conflict",
  );
}
