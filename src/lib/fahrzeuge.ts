/**
 * Fahrzeug erkennen statt nach der Größe fragen (Lars, 24.12.2026, 13:57 Uhr). Browser und Server rechnen gleich.
 *
 * Zuordnung der Modellreihen: Kraftfahrt-Bundesamt, Statistik FZ 12 (Bestand nach Segmenten und Modellreihen, Ausgaben 2020 und 2025).
 * Minis und Kleinwagen = Kleinwagen, Kompakt = Kompakt, Mittelklasse und Obere Mittelklasse = Mittelklasse/Limousine,
 * SUVs und Geländewagen = SUV, Oberklasse = persönliche Begutachtung. Neuere Reihen, die dort noch fehlen, folgen ihrem
 * Vorgänger oder ihrer Bauart. Mini-Vans, Großraum-Vans und Hochdachkombis ordnen wir nicht selbst zu: Dort fragt die Seite nach.
 *
 * Entscheidungen von Lars, 24.12.2026, 17:06 Uhr:
 * - VW Touran und VW Caddy sind Vans, ohne Rückfrage.
 * - Nur Luxus-Sportwagen gehen zur Begutachtung: alle Porsche-Sportwagen und Modelle ab rund 80.000 € (Grenze wie auf /luxusfahrzeuge).
 *   Normale Sportwagen bekommen den Preis ihrer Größe: Roadster = Cabrio, Coupés und Sportlimousinen = Mittelklasse, wie VW Scirocco.
 * Einträge aus dem Panel (`angebot.fahrzeuge`) gehen immer vor.
 */
import { fahrzeugSchluessel, type AngebotFahrzeug } from "./konfigurator-angebot.mjs";

export type Aufbau = "kleinwagen" | "kompakt" | "mittelklasse" | "limousine" | "suv" | "cabrio" | "van" | "oldtimer";
type Klasse = "klein" | "kompakt" | "mittel" | "ober" | "suv" | "cabrio" | "van" | "begutachtung" | "minivan" | "familienvan" | "pickup" | "crossover";
type Marke = { name: string; alias?: string[] } & Partial<Record<Klasse, string>>;

