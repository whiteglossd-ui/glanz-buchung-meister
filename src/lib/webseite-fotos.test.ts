import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import sharp from "sharp";
import { fotoPlaetze, gespeichert, panelText } from "../../scripts/write-foto-plaetze.mjs";
import { withLiveFotos } from "../../server/live-fotos.ts";
import { photoAltScript } from "../data/foto-alt.ts";
import { checkFotos, createFotoSync, fotoTexte, fotoVariante, type FotoRegister } from "./webseite-fotos.server.ts";
import { LIVE_PROTOCOL, createLiveReader } from "./webseite-live.server.ts";

const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
// Links rot, rechts blau: So ist der gewählte Ausschnitt messbar.
const bild = async (left = "#c00000", right = "#0000c0") => {
  const half = (background: string) => sharp({ create: { width: 800, height: 600, channels: 3, background } }).png().toBuffer();
  return new Uint8Array(await sharp({ create: { width: 1600, height: 600, channels: 3, background: "#000" } })
    .composite([{ input: await half(left), left: 0, top: 0 }, { input: await half(right), left: 800, top: 0 }]).jpeg().toBuffer());
};
const mean = async (bytes: Uint8Array) => (await sharp(bytes).stats()).channels.map((channel) => Math.round(channel.mean));

test("Liste der Fotoplätze passt zu den Dateien in public", async () => {
  assert.deepEqual(gespeichert(), JSON.parse(JSON.stringify(await fotoPlaetze())), "Bitte `node scripts/write-foto-plaetze.mjs` ausführen");
  // Diese Liste liest das Panel von der Webseite.
  assert.equal(await readFile("public/panel-fotoplaetze.json", "utf8"), panelText(gespeichert()), "Bitte `node scripts/write-foto-plaetze.mjs` ausführen");
});

test("nur vollständige Foto-Einträge gelten, unbekannte Plätze werden übergangen", () => {
  const foto = { sha256: "a".repeat(64), fokus: [50, 0], alt: "Mein Auto" };
  assert.deepEqual(checkFotos(undefined), {});
  assert.deepEqual(checkFotos({ lack: foto, "neuer-platz": 1 }), { lack: foto });
  for (const falsch of [null, [], "x", { lack: null }, { lack: { ...foto, sha256: "../x" } }, { lack: { ...foto, fokus: [50] } },
    { lack: { ...foto, fokus: [0, 101] } }, { lack: { ...foto, fokus: ["0", 1] } }, { lack: { ...foto, alt: " " } }, { lack: { ...foto, alt: "x".repeat(201) } }])
    assert.equal(checkFotos(falsch), null, JSON.stringify(falsch));
});

test("jede Datei hat Maße und Format der eingebauten, Ausschnitt folgt dem Fokus, Text bleibt lesbar", async () => {
  const original = await bild();
  for (const [file, format] of [["/x.avif", "heif"], ["/x.webp", "webp"], ["/x.jpg", "jpeg"]]) {
    const info = await sharp(await fotoVariante(original, file, [480, 640], [0, 50])).metadata();
    assert.deepEqual([info.width, info.height, info.format, info.exif], [480, 640, format, undefined]);
  }
  const [r0, , b0] = await mean(await fotoVariante(original, "/x.jpg", [300, 600], [0, 50]));
  const [r1, , b1] = await mean(await fotoVariante(original, "/x.jpg", [300, 600], [100, 50]));
  assert.ok(r0 > 180 && b0 < 15 && b1 > 180 && r1 < 15, `${r0} ${b0} ${r1} ${b1}`);
  const hell = await bild("#ffffff", "#ffffff");
  assert.ok(Math.abs((await mean(await fotoVariante(hell, "/x.jpg", [400, 200], [50, 50], 20)))[0] - 20) <= 2);
  assert.equal((await mean(await fotoVariante(hell, "/x.jpg", [400, 200], [50, 50])))[0], 255);
});

