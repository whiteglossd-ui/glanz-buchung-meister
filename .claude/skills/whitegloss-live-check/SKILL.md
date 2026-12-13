---
name: whitegloss-live-check
description: Prüft die Live-Seiten https://white-gloss.de und https://panel.white-gloss.de per curl auf Statuscode, Weiterleitungen, Header und HTML/JSON und gleicht sie mit dem Repo-Code ab. Nutzen bei "Ist die Seite online?", nach Deployments oder bei Abweichungen zwischen Code und Live-Stand.
---

# Live-Check White Gloss

## Ablauf
1. Pro URL ausführen (nur lesend, keine Formulare/POSTs, keine echten Anfragen):
   - `curl -sS -L -D - -o /tmp/body.html https://white-gloss.de`
   - `curl -sS -L -D - -o /tmp/body.html https://panel.white-gloss.de`
   (Body-Datei im Scratchpad statt `/tmp` ablegen, falls vorhanden.)
2. Auswerten: Statuscode, Redirect-Kette (`Location`), Header (`content-type`, `cache-control`, Security-Header), Titel/Meta/JSON-LD im HTML.
3. Mit Repo abgleichen: per `Grep` die gefundenen Texte/Routen in `src/` suchen, Dateipfad notieren.
4. Bericht: nur **verifizierte** Befunde, je mit URL + Dateipfad.

## Regeln
- Hinter Login (Panel) nicht spekulieren: nur melden, was ohne Login sichtbar ist (z. B. Weiterleitung auf Login = Status/`Location`).
- Nicht prüfbar → exakt `Nicht verifiziert`.
- Keine Zugangsdaten verwenden oder erfragen; `.env` nicht lesen.
- Blockiert der Proxy den Host, das kurz melden statt zu raten.
