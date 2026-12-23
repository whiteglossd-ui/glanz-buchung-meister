import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import type { Sql } from "./db.ts";
import { handleHubInquiries } from "./hub-inquiries.ts";
import { BAUSTEINE, VOREINSTELLUNGEN } from "./konfigurator-bausteine.mjs";
import { STARTAUSWAHL, pruefeAnfrage } from "./konfigurator.model.ts";
import { saveKonfiguratorAnfrage } from "./konfigurator-workflow.ts";
import { deliverPanelIntake, runPanelIntake } from "./panel-intake.ts";
import { PRICE_MODEL_V10 } from "./price-engine-v10.mjs";

function wrap(pg: Pick<PGlite, "query">, transaction?: Sql["transaction"]): Sql {
  const sql = (async (strings: TemplateStringsArray, ...args: unknown[]) =>
    (await pg.query(strings.reduce((s, p, i) => s + (i ? `$${i}` : "") + p, ""), args)).rows) as Sql;
  sql.query = async <T>(text: string, args: unknown[] = []) => (await pg.query<T>(text, args)).rows;
  sql.transaction = transaction ?? ((fn) => fn(sql));
  return sql;
}
async function fixture(t: { after: (fn: () => Promise<void>) => void }) {
  const pg = new PGlite({ parsers: { 1082: (v) => v, 20: Number } });
  for (const name of (await readdir("migrations")).filter((n) => n.endsWith(".sql")).sort())
    await pg.exec(await readFile(`migrations/${name}`, "utf8"));
  t.after(() => pg.close());
  return wrap(pg, (fn) => pg.transaction((tx) => fn(wrap(tx))));
}
const jetzt = new Date("2026-12-21T12:00:00.000Z");
const roh = (changes: Record<string, unknown> = {}) => ({
  kennung: randomUUID() as string,
  website: "",
  auswahl: {
    ...STARTAUSWAHL, material: "alcantara" as const, leasing: "nein" as const, aufbau: "suv" as const, fahrzeug: "mittelklasse", innen: "mittel" as const, aussen: "mittel" as const, lack: "mittel" as const,
    marke: "Testmarke", modell: "Testmodell", tierhaare: "leicht" as const, bausteine: [...VOREINSTELLUNGEN.signature, "alcantara", "tierhaare"], abholung: "freudenstadt",
  },
  kontakt: { name: "Synthetische Anfrage", email: "test@example.invalid", telefon: "", nachricht: "Kaffee auf dem Beifahrersitz", wunschtag: "2027-01-20", datenschutz: true },
  ...changes,
});
const geprueft = (daten: ReturnType<typeof roh>, liste = BAUSTEINE) => pruefeAnfrage(daten, PRICE_MODEL_V10, liste, jetzt);

test("Echte Anfrage: eine Buchung, ein Eintrag im Posteingang, eine Übergabe, auch bei Doppelklick und Wiederholung", async (t) => {
  const sql = await fixture(t), daten = roh();
  const doppelt = await Promise.all([saveKonfiguratorAnfrage(sql, geprueft(daten)), saveKonfiguratorAnfrage(sql, geprueft(daten))]);
  assert.equal(doppelt[0].booking.id, doppelt[1].booking.id);
  assert.deepEqual(doppelt.map((r) => r.replayed).sort(), [false, true]);
  assert.equal((await sql`select * from bookings`).length, 1);
  assert.equal((await sql`select * from inbox_messages`).length, 1);
  assert.equal((await sql`select * from panel_intake_queue`).length, 1);
  const [job] = await sql<{ payload: string }>`select payload from panel_intake_queue`;
  const inquiry = JSON.parse(job.payload);
  assert.deepEqual(
    [inquiry.request_kind, inquiry.intake_version, "test" in inquiry, inquiry.customer_name, inquiry.package_id, inquiry.class_id, inquiry.extra_ids, inquiry.city_slug],
    ["konfigurator", 1, false, "Synthetische Anfrage", "bausteine", "mittelklasse", ["alcantara", "aussen_intensiv", "innen_intensiv", "innenreinigung", "politur_einstufig", "tierhaare"], "freudenstadt"],
  );
  // (89 + 60 + 60 + 89 + 129 + 99 + 30) × 1,25 + 30 + 75 = 800 → 799 € (nächste 9er-Endung).
  assert.deepEqual([inquiry.total_cents, inquiry.pickup_cents, inquiry.preferred_date, inquiry.pickup_requested], [79900, 0, "2027-01-20", true]);
  assert.deepEqual([inquiry.vehicle, inquiry.vehicle_make, inquiry.vehicle_model, inquiry.requested_services], ["Testmarke Testmodell", "Testmarke", "Testmodell", []]);
  assert.match(inquiry.note, /Nachricht: Kaffee auf dem Beifahrersitz/);
  assert.ok(JSON.stringify({ inquiry }).length < 16_000);
});