/** „Golf|Golf GTI“: Der erste Name erscheint in den Vorschlägen, die übrigen sind Schreibweisen. */
const MARKENDATEN: Marke[] = [
  { name: "Alfa Romeo", alias: ["alfa"], klein: "MiTo", kompakt: "147, Giulietta, GT, 145, 146", mittel: "156, 159, Brera, Giulia, 4C", ober: "166, 164", suv: "Stelvio, Tonale, Junior", cabrio: "Spider", begutachtung: "8C" },
  { name: "Alpine", mittel: "A110", suv: "A390", klein: "A290" },
  { name: "Audi", klein: "A1|S1, A2", kompakt: "A3|S3|RS3", mittel: "A4|S4|RS4, A5|S5|RS5, 80, 90, TT|TTS|TTRS", ober: "A6|S6|RS6, 100, 200", suv: "Q2|SQ2, Q3|RSQ3, Q4 e-tron|Q4, Q5|SQ5, Q6 e-tron|Q6|SQ6, Q7|SQ7, Q8|SQ8|RSQ8, e-tron", begutachtung: "A7|S7|RS7, A8|S8, R8, e-tron GT" },
  { name: "BMW", alias: ["bmw alpina", "alpina"], klein: "i3", kompakt: "1er|M135i|M140i|128ti, 2er|M2|M235i|M240i", mittel: "3er|M3|M340i|M340d|ActiveHybrid 3, 4er|M4|M440i|i4, B3|D3|B4|D4, Z3 Coupé, Z4 Coupé", ober: "5er|M5|M550i|M550d|i5|B5|D5", suv: "X1|iX1, X2|iX2, X3|iX3, X4, X5, X6, X7, iX, XM", cabrio: "Z1, Z3, Z4", begutachtung: "6er|M6, 7er|i7|B7, 8er|M8|M850i|B8, i8, Z8, M1" },
  { name: "BYD", klein: "Dolphin Surf", kompakt: "Dolphin", mittel: "Seal", ober: "Han", suv: "Atto 2, Atto 3, Seal U, Sealion 7, Tang" },
  { name: "Cadillac", suv: "Escalade, XT4, XT5, XT6, Lyriq, SRX", ober: "CTS, BLS, ATS" },
  { name: "Chevrolet", alias: ["chevy", "daewoo"], klein: "Matiz, Spark, Aveo, Kalos, Lanos", kompakt: "Cruze, Lacetti, Nubira", mittel: "Epica, Evanda, Malibu, Camaro", suv: "Captiva, Trax, Tahoe, Blazer", minivan: "Rezzo", familienvan: "Orlando", begutachtung: "Corvette" },
  { name: "Chrysler", kompakt: "Neon", mittel: "Sebring, Stratus, Crossfire", ober: "300C|300M", minivan: "PT Cruiser", familienvan: "Voyager|Grand Voyager" },
  { name: "Citroën", alias: ["citroen"], klein: "C1, C2, C3|ë-C3, C-Zero, AX, Saxo", kompakt: "C4|ë-C4|C4 X, Xsara, ZX, C-Elysée", mittel: "C5, Xantia, C5 X", ober: "C6, XM", suv: "C3 Aircross, C4 Aircross, C4 Cactus, C5 Aircross, C-Crosser", minivan: "C3 Picasso, Xsara Picasso", familienvan: "C4 Picasso|C4 SpaceTourer|Grand C4 Picasso|Grand C4 SpaceTourer, C8, Evasion, Berlingo|ë-Berlingo, Nemo", van: "Jumper|ë-Jumper, Jumpy|ë-Jumpy, SpaceTourer" },
  { name: "Cupra", kompakt: "Leon, Born", suv: "Formentor, Ateca, Tavascan, Terramar" },
  { name: "Dacia", klein: "Spring", kompakt: "Sandero, Logan", suv: "Duster, Bigster", minivan: "Lodgy", familienvan: "Jogger, Dokker" },
  { name: "Daihatsu", klein: "Cuore, Move, Trevis, Charade, Copen, Materia, Sirion, YRV", suv: "Terios, Feroza" },
  { name: "Dodge", kompakt: "Caliber", mittel: "Challenger", ober: "Charger", suv: "Nitro, Durango", familienvan: "Journey, Caravan|Grand Caravan", pickup: "Ram", begutachtung: "Viper" },
  { name: "DS", alias: ["ds automobiles"], klein: "3|DS3", kompakt: "4|DS4", mittel: "5|DS5", ober: "9|DS9", suv: "3 Crossback|DS3 Crossback, 7|DS7|7 Crossback|DS7 Crossback" },
  { name: "Fiat", alias: ["abarth"], klein: "500|500e|500C|595|695, Panda|Grande Panda, Cinquecento, Seicento, Punto|Grande Punto|Punto Evo, Uno", kompakt: "Bravo, Brava, Stilo, Tipo, Palio", mittel: "Croma, Linea, Marea, Tempra, Coupé", suv: "500X, 600|600e, Sedici, Fullback", cabrio: "Barchetta, 124 Spider", minivan: "500L, Idea, Multipla, Qubo", familienvan: "Freemont, Ulysse, Doblò, Fiorino", van: "Ducato, Scudo, Talento" },
  { name: "Ford", klein: "Fiesta, Ka|Streetka, Fusion", kompakt: "Focus, Escort", mittel: "Mondeo, Cougar, Probe, Sierra, Mustang", ober: "Scorpio, Granada", suv: "Kuga, Puma, EcoSport, Edge, Explorer, Mustang Mach-E|Mach-E, Maverick, Capri, Bronco", minivan: "B-Max, C-Max|Focus C-Max", familienvan: "Grand C-Max, S-Max, Galaxy, Transit Connect|Tourneo Connect|Grand Tourneo Connect, Transit Courier|Tourneo Courier", van: "Transit, Transit Custom, Tourneo Custom, Tourneo, Nugget", pickup: "Ranger, F-150", begutachtung: "GT" },
  { name: "Genesis", mittel: "G70", ober: "G80", suv: "GV60, GV70, GV80", begutachtung: "G90" },
  { name: "GWM", alias: ["ora", "great wall"], kompakt: "Ora 03|03|Funky Cat, Ora 07|07", suv: "Wey 03, Wey 05" },
  { name: "Honda", klein: "Jazz, e|Honda e, Logo", kompakt: "Civic, Insight", mittel: "Accord, Prelude, CR-Z", ober: "Legend", suv: "CR-V, HR-V, ZR-V, e:Ny1", minivan: "FR-V", familienvan: "Stream, Odyssey", cabrio: "S2000", begutachtung: "NSX" },
  { name: "Hummer", suv: "H1, H2, H3" },
  { name: "Hyundai", klein: "i10, i20, Getz, Atos, Inster", kompakt: "i30, Ioniq, Accent, Lantra", mittel: "i40, Elantra, Sonata, Coupé, Ioniq 6, Genesis, Veloster", suv: "Tucson, Kona, Santa Fe, ix35, ix55, Bayon, Ioniq 5, Ioniq 9, Terracan, Nexo", minivan: "ix20, Matrix", familienvan: "Trajet", van: "H-1|H-1 Starex, Staria" },
  { name: "Infiniti", kompakt: "Q30", mittel: "Q50, G37, Q60", ober: "Q70, M", suv: "FX|FX35|FX37|FX50, QX30, QX50, QX70, EX" },
  { name: "Ineos", suv: "Grenadier", pickup: "Quartermaster" },
  { name: "Isuzu", pickup: "D-Max" },
  { name: "Iveco", van: "Daily" },
  { name: "Jaguar", mittel: "XE, X-Type", ober: "XF, S-Type", suv: "E-Pace, F-Pace, I-Pace", begutachtung: "XJ|XJ6|XJ8|XJR, XK|XK8|XKR, F-Type, E-Type" },
  { name: "Jeep", suv: "Renegade, Compass, Cherokee, Grand Cherokee, Wrangler, Avenger, Commander, Patriot", pickup: "Gladiator" },
  { name: "Kia", klein: "Picanto, Rio, EV2", kompakt: "Ceed|ProCeed, Cerato, K4, Shuma", mittel: "Optima, Magentis, EV4, Stinger", suv: "Sportage, Sorento, Stonic, Niro|e-Niro, XCeed, EV3, EV5, EV6, EV9", minivan: "Soul|e-Soul, Venga", familienvan: "Carens, Carnival", van: "PV5" },
  { name: "Lada", kompakt: "Granta, Vesta, Kalina, Priora", suv: "Niva" },
  { name: "Lancia", klein: "Ypsilon, Y, Y10", kompakt: "Delta", mittel: "Lybra", ober: "Thesis", minivan: "Musa", familienvan: "Phedra, Voyager" },
  { name: "Land Rover", alias: ["landrover", "range rover", "rover range"], suv: "Range Rover, Range Rover Evoque|Evoque, Range Rover Sport|Sport, Range Rover Velar|Velar, Discovery, Discovery Sport, Freelander, Defender|Defender 90|Defender 110|Defender 130" },
  { name: "Leapmotor", klein: "T03", suv: "B10, C10" },
  { name: "Lexus", kompakt: "CT|CT 200h", mittel: "IS|IS 200|IS 220|IS 250|IS 300, RC", ober: "GS, ES", suv: "NX, RX, UX, LBX, RZ, GX, LX", cabrio: "SC", begutachtung: "LS, LC, LFA" },
  { name: "Lynk & Co", suv: "01, 08", klein: "02" },
  { name: "MAN", van: "TGE" },
  { name: "Mazda", klein: "2|Mazda2, 121, Demio, MX-3", kompakt: "3|Mazda3, 323", mittel: "6|Mazda6, 626, 6e|Mazda6e, RX-8, RX-7", suv: "CX-3, CX-30, CX-5, CX-7, CX-60, CX-80, MX-30, Tribute", cabrio: "MX-5", minivan: "Premacy", familienvan: "5|Mazda5, MPV", pickup: "BT-50" },
  { name: "Mercedes-Benz", alias: ["mercedes", "mercedes benz", "benz", "mb", "daimler", "mercedes amg", "amg"], kompakt: "A-Klasse", mittel: "C-Klasse, CLA, 190|190E|190D, CLK, CLC", ober: "E-Klasse, CLE, EQE", suv: "GLA, GLB, GLC, GLK, GLE, GLS, GL|GL-Klasse, ML|ML-Klasse|M-Klasse, G-Klasse, EQA, EQB, EQC, EQE SUV", minivan: "B-Klasse, Vaneo", familienvan: "R-Klasse, Citan, T-Klasse, EQT", van: "V-Klasse, Vito|eVito, Viano, Sprinter|eSprinter, Vario, EQV, Marco Polo, MB 100", pickup: "X-Klasse", cabrio: "SLK|SLK-Klasse, SLC", begutachtung: "S-Klasse, Maybach, CL|CL-Klasse, CLS, SL|SL-Klasse, SLS|SLS AMG, SLR, AMG GT|GT, EQS|EQS SUV" },
  { name: "MG", alias: ["mg motor", "mg roewe"], klein: "3|MG3, ZR", kompakt: "4|MG4", mittel: "5|MG5, ZT", suv: "ZS|ZS EV, HS|EHS, Marvel R, S5|MGS5", cabrio: "Cyberster, TF, MGF|F" },
  { name: "Mini", alias: ["bmw mini", "austin", "mini cooper", "austin mini"], klein: "Mini|Cooper|Cooper S|Cooper D|Cooper SD|Cooper SE|Cooper E|One|One D|John Cooper Works|JCW, Coupé", kompakt: "Clubman", suv: "Countryman, Paceman, Aceman" },
  { name: "Mitsubishi", klein: "Colt, Mirage, i-MiEV", kompakt: "Lancer, Space Star", mittel: "Carisma, Galant, Eclipse, 3000 GT", suv: "ASX, Outlander, Eclipse Cross, Pajero, Pajero Sport, Pajero Pinin", minivan: "Space Runner", familienvan: "Grandis, Space Wagon", van: "L300", pickup: "L200" },
  { name: "Nissan", klein: "Micra, Pixo", kompakt: "Leaf, Almera, Pulsar, Tiida, Sunny", mittel: "Primera, 200SX, 350Z, 370Z", ober: "Maxima", suv: "Qashqai|Qashqai+2, X-Trail, Juke, Murano, Ariya, Pathfinder, Patrol, Terrano", minivan: "Note, Almera Tino, Cube", familienvan: "NV200|e-NV200, Townstar, Kubistar", van: "Primastar, NV300, NV400, Interstar", pickup: "Navara", begutachtung: "GT-R" },
  { name: "Opel", alias: ["vauxhall"], klein: "Corsa|Corsa-e, Adam, Karl, Agila, Tigra", kompakt: "Astra, Ampera, Kadett", mittel: "Insignia, Vectra, Signum, Calibra, Manta", ober: "Omega, Senator", suv: "Mokka|Mokka X|Mokka-e, Crossland|Crossland X, Grandland|Grandland X, Antara, Frontera, Ampera-e", cabrio: "Cascada, GT, Speedster", minivan: "Meriva", familienvan: "Zafira|Zafira Tourer, Combo|Combo Life, Sintra", van: "Vivaro, Movano, Zafira Life" },
  { name: "Peugeot", klein: "106, 107, 108, 205, 206, 207, 208|e-208, iOn", kompakt: "306, 307, 308|e-308, 301", mittel: "405, 406, 407, 408|e-408, 508, RCZ", ober: "605, 607", suv: "2008|e-2008, 3008|e-3008, 4007, 4008", minivan: "1007", familienvan: "5008|e-5008, 806, 807, Partner|Partner Tepee, Rifter|e-Rifter, Bipper", van: "Boxer, Expert, Traveller|e-Traveller" },
  { name: "Polestar", mittel: "2|Polestar 2", suv: "3|Polestar 3, 4|Polestar 4", begutachtung: "1|Polestar 1, 5|Polestar 5" },
  { name: "Porsche", suv: "Cayenne, Macan", begutachtung: "911|Carrera|GT3|GT2|Turbo S, 718|718 Cayman|718 Boxster, Boxster, Cayman, Panamera, Taycan, 924, 928, 944, 968, 918|918 Spyder, 356" },
  { name: "Renault", klein: "Twingo, Clio, Zoe, 5|R5|Renault 5, 4|R4|Renault 4", kompakt: "Mégane|Megane E-Tech, Fluence, R19|19", mittel: "Laguna, Talisman, Alpine", ober: "Safrane, Vel Satis, Latitude", suv: "Captur, Kadjar, Austral, Arkana, Koleos, Symbioz, Rafale, Scénic E-Tech", cabrio: "Wind", minivan: "Modus|Grand Modus", familienvan: "Scénic|Grand Scenic, Espace|Grand Espace, Kangoo", van: "Trafic, Master" },
  { name: "Rover", alias: ["mg rover"], klein: "25, 200|214", kompakt: "45, 400|416", mittel: "75, 600|620", ober: "800" },
  { name: "Saab", mittel: "9-3, 900", ober: "9-5, 9000" },
  { name: "Seat", klein: "Ibiza, Mii, Arosa, Cordoba, Marbella", kompakt: "Leon, Toledo, Born", mittel: "Exeo", suv: "Ateca, Arona, Tarraco, Formentor, Tavascan", minivan: "Altea|Altea XL", familienvan: "Alhambra" },
  { name: "Skoda", alias: ["škoda"], klein: "Fabia, Citigo, Felicia", kompakt: "Octavia, Scala, Rapid|Rapid Spaceback", mittel: "Superb", suv: "Karoq, Kodiaq, Kamiq, Enyaq, Elroq, Yeti, Epiq", minivan: "Roomster" },
  { name: "Smart", klein: "Fortwo|fortwo coupe|EQ fortwo, Forfour|EQ forfour", cabrio: "Roadster", suv: "#1, #3, #5" },
  { name: "SsangYong", alias: ["ssang yong", "kgm", "kg mobility"], suv: "Korando, Tivoli, Rexton, Torres, Actyon, Kyron", familienvan: "Rodius", pickup: "Musso" },
  { name: "Subaru", klein: "Justy", kompakt: "Impreza", mittel: "Legacy, Levorg, WRX|WRX STI, BRZ", ober: "Outback", suv: "Forester, XV, Crosstrek, Solterra, Tribeca", minivan: "Trezia" },
  { name: "Suzuki", klein: "Swift, Alto, Celerio, Splash, Baleno, Wagon R", kompakt: "Liana, Swace", mittel: "Kizashi", suv: "Vitara|e Vitara, Grand Vitara, S-Cross|SX4 S-Cross, SX4, Jimny, Samurai, Across", crossover: "Ignis" },
  { name: "Tesla", mittel: "Model 3", suv: "Model Y, Model X", begutachtung: "Model S, Roadster, Cybertruck" },
  { name: "Toyota", klein: "Yaris, Aygo, iQ, Starlet, Urban", kompakt: "Corolla, Auris, Prius, Paseo", mittel: "Avensis, Carina, Celica, Supra|GR Supra, GT86, GR86", ober: "Camry, Mirai", suv: "Yaris Cross, Corolla Cross, RAV4, C-HR, Highlander, Land Cruiser, bZ4X|bZ4X Touring, Aygo X, Urban Cruiser, FJ Cruiser", minivan: "Verso-S", familienvan: "Verso, Corolla Verso, Avensis Verso, Prius Plus, Previa, Picnic, Proace City", van: "Proace|Proace Verso, Hiace", pickup: "Hilux, Tundra", cabrio: "MR2" },
  { name: "Volkswagen", alias: ["vw", "volkswagen vw", "vw nutzfahrzeuge", "volkswagen nutzfahrzeuge"], klein: "Polo, Up|e-Up, Lupo, Fox", kompakt: "Golf|e-Golf, ID.3, Jetta, Beetle|New Beetle, Bora, Vento", mittel: "Passat, Arteon, CC|Passat CC, Scirocco, Corrado", ober: "ID.7", suv: "Tiguan|Tiguan Allspace, T-Roc, T-Cross, Taigo, Touareg, Tayron, ID.4, ID.5", cabrio: "Eos", minivan: "Golf Sportsvan|Sportsvan, Golf Plus", familienvan: "Sharan", van: "Touran, Caddy|Caddy Maxi, T5, T6|T6.1, T7, T4, Transporter, Multivan, California, Caravelle, Bus|Bulli|VW Bus|Bully, Crafter, ID. Buzz, LT, T3, Typ 2|T2|T1", pickup: "Amarok", begutachtung: "Phaeton" },
  { name: "Volvo", kompakt: "C30", mittel: "S40, V40|V40 Cross Country, S60, V60|V60 Cross Country, V50, 440, 460", ober: "S70, V70, S80, S90, V90|V90 Cross Country, 850, 940, 960, ES90", suv: "XC40|EX40, XC60|EX60, XC70, XC90|EX90, EX30, EC40|C40", cabrio: "C70" },
];

