import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bookingFormErrors,
  photoInquiryErrors,
  rundumInquiryErrors,
} from "./public-form-validation.ts";

const contact = {
  email: "anna@example.org",
  name: "Anna Test",
  phone: "+49 123456789",
  privacy: true,
};
const booking = {
  ...contact,
  email: "anna@example.org",
  street: "Musterweg 1",
  postalCode: "72160",
  town: "Horb am Neckar",
  date: "",
  note: "",
};
const today = "2026-09-07";

describe("public form feedback before submitting", () => {
  it("identifies short or whitespace-only contact values instead of sending a doomed request", () => {
    for (const [name, phone] of [
      ["A", "1"],
      ["  ", "      "],
    ]) {
      const errors = bookingFormErrors({ ...booking, name, phone }, today);
      assert.deepEqual(Object.keys(errors).sort(), ["name", "phone"]);
      const photoErrors = photoInquiryErrors({
        ...contact,
        name,
        phone,
        text: "Prüfung",
      });
      assert.deepEqual(
        Object.keys(photoErrors).sort(),
        phone.trim() ? ["name", "phone"] : ["name"],
      );
    }
  });

  it("accepts the existing server contact limits and trims outer whitespace", () => {
    for (const [name, phone] of [
      ["  An  ", "  123456  "],
      ["N".repeat(120), "1".repeat(40)],
    ]) {
      assert.deepEqual(bookingFormErrors({ ...booking, name, phone }, today), {});
    }
    const errors = bookingFormErrors(
      { ...booking, name: "N".repeat(121), phone: "1".repeat(41) },
      today,
    );
    assert.deepEqual(Object.keys(errors).sort(), ["name", "phone"]);
  });

  it("requires e-mail and a complete billing address", () => {
    const errors = bookingFormErrors(
      { ...booking, email: "", street: " ", postalCode: "7216", town: "" },
      today,
    );
    assert.deepEqual(Object.keys(errors).sort(), ["email", "postalCode", "street", "town"]);
    assert.ok(bookingFormErrors({ ...booking, postalCode: "72 160" }, today).postalCode);
  });

  it("allows optional booking fields and today, and associates invalid values with their fields", () => {
    assert.deepEqual(bookingFormErrors(booking, today), {});
    assert.deepEqual(
      bookingFormErrors(
        { ...booking, date: today, email: "test@example.org", note: "x".repeat(2000) },
        today,
      ),
      {},
    );
    const errors = bookingFormErrors(
      { ...booking, privacy: false, date: "2026-09-05", email: "test@", note: "x".repeat(2001) },
      today,
    );
    assert.deepEqual(Object.keys(errors).sort(), ["date", "email", "note", "privacy"]);
  });

  it("rejects weekends and public holidays on the public booking and Rundum forms", () => {
    // Saturday, Sunday, Christmas Eve (Thursday), Epiphany (Wednesday, public holiday in Baden-Württemberg).
    for (const date of ["2026-09-12", "2026-09-13", "2026-12-24", "2027-01-06"]) {
      assert.match(bookingFormErrors({ ...booking, date }, today).date ?? "", /Montag bis Freitag/);
      assert.match(
        rundumInquiryErrors(
          {
            ...contact,
            phone: "",
            text: "Delle an der Tür",
            services: ["Dellenentfernung"],
            vehicleMake: "Test",
            vehicleModel: "Modell",
            date,
          },
          today,
        ).date ?? "",
        /Montag bis Freitag/,
      );
    }
    assert.equal(bookingFormErrors({ ...booking, date: "2026-09-08" }, today).date, undefined);
  });

  it("accepts description inquiries without photos and makes only email mandatory for account access", () => {
    assert.deepEqual(photoInquiryErrors({ ...contact, phone: "", text: "Delle an der Tür" }), {});
    assert.ok(photoInquiryErrors({ ...contact, text: "  " }).text);
    assert.ok(photoInquiryErrors({ ...contact, email: "", text: "Prüfung" }).email);
    assert.ok(photoInquiryErrors({ ...contact, text: "x".repeat(2001) }).text);
  });

  it("validates Rundum-Service choices and vehicle while leaving phone and date optional", () => {
    const inquiry = {
      ...contact,
      phone: "",
      text: "Delle an der Tür",
      services: ["Dellenentfernung", "Felgenreparatur"],
      vehicleMake: "Test",
      vehicleModel: "Modell",
      date: "",
    };
    assert.deepEqual(rundumInquiryErrors(inquiry, today), {});
    assert.deepEqual(
      Object.keys(
        rundumInquiryErrors(
          { ...inquiry, services: [], vehicleMake: "", vehicleModel: "", date: "2026-09-05" },
          today,
        ),
      ).sort(),
      ["date", "services", "vehicleMake", "vehicleModel"],
    );
    assert.ok(rundumInquiryErrors({ ...inquiry, services: ["Erfunden"] }, today).services);
  });
});
