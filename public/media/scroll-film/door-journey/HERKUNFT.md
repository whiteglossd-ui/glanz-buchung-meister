# White Gloss: Studiofahrt zur Fahrertür

Inhaberauftrag vom 15. Dezember 2026: die bereits freigegebene Klassik-Fahrt
(Heck, Seite, Tür öffnet, Innenraum) kürzer, ruhiger und dunkler als
Scroll-Hintergrund der Startseite. Der Inhaber hat das Hochformat-Original
erneut bereitgestellt; es ist bitgleich mit `../classic-mobile-540.mp4`.
Atmosphärisches Material, kein Nachweis eines Kundenfahrzeugs.
Keine neue Generierung, kein Stockkauf, kein externer Upload.

## Quellen (im Repo)

- `../classic-desktop-1280.mp4`, 1280 × 720, 192 Bilder, 24 Bilder/s.
  SHA-256: `1613b73ace87d5876adaae7a970d57a5a354863199a8b2b7d54440db8aeb0d32`.
- `../classic-mobile-540.mp4`, 540 × 960, 192 Bilder, 24 Bilder/s.
  SHA-256: `bfbc317cf93f310cabdba0fdf2a52e344a3cdb961efa51ea8e227350edd94264`.

## Schnitt und Ausgabe

`bash scripts/prepare-door-journey.sh`

- Bild 32 bis 167 (1,33 s bis 7,0 s): Die Desktopfassung hat bei Bild 31 einen
  harten Schnitt. Danach läuft die Kamera ohne Bildsprung bis in den Innenraum.
  136 Bilder, 5,67 s bei 24 Bildern/s.
- Tonkurve `0/0 0.25/0.2 0.6/0.5 1/0.8`: Softbox-Lichter und Mitteltöne gesenkt,
  damit die Kapiteltexte darüber ruhig lesbar bleiben.
- H.264, jedes Bild ein Schlüsselbild, keine B-Frames, `faststart`, keine Tonspur.
  Beliebige Scroll-Positionen brauchen damit kein Nachdekodieren.
- Poster = erstes Filmbild aus derselben verlustfreien Zwischenstufe.

| Ausgabe | Maße | Bytes |
| --- | --- | ---: |
| `door-desktop-1280.mp4` | 1280 × 720 | 2.456.198 |
| `door-mobile-540.mp4` | 540 × 960 | 1.787.113 |
| `poster-desktop-1280.webp` | 1280 × 720 | 32.936 |
| `poster-mobile-540.webp` | 540 × 960 | 18.964 |

Bildzahl und vollständige Decodierung prüft das Skript. Das Video lädt weiterhin
erst nach der ersten Scrollbewegung; Reduced Motion, Datensparen, flache
Querformat-Fenster und direkte Buchungseinstiege behalten das Standbild.
