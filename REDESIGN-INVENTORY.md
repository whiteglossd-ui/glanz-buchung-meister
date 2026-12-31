# Redesign Inventory (Sandbox, M4 Baseline)
Generated: home-page zone A

## Internal/external hrefs found (
2
)
- #ablauf
- #preise

## Headings found (
16
)
- h2: 
- h3: {p.name}
- h2: {regional ? "Termin fÃ¼r LoÃŸburg anfragen." : "Gib uns den
- h3: {titel}
- h1: 
- h1: {homeCopy.heading}
- h2: Der Lack im Streiflicht.
- h2: Lederpflege im Detail.
- h2: {statement.split(" ").map((word, i) => (
- h2: 
- h3: {t}
- h2: {regional ? "Ergebnisse aus unserer Werk
- h3: {`BÃ¼ro und Fahrzeugannahme in ${site.city}`}
- h3: LoÃŸburg (Kreis Freudenstadt)
- h2: {regional ? "Fahrzeugaufbereitung fÃ¼r LoÃŸb
- h2: {regional ? "Hol- & Bringservice im Kreis Fr

## Audit M4/M5 (sandbox only)
- Routes checked 200: / /leistungen /faq /ratgeber /impressum /datenschutz
- typecheck: exit 0
- Content files (data/components copy) unchanged; only CSS/theme/root-import/vite-port changed, plus .env removed in copy

## Pilot folierung.tsx BASELINE
links: 

keywords: 
Folie=67, Farbton=1, Finish=3, Neulackierung=1, Außenflächen=0, Pauschalpreis=1, Begutachtung=1, Fahrzeuggröße=0, Umfang=3, Zustand des Lacks=1

## Pilot folierung.tsx AFTER
keywords preserved (Farbton/Finish/Neulackierung/Aussenflaechen/Pauschalpreis/Begutachtung/Fahrzeuggroesse/Umfang/Zustand des Lacks all >= baseline)
route /folierung status 200; diff 2 lines

## Pilot smart-repair.tsx
1 text block shortened; keywords Smart Repair/Schaden/Stelle/punktuelle Reparatur/Lackierarbeiten/Dellen druecken preserved; route check done

## Pilot dellen-druecken.tsx
2 text blocks shortened; keywords preserved; route 200 (see chat check)

## Autonomous sweep: Pauschalpreis pattern
scanned zone A files: 
28
changed: 
lackierarbeiten.tsx: 1; smart-repair.tsx: 1

## Autonomous sweep audit
routes checked 26/27 HTTP 200 (/ueber-uns 404 offline: loader notFound without published studio doc/DB, file untouched)
llms.txt exists in public/
typecheck see chat

## M6/M7 Audit
routes_ok=
27
/
27
changed_link_lines=0
zone_b_files_changed=none
home_jsonld_blocks=2
llms.txt present
typecheck exit 0
remote empty; original untouched

## Hero scroll image replaced (sandbox only)
- reel__poster / door-journey poster removed from home hero JSX; .reel__media now only shade
- sh-hero-fallback img = /images/hero-three-cars-blue.webp (reduced-motion/no-video fallback)
- hero video = /images/hero-three-blue.mp4, poster = hero-three-cars-blue.webp
- sandbox-home.css scripting:none background now hero-three-cars-blue.webp
- homeHero preload desktop = hero-three-cars-blue.webp; mobile preload unchanged (portrait file)
- typecheck exit 0; /, video, image HTTP 200; browser: video playing, reelPoster absent