test("Austausch, Ausfall, Neustart ohne Panel und Rückkehr zum Original", async (t) => {
  const cacheDir = await mkdtemp(join(tmpdir(), "wg-fotos-"));
  t.after(() => rm(cacheDir, { recursive: true }));
  const original = await bild(), foto = { sha256: sha(original), fokus: [0, 50] as [number, number], alt: "Rot" };
  const register: FotoRegister = new Map();
  let abrufe = 0, antwort: () => Promise<Uint8Array> = async () => { throw new Error("Panel aus"); };
  const fetchFoto = () => { abrufe++; return antwort(); };
  const sync = createFotoSync({ fetchFoto, register, cacheDir });
  assert.equal(await sync({ "hintergrund-linien": foto }), false);
  antwort = async () => new Uint8Array([1, 2, 3]);
  assert.equal(await sync({ "hintergrund-linien": foto }), false, "falsche Prüfsumme");
  assert.equal(register.size, 0, "das eingebaute Foto bleibt");
  antwort = async () => original;
  assert.equal(await sync({ "hintergrund-linien": foto }), true);
  assert.deepEqual([...register.keys()], ["/media/sandbox/bg-chrome-curves.webp"]);
  assert.equal(abrufe, 3);
  const neu: FotoRegister = new Map();
  assert.equal(await createFotoSync({ fetchFoto: async () => { throw new Error("Panel aus"); }, register: neu, cacheDir })({ "hintergrund-linien": foto }), true);
  assert.equal(neu.get("/media/sandbox/bg-chrome-curves.webp")!.etag, register.get("/media/sandbox/bg-chrome-curves.webp")!.etag);
  assert.equal(await sync({}), true);
  assert.equal(register.size, 0);
});

test("Auslieferung unter der alten Adresse mit denselben Kopfzeilen", async () => {
  const bytes = new Uint8Array([7, 8, 9]);
  const files = new Map([["/media/lack.webp", { bytes, type: "image/webp", etag: '"neu"' }]]);
  const next = async (request: Request) => new Response(request.method === "HEAD" ? null : "alt", {
    headers: { "x-content-type-options": "nosniff", etag: '"alt"', "last-modified": "gestern", "content-length": "3", "cache-control": "public, max-age=3600" },
  });
  const handle = withLiveFotos(next, () => files);
  const get = (path: string, init?: RequestInit) => handle(new Request(`https://white-gloss.example${path}`, init));
  const neu = await get("/media/lack.webp?v=1");
  assert.deepEqual(new Uint8Array(await neu.arrayBuffer()), bytes);
  assert.deepEqual(["x-content-type-options", "etag", "last-modified", "cache-control"].map((name) => neu.headers.get(name)),
    ["nosniff", '"neu"', null, "public, max-age=300, must-revalidate"]);
  assert.equal((await get("/media/lack.webp", { headers: { "if-none-match": 'W/"neu"' } })).status, 304);
  assert.equal((await get("/media/lack.webp", { method: "HEAD" })).headers.get("content-length"), "3");
  for (const [path, init] of [["/media/leder.webp"], ["/lack.webp"], ["/media/lack.webp", { method: "POST" }]] as [string, RequestInit?][])
    assert.equal(await (await get(path, init)).text(), "alt");
  assert.equal(await (await withLiveFotos(next, () => undefined)(new Request("https://white-gloss.example/media/lack.webp"))).text(), "alt");
});

test("Fassung gilt erst als übernommen, wenn alle Fotos bereitstehen; Preise gelten sofort", async () => {
  const secret = "synthetic-shared-server-token-00000000";
  const raw = JSON.stringify({ protocol: LIVE_PROTOCOL, live: { revision: 4, publishedAt: "2026-12-22T21:00:00.000Z", preise: { basis: 159 }, fotos: {} } });
  const text = { raw, signature: createHmac("sha256", secret).update(raw).digest("hex") };
  const gemeldet: number[] = [], angewendet: number[] = [];
  let bereit = false;
  const reader = createLiveReader({
    secret, fetchSigned: async (revision) => { gemeldet.push(revision); return text; },
    apply: (live) => void angewendet.push(live.revision), syncFotos: async () => bereit,
  });
  await reader.refresh();
  await reader.refresh();
  assert.deepEqual([gemeldet, angewendet], [[0, 0], [4]]);
  bereit = true;
  await reader.refresh();
  assert.deepEqual([gemeldet, angewendet], [[0, 0, 0, 4], [4]]);
});

test("Bildbeschreibung wechselt mit dem Foto, Zierbilder bleiben ohne Text", () => {
  const texte = fotoTexte({ "hintergrund-linien": { sha256: "a".repeat(64), fokus: [50, 50], alt: "</script>Mein BMW" } });
  const code = photoAltScript(texte);
  assert.doesNotMatch(code, /<\/script/);
  const image = (src: string, alt: string) => ({ alt, getAttribute: () => src });
  const images = [image("/media/sandbox/bg-chrome-curves.webp", "Alt"), image("/media/sandbox/bg-chrome-curves.webp", ""), image("/media/lack.webp", "Lack")];
  runInNewContext(code, { document: { querySelectorAll: () => images }, MutationObserver: class { observe() {} } });
  assert.deepEqual(images.map((entry) => entry.alt), ["</script>Mein BMW", "", "Lack"]);
});
