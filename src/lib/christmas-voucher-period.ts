/** Campaign dates are inclusive through Christmas Eve in the shop's time zone. */
export const isChristmasVoucherActive = (now: number) =>
  now >= Date.parse("2026-12-01T00:00:00+01:00") && now < Date.parse("2026-12-25T00:00:00+01:00");