test("Wiederholung nach Preisänderung bleibt dieselbe Anfrage; andere Angaben mit derselben Kennung werden abgelehnt", async (t) => {
  const sql = await fixture(t), daten = roh();
  const erste = await saveKonfiguratorAnfrage(sql, geprueft(daten));
  const teurer = BAUSTEINE.map((b) => (b.id === "innenreinigung" ? { ...b, preisEur: 109 } : b));
  assert.equal(geprueft(daten, teurer).inquiry.total_cents, 82900, "20 × 1,25 = 25 mehr: 825 → 829 €");
  const zweite = await saveKonfiguratorAnfrage(sql, geprueft(daten, teurer));
  assert.deepEqual([zweite.replayed, zweite.booking.id, Number(zweite.booking.total_cents)], [true, erste.booking.id, 79900]);
  // Reihenfolge der angeklickten Bausteine ändert nichts.
  const umgekehrt = { ...daten, auswahl: { ...daten.auswahl, bausteine: [...daten.auswahl.bausteine].reverse() } };
  assert.equal((await saveKonfiguratorAnfrage(sql, geprueft(umgekehrt))).replayed, true);
  await assert.rejects(
    saveKonfiguratorAnfrage(sql, geprueft({ ...daten, kontakt: { ...daten.kontakt, nachricht: "Andere Anfrage" } })),
    /bereits verwendet/,
  );
  assert.equal((await sql`select * from bookings`).length, 1);
});

test("Panel nicht erreichbar: Anfrage bleibt gespeichert, die Warteschlange holt nach; Abruf liefert dieselben Daten", async (t) => {
  const sql = await fixture(t);
  const vorher = process.env.HUB_SYNC_TOKEN;
  process.env.HUB_SYNC_TOKEN = "synthetic-shared-server-token-00000000";
  t.after(async () => {
    if (vorher === undefined) delete process.env.HUB_SYNC_TOKEN;
    else process.env.HUB_SYNC_TOKEN = vorher;
  });
  const { booking } = await saveKonfiguratorAnfrage(sql, geprueft(roh()));
  const id = Number(booking.id), bodies: string[] = [];
  let erreichbar = false;
  t.mock.method(globalThis, "fetch", async (url: unknown, options: RequestInit) => {
    assert.equal(url, "https://panel.white-gloss.de/api/website/intake");
    assert.equal(new Headers(options.headers).get("authorization"), `Bearer ${process.env.HUB_SYNC_TOKEN}`);
    bodies.push(String(options.body));
    return erreichbar ? Response.json({ saved: true, reference: "WG-77", emailStatus: "accepted" }) : new Response("x", { status: 503 });
  });
  assert.deepEqual(await deliverPanelIntake(sql, id), { panelSaved: false, reference: `WG-${id}` });
  const request = () => new Request("https://white-gloss.de/api/hub", {
    method: "POST", headers: { authorization: `Bearer ${process.env.HUB_SYNC_TOKEN}` }, body: JSON.stringify({ action: "list" }),
  });
  const feed = (await (await handleHubInquiries(request(), async () => sql)).json()) as { inquiries: unknown[] };
  assert.deepEqual(feed.inquiries, [JSON.parse(bodies[0]).inquiry], "Abruf und Übergabe tragen dieselben Daten");
  erreichbar = true;
  await sql`update panel_intake_queue set next_attempt_at=now()-interval '1 second'`;
  assert.deepEqual(await runPanelIntake(sql), { saved: 1, checked: 1 });
  assert.equal(bodies[0], bodies[1], "gleiche Angaben bei jeder Wiederholung");
  assert.deepEqual(await deliverPanelIntake(sql, id), { panelSaved: true, reference: "WG-77", emailStatus: "accepted" });
});