/** Diese Marken nennt das Panel als Luxus; hier stehen sie nur für die Vorschläge. */
const LUXUS_VORSCHLAEGE = ["Aston Martin", "Bentley", "Ferrari", "Lamborghini", "Maserati", "Maybach", "McLaren", "Rolls-Royce"];

/** Kleinschreibung ohne Akzente; Leerzeichen, Punkte und Striche sind gleich. „ID.3“, „ID 3“ und „id-3“ passen zusammen. */
export const normal = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s\-_.:/'’`]+/g, " ").trim();

const FRAGE: Partial<Record<Klasse, Aufbau[]>> = {
  minivan: ["kompakt", "mittelklasse", "van"],
  familienvan: ["mittelklasse", "van"],
  pickup: ["suv", "van"],
  crossover: ["kleinwagen", "suv"],
};
const AUFBAU: Partial<Record<Klasse, Aufbau>> = { klein: "kleinwagen", kompakt: "kompakt", mittel: "mittelklasse", ober: "limousine", suv: "suv", cabrio: "cabrio", van: "van" };
type Eintrag = { suche: string; schluessel: string; /** Schreibweise wie in der Liste oben. */ titel: string; name: string; klasse: Klasse };
/** Erst beim ersten Aufruf rechnen: Die Datei liegt im Startpaket jeder Seite, gebraucht wird die Liste nur im Konfigurator. */
function einmal<T>(rechne: () => T): () => T {
  let wert: { v: T } | undefined;
  return () => (wert ??= { v: rechne() }).v;
}
const verzeichnis = einmal(() => MARKENDATEN.map((m) => {
  const modelle: Eintrag[] = [];
  for (const klasse of ["klein", "kompakt", "mittel", "ober", "suv", "cabrio", "van", "begutachtung", "minivan", "familienvan", "pickup", "crossover"] as Klasse[])
    for (const reihe of (m[klasse] ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
      const namen = reihe.split("|");
      for (const n of namen) modelle.push({ suche: normal(n), schluessel: fahrzeugSchluessel(n), titel: n, name: namen[0], klasse });
    }
  // Der längste Name zuerst: „Transit Connect“ vor „Transit“.
  modelle.sort((x, y) => y.schluessel.length - x.schluessel.length);
  return { name: m.name, suche: [m.name, ...(m.alias ?? [])].map(fahrzeugSchluessel).sort((x, y) => y.length - x.length), modelle };
}));

/** Marken für die Vorschläge im Eingabefeld. */
export const marken = einmal(() => [...MARKENDATEN.map((m) => m.name), ...LUXUS_VORSCHLAEGE].sort((x, y) => x.localeCompare(y, "de")));

/**
 * Beginnt der Text mit diesem Namen? Ergebnis: der Rest dahinter, sonst null. Verglichen wird wortweise mit `fahrzeugSchluessel`,
 * derselben Schreibweise wie im Panel: „T-Roc“, „T Roc“ und „troc“ sind gleich, „A3“ passt aber nicht auf „A35“.
 */
function restNach(text: string, schluessel: string): string | null {
  const worte = text.split(" ");
  let kopf = "";
  for (let i = 0; i < worte.length && kopf.length < schluessel.length; i += 1) {
    kopf += fahrzeugSchluessel(worte[i]);
    if (kopf === schluessel) return worte.slice(i + 1).join(" ");
  }
  return null;
}
/** Marke nach Name oder Schreibweise („VW“ = Volkswagen). */
const markeVon = (marke: string) => {
  const ganz = fahrzeugSchluessel(marke);
  // Erst der ganze Name, dann der Anfang: „VW Golf“ im Feld Marke ist trotzdem ein Volkswagen.
  return verzeichnis().find((x) => x.suche.includes(ganz)) ?? verzeichnis().find((x) => x.suche.some((name) => restNach(normal(marke), name) !== null)) ?? null;
};
/** Modelle einer Marke für die Vorschläge, ohne Schreibvarianten. */
export const modelleVon = (marke: string) => [...new Set(markeVon(marke)?.modelle.map((m) => m.name) ?? [])].sort((x, y) => x.localeCompare(y, "de", { numeric: true }));

/** Marken, die in der leeren Auswahl oben stehen. Danach folgen alle anderen von A bis Z. */
const OBEN = ["Volkswagen", "Mercedes-Benz", "Audi", "BMW", "Opel", "Ford", "Skoda", "Seat"];
const passtZu = (text: string, name: string) => normal(name).startsWith(text) || normal(name).split(" ").some((wort) => wort.startsWith(text)) || (fahrzeugSchluessel(text) !== "" && fahrzeugSchluessel(name).startsWith(fahrzeugSchluessel(text)));
/** Marken zur Auswahl: leer = alle, sonst die Treffer. „vw“ und „mercedes“ finden auch die Kurznamen. */
export function markenAuswahl(eingabe: string): string[] {
  const text = normal(eingabe);
  if (!text) return [...OBEN, ...marken().filter((m) => !OBEN.includes(m))];
  const treffer = marken().filter((m) => passtZu(text, m) || (MARKENDATEN.find((x) => x.name === m)?.alias ?? []).some((a) => normal(a).startsWith(text)));
  // Der Anfang des Namens zählt zuerst: „s“ zeigt Saab und Seat vor „Aston Martin“.
  return treffer.sort((x, y) => Number(normal(y).startsWith(text)) - Number(normal(x).startsWith(text)));
}
/** Modelle einer Marke zur Auswahl. Beim Tippen auch Ausführungen wie „GTI“ oder „M3“. */
export function modelleAuswahl(marke: string, eingabe: string): string[] {
  const text = normal(eingabe);
  if (!text) return modelleVon(marke);
  const alle = markeVon(marke)?.modelle ?? [];
  // Reine Schreibvarianten wie „e-Golf“ und „eGolf“ nur einmal.
  const gesehen = new Set<string>();
  return alle
    .filter((m) => passtZu(text, m.titel))
    .sort((x, y) => Number(y.titel === y.name) - Number(x.titel === x.name) || x.titel.localeCompare(y.titel, "de", { numeric: true }))
    .filter((m) => !gesehen.has(m.schluessel) && gesehen.add(m.schluessel))
    .map((m) => m.titel);
}

/** BMW und Mercedes schreibt man oft nach dem Motor: „320d“, „C 220 d“. */
function motorName(marke: string, modell: string): string {
  if (marke === "BMW") {
    const m = /^([1-8])\d\d(?: ?[a-z]{1,3})?\b/.exec(modell);
    if (m) return `${m[1]}er${modell.slice(m[0].length)}`;
    const reihe = /^([1-8]) ?er\b/.exec(modell);
    if (reihe) return `${reihe[1]}er${modell.slice(reihe[0].length)}`;
  }
  if (marke === "Mercedes-Benz") {
    const m = /^(cla|cle|clk|cls|clc|cl|gla|glb|glc|glk|gle|gls|gl|ml|slk|slc|sl|[abcegrsv]) ?\d{2,3}(?: ?(?:de|d|e|cdi|cgi|k))?\b/.exec(modell);
    if (m) return `${m[1].length === 1 ? `${m[1]} klasse` : m[1]}${modell.slice(m[0].length)}`;
  }
  return modell;
}

const CABRIO = /\b(cabrio|cabriolet|convertible|roadster|spider|spyder|twintop|twin top|targa)\b/;
/** Steht im Modell, dass es ein Cabrio ist? Auch bei Autos, die wir nicht kennen: Das Verdeck braucht eigene Zusätze. */
export const nenntCabrio = (modell: string) => CABRIO.test(normal(modell));
const KOMBI = /\b(variant|kombi|combi|kombilimousine|avant|allroad|alltrack|touring|sports? ?tourer|sporttourer|sportswagon|sportswagen|sportwagon|sportbrake|t modell|estate|caravan|turnier|grandtour|shooting ?brake|station ?wagon|wagon|kombi|break|scout|sw|cw)\b/;
/** Kompakt- und Kleinwagen als Kombi zählen als Mittelklasse („auch Kombis“). „ST“ ist nur bei Seat und Cupra ein Kombi. */
const istKombi = (marke: string, rest: string) => KOMBI.test(rest) || (/^(Seat|Cupra)$/.test(marke) && /\bst\b|\bsportstourer\b/.test(rest));

export type Erkennung =
  /** Aufbau steht fest. */
  | { art: "erkannt"; aufbau: Aufbau; name: string }
  /** Oberklasse oder Luxus-Sportwagen: kein Festpreis. */
  | { art: "begutachtung"; name: string }
  /** Mehrere Größen möglich: Die Seite fragt genau einmal nach. */
  | { art: "mehrdeutig"; auswahl: Aufbau[]; name: string }
  | { art: "unbekannt"; vorschlag: { marke: string; modell: string } | null };

function abstand(a: string, b: string) {
  let zeile = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const neu = [i];
    for (let j = 1; j <= b.length; j += 1) neu[j] = Math.min(zeile[j] + 1, neu[j - 1] + 1, zeile[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    zeile = neu;
  }
  return zeile[b.length];
}
/** Nächster Name bei einem Tippfehler. Kurze Namen und Zahlen nie: „A3“ ist kein vertipptes „A4“. */
function aehnlich<T>(text: string, liste: T[], name: (x: T) => string): T | null {
  if (text.length < 4) return null;
  let bester: T | null = null;
  let wert = text.length >= 7 ? 3 : 2.5;
  for (const x of liste) {
    const n = name(x);
    if (n.length < 4 || /\d/.test(n)) continue;
    // Vertauschte Buchstaben („Glof“) zählen in diesem Maß als zwei Schritte.
    const d = abstand(text, n);
    if (d < wert) { wert = d; bester = x; }
  }
  return bester;
}

/** Vorschlag bei einem Tippfehler. Die Seite fragt nach, sie übernimmt nichts von allein. */
function vorschlagFuer(marke: string, modell: string): { marke: string; modell: string } | null {
  const bekannt = markeVon(marke) ?? aehnlich(normal(marke), verzeichnis().flatMap((v) => v.suche.map((suche) => ({ suche, v }))), (x) => x.suche)?.v ?? null;
  if (!bekannt) return null;
  const text = normal(modell);
  if (bekannt.modelle.some((m) => restNach(motorName(bekannt.name, text), m.schluessel) !== null)) return { marke: bekannt.name, modell: modell.trim() };
  const treffer = aehnlich(text.split(" ")[0], bekannt.modelle, (m) => m.suche);
  if (!treffer) return null;
  return { marke: bekannt.name, modell: [treffer.name, ...modell.trim().split(/\s+/).slice(1)].join(" ") };
}

/** Beginnt eine Wortfolge mit einer Marke? Der längste Name gewinnt („Alfa Romeo“ vor „Alfa“). */
export function leseMarke(worte: string[]): { name: string; worte: number } | null {
  for (let n = Math.min(3, worte.length); n > 0; n -= 1) {
    const schluessel = fahrzeugSchluessel(worte.slice(0, n).join(" "));
    if (!schluessel) continue;
    const bekannt = verzeichnis().find((v) => v.suche.includes(schluessel))?.name ?? LUXUS_VORSCHLAEGE.find((name) => fahrzeugSchluessel(name) === schluessel);
    if (bekannt) return { name: bekannt, worte: n };
  }
  return null;
}
/** Zusätze, die zum Modell gehören: Bauform, Ausführung und Generation. */
const MODELLZUSATZ = /^(gti|gtd|gte|gts|gt|r|rs|st|sw|cc|m|amg|variant|kombi|combi|avant|allroad|alltrack|touring|tourer|sports|sportback|sportsvan|cabrio|cabriolet|roadster|spider|spyder|targa|coupe|limousine|plus|sport|cross|maxi|life|tourneo|active|gran|grand|turnier|caravan|estate|t|klasse|e|hybrid|electric|[1-9]|i{1,3}|iv|v|vi{1,3})$/;
/** Modell am Anfang einer Wortfolge. Ohne Marke zählt nur ein Name, den es bei genau einer Marke gibt und der kein Zahlen- oder Kurzname ist. */
export function sucheModell(marke: string | null, worte: string[]): { marke: string; modell: string; worte: number } | null {
  const treffer = verzeichnis().filter((v) => marke === null || v.name === marke).flatMap((v) => {
    for (const m of v.modelle) {
      if (marke === null && (m.suche.length < 4 || /^[\d\s]+$/.test(m.suche))) continue;
      // Wortzahl aus dem Rest: So bleibt die Schreibweise des Kunden erhalten.
      for (let n = Math.min(4, worte.length); n > 0; n -= 1) {
        const kopf = normal(worte.slice(0, n).join(" "));
        if (restNach(marke === null ? kopf : motorName(v.name, kopf), m.schluessel) === "") return [{ marke: v.name, n }];
      }
    }
    return [];
  });
  if (treffer.length === 0 || new Set(treffer.map((x) => x.marke)).size > 1) return null;
  let { n } = treffer[0];
  while (n < worte.length && MODELLZUSATZ.test(normal(worte[n]))) n += 1;
  return { marke: treffer[0].marke, modell: worte.slice(0, n).join(" "), worte: n };
}

/** Größe aus Marke und Modell. `zuordnungen`: Einträge aus dem Panel, sie gehen der eingebauten Liste vor. */
export function erkenneFahrzeug(marke: string, modell: string, zuordnungen: readonly AngebotFahrzeug[] = []): Erkennung {
  const m = markeVon(marke);
  let text = normal(modell);
  if (!text || !normal(marke)) return { art: "unbekannt", vorschlag: null };
  // „VW Golf“ im Feld Modell: Die Marke zählt nicht mit, außer sie gehört zum Namen („Range Rover Sport“).
  const kennt = (t: string) => m?.modelle.find((x) => restNach(motorName(m.name, t), x.schluessel) !== null);
  const ohneMarke = m?.suche.map((name) => restNach(text, name)).find((rest) => rest);
  if (ohneMarke && (kennt(ohneMarke) || !kennt(text))) text = ohneMarke;
  const eigene = zuordnungen
    .filter((z) => (m ? m.suche.includes(fahrzeugSchluessel(z.marke)) : fahrzeugSchluessel(z.marke) === fahrzeugSchluessel(marke)) && restNach(text, fahrzeugSchluessel(z.modell)) !== null)
    .sort((x, y) => fahrzeugSchluessel(y.modell).length - fahrzeugSchluessel(x.modell).length)[0];
  if (eigene) return eigene.aufbau === "begutachtung" ? { art: "begutachtung", name: eigene.modell } : { art: "erkannt", aufbau: eigene.aufbau, name: eigene.modell };
  const treffer = m && kennt(text);
  if (!m || !treffer) return { art: "unbekannt", vorschlag: vorschlagFuer(marke, modell) };
  text = motorName(m.name, text);
  const rest = restNach(text, treffer.schluessel) ?? "";
  const { klasse, name } = treffer;
  if (klasse === "begutachtung") return { art: "begutachtung", name };
  if (m.name === "BMW" && name === "2er" && /\b(active|gran|grand) ?tourer\b/.test(rest)) return { art: "mehrdeutig", auswahl: FRAGE.minivan!, name };
  const cabrio = CABRIO.test(rest) || (/\bcc\b/.test(rest) && ["Peugeot", "Renault", "Ford"].includes(m.name)) || (m.name === "Fiat" && /^500 ?c\b/.test(text));
  if (cabrio && ["klein", "kompakt", "mittel", "ober", "suv"].includes(klasse)) return { art: "erkannt", aufbau: "cabrio", name };
  const frage = FRAGE[klasse];
  if (frage) return { art: "mehrdeutig", auswahl: frage, name };
  if (istKombi(m.name, rest)) {
    if (klasse === "kompakt") return { art: "erkannt", aufbau: "mittelklasse", name };
    // Kleiner Kombi: kurz wie ein Kompaktwagen, aber eben ein Kombi.
    if (klasse === "klein") return { art: "mehrdeutig", auswahl: ["kompakt", "mittelklasse"], name };
  }
  return { art: "erkannt", aufbau: AUFBAU[klasse]!, name };
}
