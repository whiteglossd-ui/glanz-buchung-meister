---
name: luxury-webdesign
description: Gestaltet und prüft edle High-End-Weboberflächen für White-Gloss Detailing (white-gloss.de) mit dunkler Luxus-Ästhetik, flüssigen Animationen und optimaler Mobile-Performance.
---

# Luxury-Webdesign White-Gloss

## Stil

- **Farben:** tiefes Schwarz/Anthrazit, harte Kontraste, Weiß/Silber als Akzent.
- **Raum:** großzügiger Weißraum, klare Raster, wenige Elemente pro Abschnitt.
- **Typografie:** edel, ruhig, klare Hierarchie; vorhandene Schriften/Tokens aus `src/` nutzen, nicht raten (per `Grep` prüfen).
- **Bewegung:** flüssige, dezente Scroll-Animationen; nur `transform`/`opacity`; `prefers-reduced-motion` respektieren.

## Vermeiden

- Billige Standard-Karten, bunte Verläufe, überladene Effekte, Glitzer/Schatten-Spielereien.

## Prüfen (immer)

- **Desktop- und Smartphone-Ansicht** (iOS/Android-Breiten, Safe Areas, Touch-Ziele ≥ 44 px).
- **Ladezeit:** Bilder in passender Größe/modernem Format, `loading="lazy"` unterhalb des Folds, Videos mit Poster und ohne Autoplay-Ton.
- Kontrast lesbar (bestehenden Test `src/lib/contrast.test.ts` beachten).
- Keine lokale Vorschau starten (siehe `CLAUDE.md`/`AGENTS.md`); visuelle Prüfung nur auf der Live-Seite.
- Partnerleistungen nie als eigene Leistung gestalten.
