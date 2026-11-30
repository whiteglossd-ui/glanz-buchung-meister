# Gesamtprüfung der Website (30.11.2026)

Auftrag des Betreibers (Lars, 30.11.2026, 30-Punkte-Arbeitsauftrag „Prüfung und Korrektur der
gesamten White-Gloss-Website“). Ziel: Qualitäts-, Fehler- und Konsistenzkorrektur ohne
Änderung von Design, Preisen, Berechnungslogik, Buchungsablauf, Rechtstexten, Panel oder URLs.

Entscheidungen des Betreibers in diesem Auftrag (Entscheidungskarten im Projekt-Thread):

- Loßburg: „Neueröffnung Mitte Januar 2027“ bleibt. Der Wert steht nur noch zentral in
  `src/data/home-location.ts` (`lossburgLocation.opening`); alle Seiten lesen ihn von dort.
- Fotos per WhatsApp: erlaubt. Die Beratungsbox heißt „Erste Einschätzung per Foto“.
- Panel verschickt Terminbestätigung, Storno, Erinnerung und Bewertungs-Mail; das
  Bewertungs-Häkchen im Formular bleibt unverändert.

## Methode

- Live-Crawl von https://white-gloss.de im Browser (keine lokale Website, siehe AGENTS.md):
  261 URLs (Sitemap, alle Stadt- und Leistungskombinationen, Rechtsseiten, 404-Test).
- Je Seite: Status, Weiterleitung, Title, Description, Canonical, robots, H1-Anzahl,
  JSON-LD-Typen, interne Links, Bilder ohne alt, Buttons ohne Namen.
- Textprüfung im SSR-HTML und im gerenderten Text (Satzzeichen, Leerzeichen, Preisformat,
  Sie-Ansprache, alte Paketnamen, Garantie-/Absolutaussagen, Platzhalter).

## Geänderte Stellen

| Bereich | Datei | Änderung |
| --- | --- | --- |
| Startseite Abholung | `src/components/dark/dark-home.tsx`, `src/lib/city-copy.ts`, `src/styles/site-polish.css` | Überschrift „Hol- & Bringservice für dein Fahrzeug“ und Einleitung nach Vorgabe; doppelter Punkt „MwSt..“ entfernt; Karten: „Horb am Neckar · kostenlos“, „Loßburg · Preis nach Adresse“, zugängliche Namen je Karte; Hinweise zu Loßburg und Sindelfingen unter der Tabelle |
| Startseite Termin | `src/components/dark/dark-home.tsx` | Einleitung „Was braucht dein Auto?“ nach Vorgabe |
| Rezensionen | `src/components/review-showcase.tsx` | Transparenzhinweis nach Vorgabe (einmal im DOM, geprüft) |
| Beratungsbox | `src/components/whatsapp-photo-cta.tsx` | „Erste Einschätzung per Foto“, Text und Vorteile nach Vorgabe |
| Leistungen | `src/routes/leistungen.index.tsx` | „Fahrzeugpflege, Politur und Schutz“, Einleitung, Standortauswahl mit zentralem Loßburg-Status; fehlendes Leerzeichen „€inkl.“ |
| Leistungsseiten | `src/data/site.ts`, `src/routes/leistungen.$slug.index.tsx` | H1 und Einleitung (neues Feld `intro`) für Fahrzeugaufbereitung, Innenraum, Lackkorrektur, Keramik, Lederpflege, Lederreparatur, Ozon; Ozon-Eignung als echte Liste; „ab 149 €inkl.“ → mit Leerzeichen |
| Partnerseiten | `src/routes/folierung.tsx`, `lackierarbeiten.tsx`, `dellen-druecken.tsx`, `smart-repair.tsx` | H1 und Einleitung nach Vorgabe |
| Preise | `src/routes/preise.tsx` | „Pakete & Preise.“, Einleitung und Preishinweis nach Vorgabe |
| Formular | `src/components/configurator.tsx`, `src/components/rundum-service-form.tsx` | Datenschutz-Satz grammatisch korrigiert (keine neue Erklärung, Checkbox unverändert); Zustandsfeld mit Hinweistext; vorläufiger Preis nach Vorgabe; „inkl. 19 % MwSt.“ einheitlich |
| Kontakt | `src/routes/kontakt.tsx` | Einleitung nach Vorgabe |
| Horb | `src/data/site.ts`, `src/components/city-landing.tsx`, `src/lib/city-logistics.ts` | Einleitung und „Direkte Fahrzeugabgabe in Horb am Neckar“ nach Vorgabe; „einziger Werkstattstandort“ ersetzt durch zentralen Loßburg-Status |
| Loßburg, Freudenstadt | `src/data/site.ts` | Texte nach Vorgabe, Datum aus zentraler Quelle |
| Stadtseiten | `src/components/city-landing.tsx`, `src/lib/city-logistics.ts` | „Dieselben drei Pakete wie in Horb.“ (17 Seiten) ortsbezogen ersetzt; „Keramikschutz“ (Rottenburg) → „Keramikversiegelung“ |
| Loßburg-Datum | `dark-chrome.tsx`, `configurator.tsx`, `rundum-service-form.tsx`, `partner-landing.tsx`, `city-regional-service.tsx`, Partnerseiten-FAQ | Fest eingetragenes „Mitte Januar 2027“ liest jetzt `lossburgLocation.opening` |
| Tests | `scripts/qa/rundum-ui.mjs`, `scripts/smoke-production.mjs` | Erwartete Überschriften angepasst |

## Bewusst unverändert

- Rechtstexte (Impressum, Datenschutz, AGB, Widerruf, Datenlöschung, Barrierefreiheit): Sie-Ansprache bleibt, keine inhaltliche Änderung.
- Fahrzeugklassen-Bezeichnungen („SUV / Limousine“, „Transporter“): gehen an CRM, Datenbank und Panel; Umbenennung braucht Freigabe.
- H1 der Horb-Ortsseite „Fahrzeugaufbereitung mit Abholung in Horb am Neckar“: die Startseite besetzt bereits „Fahrzeugaufbereitung in Horb am Neckar“ (doppelte H1 vermeiden).
- Laufband-Slogan: liegt in einem `aria-hidden`-Bereich und bewegt sich bei „Bewegung reduzieren“ nicht.
- Überschriften-Leerzeichen am Handy („inLoßburg“) und RO-App: PR #44. Luxusfahrzeug-Fotos: PR #45.
