# Meta-Pixel nach Einwilligung (Draft, 22.12.2026)

Lars-Entscheidung: Meta-Pixel in die Webseite einbauen. Datensatz `1057840383604376`.
Stand: **implementiert und getestet, nicht veröffentlicht.** Nichts live ohne Lars' Vorschau-Freigabe.

## Was gebaut ist

| Punkt | Umsetzung | Warum |
| --- | --- | --- |
| Laden erst nach Einwilligung | `src/lib/metaPixel.ts`, `loadMetaPixel()` nur bei `wg-consent = accepted` | § 25 TDDDG: vor „Akzeptieren“ kein Meta-Skript |
| Keine Cookies vor Einwilligung | Kein Skript, kein `fbq`, kein `_fbp` vor dem Klick | Gleicher Weg wie Google Tag |
| Keine Test-Events vor Freigabe | Lädt nur auf `white-gloss.de` und `www.white-gloss.de` | CI, Vorschau und lokal senden nie an den echten Datensatz |
| PageView | Einmal nach `init`, danach Metas eigener Verlaufs-Hook | `disablePushState` würde weitere PageViews der Sitzung verschlucken (Testbericht vixi.agency) |
| ViewContent | `/pakete/classic`, `/pakete/signature`, `/pakete/ceramic`, einmal je Aufruf | Paketseiten laut Auftrag |
| Lead | Nach gespeicherter Anfrage mit `WG-…`-Nummer: Terminanfrage, Fotoanfrage, Rundum-Service, Konfigurator | Nur echte Eingänge. `TEST-…` aus dem Konfigurator zählt nicht |
| Contact | Klick auf `tel:` oder WhatsApp (Seiten-Rahmen und Visitenkarte) | E-Mail und Instagram zählen nicht |
| Kein Advanced Matching | `fbq('init', id)` ohne drittes Argument, `autoConfig` aus | Keine Kundendaten an Meta |
| Keine Kundendaten in Ereignissen | Nur `content_category` bzw. Paket-Slug. Keine Vorgangsnummer, keine Nummer, kein Link | Test prüft das |
| Gesperrte Seiten | Kein Laden und keine eigenen Ereignisse auf `/auftragsstatus`, `/danke`, `/login`, `/admin` | Dort stehen Zugangsschlüssel oder Vorgangsnummern in der Adresse |
| Admin-Schutz | Wechsel in `/login` oder `/admin` bei geladenem Pixel: Seite lädt neu | Entlädt das Pixel, damit es Admin-Adressen nicht mitliest |
| Widerruf | `fbq('consent','revoke')`, `fbq` stumm, `_fbp`/`_fbc` gelöscht, Seite lädt neu | Banner und Visitenkarte stoppen Google und Meta ohne Kurzschluss |
| Schalter | `VITE_META_PIXEL_ID=off` schaltet ab | Notbremse ohne Code-Änderung |
| CSP | `script-src https://connect.facebook.net`, `img-src https://www.facebook.com`, `connect-src https://www.facebook.com https://connect.facebook.net` | Nur exakte Hosts, keine Platzhalter |
| Texte | Banner und Visitenkarte nennen das Meta-Pixel. Datenschutz: neuer Abschnitt 6b, alte Aussage „kein Meta-Pixel“ entfernt | Transparenz-Pflicht |

## Quellen (geprüft)

- Meta Basis-Code, `autoConfig`, CSP-Host `connect.facebook.net`: developers.facebook.com/docs/meta-pixel/advanced
- Einwilligungs-API `consent revoke/grant`: developers.facebook.com/docs/meta-pixel/implementation/gdpr
- `_fbp` als Erstanbieter-Cookie: developers.facebook.com, Seite „fbp and fbc Parameters“
- SPA-Verhalten, `disablePushState` nicht empfohlen: developers.facebook.com/docs/meta-pixel/implementation/tag_spa
- Gemeinsame Verantwortung Art. 26 DSGVO und Adresse Merrion Road: facebook.com/legal/controller_addendum
- EU-US Data Privacy Framework, Meta Platforms, Inc. aktiv: dataprivacyframework.gov, Teilnehmer 4452

## Prüfungen (lokal)

- `npm run lint`: 0 Fehler
- `npm run typecheck`: 0 Fehler
- `npm test`: 1092 bestanden, 0 fehlgeschlagen (16 neue Meta-Tests, 1 neuer CSP-Test)
- `npm run build`: erfolgreich
- Gegenprobe: neue Tests waren vor dem Code rot (Modul fehlte, CSP ohne Meta-Hosts)
- CI-Konsens-Prüfung `check-consent-startup` läuft auf 127.0.0.1: dort lädt Meta nie. Die Prüfung erwartet bei Zustimmung genau einen externen Lader (Google). Jeder Meta-Aufruf würde sie rot machen

## Nicht verifiziert

- Echte Übertragung an Meta (Pixel Helper, Events Manager). Erst nach Freigabe und Livegang möglich.
- Ob Metas Verlaufs-Hook auch `replaceState` meldet. Laut Testbericht ja.
- Ob `autoConfig` den automatischen erweiterten Abgleich abschaltet. Laut Fachquellen nein: Einstellung im Events Manager.

## Danke-Seite mit Vorgangsnummer (behoben, vorher Grenze)

- Problem: Metas Skript hängt sich an `pushState`/`replaceState` und meldet jeden Seitenwechsel innerhalb der Seite als PageView mit voller Adresse. Nach einer Terminanfrage wechselt der Konfigurator auf `/danke?vorgang=WG-…`.
- Lösung: `pauseMetaPixel()` direkt vor diesem Wechsel (Konfigurator) und vor Klicks auf `/danke`, `/auftragsstatus`, `/login`, `/admin` (Seitenrahmen).
  - Skript geladen: erst Lead, dann `fbq('consent','revoke')`. Laut öffentlichem `fbevents.js` (geprüft am 22.12.2026) landet danach jeder Befehl außer `consent`, auch die automatische PageView, nur noch in der Warteschlange. Gesendet wird erst nach `grant`. Ein `grant` gibt es in dieser Sitzung nicht.
  - Skript noch nicht ausgeführt: Warteschlange wird verworfen (auch der Lead). Sonst würde Meta sie erst auf der Danke-Seite mit deren Adresse abarbeiten.
  - Bis zum nächsten vollständigen Seitenladen sendet das Pixel nichts mehr. Folge: Nach einer Anfrage fehlen weitere PageViews dieser Sitzung. Bewusst so, Datenschutz vor Messung.
- `disablePushState` hilft nicht: Das Skript liest den Wert nur einmal beim ersten Ereignis.
- Tests: `metaPixel.test.ts`, Block „Pause vor Danke-Seite“ (4 Fälle, vorher rot).
- Nicht verifiziert: Verhalten im echten Browser mit Metas Server. Erst mit Pixel Helper nach Freigabe prüfbar.

## Für Lars nach Freigabe

1. Events Manager → Datensatz 1057840383604376 → Einstellungen: **„Automatischer erweiterter Abgleich“ aus**. Sonst kann Meta Formularfelder selbst abgleichen.
2. Events Manager: „Automatische Ereignisse“ aus (wir senden nur eigene).
3. Test-Events erst nach Livegang: Meta Pixel Helper auf white-gloss.de, einmal „Akzeptieren“, Paketseite, Telefon-Klick.
4. Datenschutz-Abschnitt 6b rechtlich gegenlesen lassen (kein Rechtsrat durch Claude).
