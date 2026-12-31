// Erzeugt von scripts/panel-stand.mjs. Nicht von Hand ändern.
// Letzter im Panel veröffentlichter Stand. Gilt nur, solange weder Panel noch Datenbank antworten.
export const PANEL_STAND: unknown = /* JSON */ {
 "liveRevision": 5,
 "publishedAt": "2026-12-28T12:00:00.000Z",
 "priceModel": {
  "version": "V10",
  "packages": {
   "classic": {
    "label": "Classic",
    "basePriceEur": 169,
    "lackSurcharge": false,
    "listedAsFrom": false,
    "durations": null
   },
   "signature": {
    "label": "Signature",
    "basePriceEur": 379,
    "lackSurcharge": true,
    "listedAsFrom": false,
    "durations": null,
    "surcharges": {
     "innen": {
      "mittel": 0,
      "stark": 60
     },
     "aussen": {
      "mittel": 0,
      "stark": 50
     },
     "lack": {
      "mittel": 0,
      "stark": 70
     }
    }
   },
   "ceramic": {
    "label": "Ceramic",
    "basePriceEur": 599,
    "lackSurcharge": true,
    "listedAsFrom": false,
    "durations": null,
    "surcharges": {
     "innen": {
      "mittel": 60,
      "stark": 140
     },
     "aussen": {
      "mittel": 0,
      "stark": 0
     },
     "lack": {
      "mittel": 0,
      "stark": 70
     }
    }
   },
   "high_end": {
    "label": "Ceramic High End",
    "basePriceEur": 1199,
    "lackSurcharge": true,
    "listedAsFrom": false,
    "durations": null,
    "surcharges": {
     "innen": {
      "mittel": 0,
      "stark": 0
     },
     "aussen": {
      "mittel": 0,
      "stark": 0
     },
     "lack": {
      "mittel": 0,
      "stark": 0
     }
    }
   }
  },
  "surcharges": {
   "innen": {
    "mittel": 60,
    "stark": 140
   },
   "aussen": {
    "mittel": 30,
    "stark": 80
   },
   "lack": {
    "mittel": 70,
    "stark": 150
   }
  },
  "vehicleClasses": {
   "kleinwagen": {
    "label": "Kleinwagen",
    "factorPercent": 100,
    "priceMode": "price"
   },
   "kompakt": {
    "label": "Kompakt",
    "factorPercent": 100,
    "priceMode": "price"
   },
   "mittelklasse": {
    "label": "SUV-Limousine",
    "factorPercent": 125,
    "priceMode": "price"
   },
   "van_transporter": {
    "label": "Van-Transporter",
    "factorPercent": 145,
    "priceMode": "price"
   },
   "luxus": {
    "label": "Luxus",
    "factorPercent": null,
    "priceMode": "inspection"
   },
   "oldtimer": {
    "label": "Oldtimer",
    "factorPercent": null,
    "priceMode": "inspection"
   }
  },
  "extras": {
   "tierhaare": {
    "label": "Tierhaare",
    "includedIn": [
     "high_end"
    ],
    "stages": {
     "leicht": 0,
     "mittel": 60,
     "stark": 100
    },
    "guideStages": [
     "stark"
    ]
   },
   "geruch": {
    "label": "Geruch",
    "includedIn": [
     "high_end"
    ],
    "stages": {
     "leicht": 0,
     "deutlich": 50,
     "stark": 100
    },
    "guideStages": [
     "stark"
    ]
   },
   "dachhimmel": {
    "label": "Dachhimmel",
    "includedIn": [
     "high_end"
    ],
    "stages": {
     "standard": 0,
     "leicht": 0,
     "flecken": 69,
     "stark": 99
    },
    "guideStages": [
     "stark"
    ],
    "fromStages": [
     "stark"
    ]
   },
   "lederpflege": {
    "label": "Lederpflege",
    "includedIn": [
     "high_end"
    ],
    "priceEur": 99,
    "from": true
   },
   "lederfarbe": {
    "label": "Leder-Farbauffrischung",
    "priceEur": 100,
    "from": true
   },
   "alcantara": {
    "label": "Alcantara",
    "includedIn": [
     "high_end"
    ],
    "priceEur": 100,
    "from": true
   },
   "kunststoffpflege": {
    "label": "Kunststoffpflege",
    "includedIn": [
     "signature",
     "ceramic",
     "high_end"
    ],
    "priceEur": 40
   },
   "felgen_ceramic": {
    "label": "Räder abnehmen, Felgen reinigen und versiegeln",
    "includedIn": [
     "high_end"
    ],
    "priceEur": 199,
    "from": true
   },
   "glas": {
    "label": "Glasversiegelung",
    "includedIn": [
     "high_end"
    ],
    "stages": {
     "front": 60,
     "alle": 130
    }
   },
   "motorraum": {
    "label": "Motorraumreinigung",
    "includedIn": [
     "ceramic",
     "high_end"
    ],
    "priceEur": 69,
    "from": true
   },
   "klavierlack": {
    "label": "Klavierlack innen polieren",
    "includedIn": [
     "high_end"
    ],
    "priceEur": null
   },
   "cabrio_reinigung": {
    "label": "Cabrioverdeck reinigen",
    "includedIn": [
     "high_end"
    ],
    "priceEur": 100,
    "from": true
   },
   "cabrio_impraegnierung": {
    "label": "Cabrioverdeck imprägnieren",
    "priceEur": 180,
    "from": true
   },
   "lederreparatur": {
    "label": "Lederreparatur",
    "priceEur": 149,
    "from": true
   },
   "textilreparatur": {
    "label": "Textilreparatur",
    "priceEur": 69,
    "from": true
   },
   "politur_dreistufig": {
    "label": "Dreistufige Politur",
    "onlyFor": [
     "ceramic"
    ],
    "priceEur": 349
   },
   "polymer": {
    "label": "Polymer-Upgrade",
    "onlyFor": [
     "classic",
     "signature"
    ],
    "kind": "schutzwechsel",
    "priceEur": 30
   }
  },
  "noPriceRules": [
   {
    "vehicleClass": "van_transporter",
    "package": "ceramic",
    "conditionStage": "stark"
   },
   {
    "vehicleClass": "van_transporter",
    "package": "high_end",
    "conditionStage": "stark"
   }
  ],
  "maxAmountGroups": [
   [
    "alcantara",
    "dachhimmel"
   ]
  ],
  "bundles": [
   {
    "label": "Tierhaare, Geruch und Dachhimmel zusammen",
    "extras": [
     "tierhaare",
     "geruch",
     "dachhimmel"
    ],
    "maxEur": 190
   }
  ],
  "roundTotalToNine": true
 },
 "angebot": {
  "begutachtung": {
   "luxusMarken": [
    "aston martin",
    "bentley",
    "bugatti",
    "ferrari",
    "koenigsegg",
    "lamborghini",
    "maserati",
    "maybach",
    "mclaren",
    "pagani",
    "rolls royce"
   ],
   "oldtimerJahre": 30,
   "abEur": 100000
  },
  "upgradeBisEur": 100,
  "pakete": [
   {
    "id": "classic",
    "titel": "Classic",
    "text": "Gründliche Reinigung innen und außen für den Alltag.",
    "enthalten": [
     "Handwäsche",
     "Innenraum saugen und reinigen",
     "Felgen, Reifen und Scheiben reinigen",
     "Sprühversiegelung",
     "Ohne Politur: Kratzer und Spuren im Lack bleiben"
    ],
    "standzeit": null,
    "garantie": null
   },
   {
    "id": "signature",
    "titel": "Signature",
    "text": "Tiefenreinigung innen und eine Politur für den Lack.",
    "enthalten": [
     "Alles aus Classic",
     "Flugrost, Teer und Harz vom Lack lösen",
     "Einstufige Politur",
     "Tiefenreinigung von Innenraum und Textilien",
     "Kunststoffpflege",
     "Wachs"
    ],
    "standzeit": null,
    "garantie": null
   },
   {
    "id": "ceramic",
    "titel": "Ceramic",
    "text": "Politur und Keramikversiegelung für den Lack.",
    "enthalten": [
     "Reinigung außen und innen",
     "Flugrost, Teer, Harz und alten Schutz vom Lack lösen",
     "Lackdicke messen",
     "Zweistufige Politur, soweit der Lack es zulässt",
     "Keramikversiegelung auf dem Lack"
    ],
    "standzeit": "Standzeit bis zu 1 Jahr",
    "garantie": null
   },
   {
    "id": "high_end",
    "titel": "Ceramic High End",
    "text": "Unser größtes Paket: starke Keramik, Räder, Glas und Innenraum in einem.",
    "enthalten": [
     "Alles aus Ceramic, dein Zustand kostet nichts extra",
     "Keramikversiegelung in der höchsten Stufe",
     "Räder abnehmen, reinigen und Felgen versiegeln",
     "Scheiben versiegeln",
     "Leder oder Sitze intensiv reinigen und pflegen",
     "Kunststoffe pflegen",
     "Klavierlack im Innenraum polieren",
     "Tierhaare, Gerüche und Dachhimmel",
     "Oberflächen im Motorraum reinigen, beim Cabrio auch das Verdeck",
     "Nicht dabei: Reparaturen und Imprägnierung des Verdecks"
    ],
    "standzeit": "Standzeit 3 bis 4 Jahre",
    "garantie": "3 Jahre Garantie auf die Schutzleistung der Keramik, mit jährlicher Kontrolle und Pflege bei White-Gloss. Lässt die Schutzleistung nach, bessern wir nach. Ausgenommen sind Schäden durch Unfall, Steinschlag und falsche Pflege."
   }
  ],
  "ziele": [
   {
    "id": "alltag",
    "titel": "Sauber für den Alltag",
    "text": "Ein gepflegtes Auto, in dem du dich wieder wohlfühlst. Innen und außen gründlich gereinigt."
   },
   {
    "id": "lackglanz",
    "titel": "Mehr Glanz",
    "text": "Tiefer Glanz, spürbar glatter Lack und ein Innenraum wie frisch übergeben. Politur und Wachsschutz für den besonderen Auftritt."
   },
   {
    "id": "schutz",
    "titel": "Lack mit Keramik schützen",
    "text": "Glanz, der bleibt. Lack poliert, versiegelt und vor Alltag, Wetter und Schmutz geschützt."
   },
   {
    "id": "wie_neu",
    "titel": "Rundum wie neu",
    "text": "Unser Rundum-Erlebnis: Keramik, Innenraum, Räder und Glas in Perfektion. Für alle, die keine Kompromisse wollen."
   },
   {
    "id": "verkauf",
    "titel": "Verkauf vorbereiten",
    "text": "Zeig dein Auto von seiner besten Seite. Gepflegt, glänzend und bereit, Käufer zu überzeugen."
   },
   {
    "id": "leasing",
    "titel": "Leasingrückgabe",
    "text": "Wir prüfen dein Auto vor der Rückgabe. Auch nach der Aufbereitung kann bei der Leasingrückgabe eine Nachzahlung anfallen."
   }
  ],
  "holBring": {
   "pakete": [
    "signature",
    "ceramic",
    "high_end"
   ],
   "text": "Ab Signature holen wir dein Auto ab und bringen es zurück, in unseren 18 Orten kostenlos. Weiter weg nennen wir den Preis nach Entfernung. Classic und Express bringst du zu uns."
  },
  "empfehlungen": [
   {
    "id": "leasing",
    "paket": "signature",
    "wenn": {
     "ziel": [
      "leasing"
     ]
    },
    "titel": "Empfehlung für deine Leasingrückgabe",
    "text": "Tiefenreinigung, Politur und Wachs, dazu die Prüfung vor der Rückgabe. Das kann eine Nachzahlung verringern. Auch nach der Aufbereitung kann bei der Leasingrückgabe eine Nachzahlung anfallen."
   },
   {
    "id": "wie-neu",
    "paket": "high_end",
    "wenn": {
     "ziel": [
      "wie_neu"
     ]
    },
    "titel": "Unsere Empfehlung",
    "text": "Weil du alles auf einmal willst. Hier kostet dein Zustand nichts extra."
   },
   {
    "id": "schutz",
    "paket": "ceramic",
    "wenn": {
     "ziel": [
      "schutz"
     ]
    },
    "titel": "Unsere Empfehlung",
    "text": "Weil wir deinen Lack erst polieren und dann mit Keramik versiegeln."
   },
   {
    "id": "lackglanz",
    "paket": "signature",
    "wenn": {
     "ziel": [
      "lackglanz"
     ]
    },
    "titel": "Unsere Empfehlung",
    "text": "Weil die Politur deinem Lack mehr Glanz gibt."
   },
   {
    "id": "verkauf-lack",
    "paket": "signature",
    "wenn": {
     "ziel": [
      "verkauf"
     ],
     "lack": [
      "mittel",
      "stark"
     ]
    },
    "titel": "Unsere Empfehlung",
    "text": "Weil dein Lack Spuren hat, die ein Käufer sofort sieht."
   },
   {
    "id": "verkauf-innen",
    "paket": "signature",
    "wenn": {
     "ziel": [
      "verkauf"
     ],
     "innen": [
      "mittel",
      "stark"
     ]
    },
    "titel": "Unsere Empfehlung",
    "text": "Weil dein Innenraum eine Tiefenreinigung braucht, bevor ein Käufer einsteigt."
   },
   {
    "id": "standard",
    "paket": "classic",
    "wenn": {},
    "titel": "Unsere Empfehlung",
    "text": "Weil eine gründliche Reinigung innen und außen für dein Ziel reicht."
   }
  ],
  "express": [
   {
    "id": "aussen",
    "label": "Schonende Express-Außenreinigung",
    "preise": {
     "kompakt": 39,
     "suv": 49,
     "transporter": 59
    },
    "text": "Schluss mit Waschanlagen-Kratzern: Genießen Sie schonende Handwäsche für perfekten Glanz ohne Spuren.\n1. Felgenreinigung: Bremsenstaub und Schmutz werden von den Felgen entfernt.\n2. Schaum-Vorwäsche: Ein aktiver Reinigungsschaum löst grobe Partikel schonend vom Lack.\n3. Hauptwäsche: Das Shampoo reinigt gründlich und enthält bereits eine schützende Lackversiegelung.\n4. Trocknung: Das Fahrzeug wird streifenfrei getrocknet."
   },
   {
    "id": "innen",
    "label": "Express Auto-Innenreinigung",
    "preise": {
     "kompakt": 49,
     "suv": 59,
     "transporter": 69
    },
    "text": "1. Durchsaugen: Einmal schnell durch den gesamten Innenraum saugen, um groben Schmutz und Krümel zu entfernen.\n2. Oberflächen & Verkleidungen: Armaturen, Mittelkonsole und Türverkleidungen mit einem milden Innenreiniger (alternativ mit Dampf) und einem Mikrofasertuch abwischen.\n3. Fenster:Scheiben von innen schnell mit Glasreiniger (alternativ mit Dampf) streifenfrei säubern."
   },
   {
    "id": "komplett",
    "label": "Schonende Expressreinigung innen und außen",
    "preise": {
     "kompakt": 79,
     "suv": 99,
     "transporter": 119
    },
    "text": "Außenwäsche\n1. Felgenreinigung: Bremsenstaub entfernen.\n2. Schaum-Vorwäsche: Groben Schmutz lösen.\n3. Hauptwäsche: Shampoo mit Lackversiegelung.\n4. Trocknung: Streifenfrei trocknen.\n\nExpress-Innenreinigung\n1. Saugen: Groben Schmutz entfernen.\n2. Oberflächen: Armaturen und Verkleidungen wischen.\n3. Fenster: Innenscheiben streifenfrei säubern."
   }
  ],
  "extras": [
   {
    "id": "tierhaare",
    "titel": "Tierhaare",
    "text": "Haare aus Polstern, Teppichen und Kofferraum holen."
   },
   {
    "id": "geruch",
    "titel": "Geruch",
    "text": "Ozonbehandlung gegen Gerüche im Innenraum."
   },
   {
    "id": "dachhimmel",
    "titel": "Dachhimmel",
    "text": "Flecken und Grauschleier entfernen, soweit das Material es zulässt."
   },
   {
    "id": "lederpflege",
    "titel": "Lederpflege",
    "text": "Leder tief reinigen und imprägnieren."
   },
   {
    "id": "lederfarbe",
    "titel": "Leder-Farbauffrischung",
    "text": "Frischt die vorhandene Farbe auf. Kein neuer Farbton."
   },
   {
    "id": "alcantara",
    "titel": "Alcantara",
    "text": "Schonende Reinigung der Alcantara-Flächen."
   },
   {
    "id": "kunststoffpflege",
    "titel": "Kunststoffpflege",
    "text": "Kunststoffe im Innenraum pflegen."
   },
   {
    "id": "felgen_ceramic",
    "titel": "Räder abnehmen, Felgen reinigen und versiegeln",
    "text": "Felgen innen und außen tief reinigen, danach versiegeln."
   },
   {
    "id": "glas",
    "titel": "Glasversiegelung",
    "text": "Regen perlt besser ab."
   },
   {
    "id": "motorraum",
    "titel": "Motorraumreinigung",
    "text": "Schonende Reinigung mit anschließender Kunststoffpflege."
   },
   {
    "id": "klavierlack",
    "titel": "Klavierlack innen polieren",
    "text": "Feine Kratzer auf glänzenden Zierteilen. Den Preis nennen wir, wenn wir die Teile gesehen haben."
   },
   {
    "id": "cabrio_reinigung",
    "titel": "Cabrioverdeck reinigen",
    "text": "Stoffverdeck schonend reinigen."
   },
   {
    "id": "cabrio_impraegnierung",
    "titel": "Cabrioverdeck imprägnieren",
    "text": "Damit Regen vom Stoff abperlt. Vorher muss das Verdeck sauber sein."
   },
   {
    "id": "lederreparatur",
    "titel": "Lederreparatur",
    "text": "Risse, Brandlöcher und kleine Löcher. Ob es geht, sehen wir am Auto."
   },
   {
    "id": "textilreparatur",
    "titel": "Textilreparatur",
    "text": "Sitz, Teppich oder Dachhimmel – ob Brandloch, Abnutzung, Riss oder offene Naht, sofern das Gewebe geeignet ist, reparieren wir das fachgerecht."
   }
  ],
  "partner": [
   {
    "id": "dellen",
    "label": "Dellenentfernung",
    "text": "Unser Partnerbetrieb prüft, ob sich die Delle ohne Lackieren drücken lässt.",
    "preisEur": null
   },
   {
    "id": "hagel",
    "label": "Hagelschaden",
    "text": "Unser Partnerbetrieb prüft, ob sich die Hageldellen ohne Lackieren herausdrücken lassen.",
    "preisEur": null
   },
   {
    "id": "folierung",
    "label": "Autofolierung",
    "text": "Ein Partner-Folierer übernimmt die Arbeit. Farbe, Folie und Umfang stimmen wir vorher ab.",
    "preisEur": null
   },
   {
    "id": "lackierung",
    "label": "Lackierarbeiten",
    "text": "Ein Meisterbetrieb lackiert, wenn eine Politur nicht reicht.",
    "preisEur": null
   },
   {
    "id": "smart-repair",
    "label": "Smart Repair",
    "text": "Kleine Schäden punktuell ausbessern. Ob es geht, prüfen wir am Auto.",
    "preisEur": null
   },
   {
    "id": "scheinwerfer",
    "label": "Scheinwerfer prüfen und austauschen",
    "text": "Ein Meisterbetrieb prüft matte Scheinwerfer und tauscht sie bei Bedarf aus.",
    "preisEur": null
   }
  ]
 },
 "karten": [
  {
   "key": "express:aussen",
   "text": "Schluss mit Waschanlagen-Kratzern: Genießen Sie schonende Handwäsche für perfekten Glanz ohne Spuren.\n1. Felgenreinigung: Bremsenstaub und Schmutz werden von den Felgen entfernt.\n2. Schaum-Vorwäsche: Ein aktiver Reinigungsschaum löst grobe Partikel schonend vom Lack.\n3. Hauptwäsche: Das Shampoo reinigt gründlich und enthält bereits eine schützende Lackversiegelung.\n4. Trocknung: Das Fahrzeug wird streifenfrei getrocknet.",
   "foto": null
  },
  {
   "key": "express:innen",
   "text": "1. Durchsaugen: Einmal schnell durch den gesamten Innenraum saugen, um groben Schmutz und Krümel zu entfernen.\n2. Oberflächen & Verkleidungen: Armaturen, Mittelkonsole und Türverkleidungen mit einem milden Innenreiniger (alternativ mit Dampf) und einem Mikrofasertuch abwischen.\n3. Fenster:Scheiben von innen schnell mit Glasreiniger (alternativ mit Dampf) streifenfrei säubern.",
   "foto": null
  },
  {
   "key": "express:komplett",
   "text": "Außenwäsche\n1. Felgenreinigung: Bremsenstaub entfernen.\n2. Schaum-Vorwäsche: Groben Schmutz lösen.\n3. Hauptwäsche: Shampoo mit Lackversiegelung.\n4. Trocknung: Streifenfrei trocknen.\n\nExpress-Innenreinigung\n1. Saugen: Groben Schmutz entfernen.\n2. Oberflächen: Armaturen und Verkleidungen wischen.\n3. Fenster: Innenscheiben streifenfrei säubern.",
   "foto": null
  },
  {
   "key": "extra:alcantara",
   "text": "Schonende Reinigung der Alcantara-Flächen.",
   "foto": null
  },
  {
   "key": "extra:cabrio_impraegnierung",
   "text": "Damit Regen vom Stoff abperlt. Vorher muss das Verdeck sauber sein.",
   "foto": null
  },
  {
   "key": "extra:cabrio_reinigung",
   "text": "Stoffverdeck schonend reinigen.",
   "foto": null
  },
  {
   "key": "extra:dachhimmel",
   "text": "Flecken und Grauschleier entfernen, soweit das Material es zulässt.",
   "foto": null
  },
  {
   "key": "extra:felgen_ceramic",
   "text": "Felgen innen und außen tief reinigen, danach versiegeln.",
   "foto": null
  },
  {
   "key": "extra:geruch",
   "text": "Ozonbehandlung gegen Gerüche im Innenraum.",
   "foto": null
  },
  {
   "key": "extra:glas",
   "text": "Regen perlt besser ab.",
   "foto": null
  },
  {
   "key": "extra:klavierlack",
   "text": "Feine Kratzer auf glänzenden Zierteilen. Den Preis nennen wir, wenn wir die Teile gesehen haben.",
   "foto": null
  },
  {
   "key": "extra:kunststoffpflege",
   "text": "Kunststoffe im Innenraum pflegen.",
   "foto": null
  },
  {
   "key": "extra:lederfarbe",
   "text": "Frischt die vorhandene Farbe auf. Kein neuer Farbton.",
   "foto": null
  },
  {
   "key": "extra:lederpflege",
   "text": "Leder tief reinigen und imprägnieren.",
   "foto": null
  },
  {
   "key": "extra:lederreparatur",
   "text": "Risse, Brandlöcher und kleine Löcher. Ob es geht, sehen wir am Auto.",
   "foto": null
  },
  {
   "key": "extra:motorraum",
   "text": "Schonende Reinigung mit anschließender Kunststoffpflege.",
   "foto": null
  },
  {
   "key": "extra:textilreparatur",
   "text": "Sitz, Teppich oder Dachhimmel – ob Brandloch, Abnutzung, Riss oder offene Naht, sofern das Gewebe geeignet ist, reparieren wir das fachgerecht.",
   "foto": null
  },
  {
   "key": "extra:tierhaare",
   "text": "Haare aus Polstern, Teppichen und Kofferraum holen.",
   "foto": null
  },
  {
   "key": "paket:ceramic",
   "text": "Politur und Keramikversiegelung für den Lack.",
   "foto": null
  },
  {
   "key": "paket:classic",
   "text": "Gründliche Reinigung innen und außen für den Alltag.",
   "foto": null
  },
  {
   "key": "paket:high_end",
   "text": "Unser größtes Paket: starke Keramik, Räder, Glas und Innenraum in einem.",
   "foto": null
  },
  {
   "key": "paket:signature",
   "text": "Tiefenreinigung innen und eine Politur für den Lack.",
   "foto": null
  },
  {
   "key": "partner:dellen",
   "text": "Unser Partnerbetrieb prüft, ob sich die Delle ohne Lackieren drücken lässt.",
   "foto": null
  },
  {
   "key": "partner:folierung",
   "text": "Ein Partner-Folierer übernimmt die Arbeit. Farbe, Folie und Umfang stimmen wir vorher ab.",
   "foto": null
  },
  {
   "key": "partner:hagel",
   "text": "Unser Partnerbetrieb prüft, ob sich die Hageldellen ohne Lackieren herausdrücken lassen.",
   "foto": null
  },
  {
   "key": "partner:lackierung",
   "text": "Ein Meisterbetrieb lackiert, wenn eine Politur nicht reicht.",
   "foto": null
  },
  {
   "key": "partner:scheinwerfer",
   "text": "Ein Meisterbetrieb prüft matte Scheinwerfer und tauscht sie bei Bedarf aus.",
   "foto": null
  },
  {
   "key": "partner:smart-repair",
   "text": "Kleine Schäden punktuell ausbessern. Ob es geht, prüfen wir am Auto.",
   "foto": null
  }
 ],
 "texte": [
  {
   "key": "abschnitt:aufpreis:text",
   "text": "Jedes Paket enthält schon einen Teil der Arbeit. Was dein Auto darüber hinaus braucht, kommt dazu. Deshalb ist der Aufpreis je Paket verschieden. Bei Ceramic High End ist dein Zustand im Preis enthalten."
  },
  {
   "key": "abschnitt:aufpreis:titel",
   "text": "Warum kostet dein Zustand je Paket anders?"
  },
  {
   "key": "abschnitt:express:stark",
   "text": "Express gibt es nur für Autos in normalem Zustand. Für dein Auto passen Classic oder Signature besser."
  },
  {
   "key": "abschnitt:express:text",
   "text": "Nur für Autos in normalem Zustand. Du bringst dein Auto selbst und fragst kurz per WhatsApp nach einer Uhrzeit. Einen festen Termin gibt es dafür nicht."
  },
  {
   "key": "abschnitt:express:tipp",
   "text": "Nicht dabei: Shampoonieren, Flecken, Tierhaare, Geruch, Politur und Versiegelung. Dafür sind Classic und Signature da."
  },
  {
   "key": "abschnitt:express:titel",
   "text": "Express, wenn spontan eine Lücke frei ist"
  },
  {
   "key": "abschnitt:express:whatsapp",
   "text": "Hallo White-Gloss, habt ihr spontan eine Lücke frei?"
  },
  {
   "key": "abschnitt:paketwahl:preis",
   "text": "Der Preis auf jeder Karte ist dein Preis für genau dieses Auto."
  },
  {
   "key": "abschnitt:paketwahl:text",
   "text": "Du hast deinen Zustand angegeben. Wir haben eingerechnet, was dein Auto braucht."
  },
  {
   "key": "abschnitt:paketwahl:titel",
   "text": "Deine Pakete werden anhand deines Zustandes berechnet"
  },
  {
   "key": "abschnitt:preisrechner:text",
   "text": "Dein Auto. An Marke und Modell erkennen wir die Größe. Daraus ergibt sich der Grundpreis.\nDer Zustand. Beantworte die Fragen ehrlich, dann passt auch der Preis.\nDein Paket. Wir empfehlen dir eins und fügen hinzu, was dein Auto braucht. Weitere Sonderleistungen kannst du selbst wählen.\nOldtimer, Luxusautos und Luxus-Sportwagen sehen wir uns immer persönlich an. Dafür gibt es hier keinen Festpreis.\nDer Preis gilt, wenn deine Angaben stimmen. Weicht etwas ab, besprechen wir es vorher. Ohne deine Freigabe machen wir nichts."
  },
  {
   "key": "abschnitt:preisrechner:tipp",
   "text": "Was nicht geht: Tiefe Kratzer, Steinschläge und Lackschäden lassen sich nicht wegpolieren. Wir messen die Lackdicke. Ist der Lack zu dünn, polieren wir nur schonend. Bei einem sehr schlechten Zustand holen wir das Beste heraus, aber es wird kein Neuwagen. Welche Spuren bleiben, besprechen wir vorher."
  },
  {
   "key": "frage:aussen",
   "text": "Schau auf die Türen und den Bereich hinter den Rädern."
  },
  {
   "key": "frage:felgen",
   "text": "Wie fest sitzt der Bremsstaub?"
  },
  {
   "key": "frage:innen",
   "text": "Liegen nur ein paar Krümel auf der Matte oder sitzt der Schmutz schon im Teppich?"
  },
  {
   "key": "frage:lack",
   "text": "Achte in der Sonne auf Glanz, Kratzer und Schleier (Hologramme)."
  },
  {
   "key": "frage:leasing",
   "text": "Gibst du das Auto bald an den Leasinggeber zurück?"
  },
  {
   "key": "frage:luxus",
   "text": "Zum Beispiel S-Klasse. Diese Autos sehen wir uns immer persönlich an."
  },
  {
   "key": "frage:material",
   "text": "Woraus sind deine Sitze? Danach richtet sich die Pflege."
  },
  {
   "key": "frage:sitze",
   "text": "Wie sehen deine Sitze aus?"
  },
  {
   "key": "option:aussen:katastrophal",
   "text": "Wir sehen uns dein Auto persönlich an und besprechen vorher, welche Spuren bleiben."
  },
  {
   "key": "option:aussen:leicht",
   "text": "Normaler Straßenschmutz."
  },
  {
   "key": "option:aussen:mittel",
   "text": "Insekten, Baumharz oder festsitzender Schmutz, der nach der Wäsche bleibt."
  },
  {
   "key": "option:aussen:stark",
   "text": "Viele schwarze Teerpunkte oder Flugrost, das sind kleine orange Punkte im Lack. Richtwert: Den Endpreis nennen wir nach der Prüfung."
  },
  {
   "key": "option:dachhimmel:flecken",
   "text": "Einzelne Flecken am Dachhimmel."
  },
  {
   "key": "option:dachhimmel:keine",
   "text": "Normales Abwischen ist in der Innenreinigung dabei."
  },
  {
   "key": "option:dachhimmel:leicht",
   "text": "Leichter Grauschleier, noch keine Flecken."
  },
  {
   "key": "option:dachhimmel:stark",
   "text": "Die ganze Fläche ist verschmutzt. Richtwert: Den Endpreis nennen wir nach der Prüfung."
  },
  {
   "key": "option:fahrzeug:cabrio",
   "text": "Stoff- oder Klappdach"
  },
  {
   "key": "option:fahrzeug:kleinwagen",
   "text": "z. B. Fiat 500"
  },
  {
   "key": "option:fahrzeug:kompakt",
   "text": "Kleinwagen und Kompaktwagen, z. B. VW Golf"
  },
  {
   "key": "option:fahrzeug:limousine",
   "text": "z. B. BMW 5er"
  },
  {
   "key": "option:fahrzeug:mittelklasse",
   "text": "Mittelklasse, Kombi, Cabrio, SUV, z. B. VW Tiguan"
  },
  {
   "key": "option:fahrzeug:oldtimer",
   "text": "Preis nach Prüfung"
  },
  {
   "key": "option:fahrzeug:suv",
   "text": "Mittelklasse, Kombi, Cabrio, SUV, z. B. VW Tiguan"
  },
  {
   "key": "option:fahrzeug:van",
   "text": "z. B. VW Touran, Caddy, VW Bus"
  },
  {
   "key": "option:felgen:leicht",
   "text": "Leichter Staub auf den Felgen."
  },
  {
   "key": "option:felgen:mittel",
   "text": "Sichtbarer Bremsstaub an den Speichen."
  },
  {
   "key": "option:felgen:stark",
   "text": "Eingebrannter Bremsstaub und feste Ablagerungen. Richtwert: Den Endpreis nennen wir nach der Prüfung."
  },
  {
   "key": "option:geruch:deutlich",
   "text": "Der Geruch kommt nach dem Lüften zurück."
  },
  {
   "key": "option:geruch:keine",
   "text": "Im Auto riecht es neutral."
  },
  {
   "key": "option:geruch:leicht",
   "text": "Du riechst es kurz beim Einsteigen, nach dem Lüften ist es weg."
  },
  {
   "key": "option:geruch:stark",
   "text": "Starker Geruch, zum Beispiel nach Rauch. Richtwert: Den Endpreis nennen wir nach der Prüfung."
  },
  {
   "key": "option:innen:katastrophal",
   "text": "Wir sehen uns dein Auto persönlich an und besprechen vorher, welche Spuren bleiben."
  },
  {
   "key": "option:innen:leicht",
   "text": "Alltagsspuren, etwas Staub und Krümel."
  },
  {
   "key": "option:innen:mittel",
   "text": "Sichtbare Flecken, Sand in Teppichen, deutliche Gebrauchsspuren."
  },
  {
   "key": "option:innen:stark",
   "text": "Starke Verschmutzung, viele Flecken, lange nicht gereinigt. Richtwert: Den Endpreis nennen wir nach der Prüfung."
  },
  {
   "key": "option:lack:katastrophal",
   "text": "Wir sehen uns dein Auto persönlich an und besprechen vorher, welche Spuren bleiben."
  },
  {
   "key": "option:lack:leicht",
   "text": "Der Lack glänzt, kaum Kratzer."
  },
  {
   "key": "option:lack:mittel",
   "text": "Matter Lack, feine Kratzer oder Hologramme, also Schleier im Gegenlicht."
  },
  {
   "key": "option:lack:stark",
   "text": "Deutliche Kratzer, verwitterter Lack. Richtwert: Wie viel Korrektur möglich ist, sehen wir vor Ort."
  },
  {
   "key": "option:lack:unsicher",
   "text": "Wir sehen uns den Lack mit dir an und klären den Aufwand vorab."
  },
  {
   "key": "option:leasing:ja",
   "text": "Wir prüfen es vor der Rückgabe und schlagen dir die passenden Arbeiten vor."
  },
  {
   "key": "option:leasing:nein",
   "text": "Das Auto bleibt bei dir oder du verkaufst es."
  },
  {
   "key": "option:material:alcantara",
   "text": "Alcantara reinigen wir faserschonend."
  },
  {
   "key": "option:material:gemischt",
   "text": "Zum Beispiel Stoff in der Mitte und Leder an den Seiten."
  },
  {
   "key": "option:material:leder",
   "text": "Leder reinigen wir mit dem Innenraum. Pflege kannst du dazu wählen."
  },
  {
   "key": "option:material:stoff",
   "text": "Stoff reinigen wir mit dem Innenraum."
  },
  {
   "key": "option:material:weiss_nicht",
   "text": "Kein Problem. Wir sehen am Auto nach, was es ist."
  },
  {
   "key": "option:sitze:leicht",
   "text": "Gebrauchsspuren, aber keine Flecken auf den Sitzen."
  },
  {
   "key": "option:sitze:mittel",
   "text": "Einzelne Flecken, zum Beispiel Kaffee auf dem Beifahrersitz."
  },
  {
   "key": "option:sitze:stark",
   "text": "Mehrere tief eingezogene Flecken. Richtwert: Den Endpreis nennen wir nach der Prüfung."
  },
  {
   "key": "option:tierhaare:keine",
   "text": "Du siehst keine Tierhaare im Auto."
  },
  {
   "key": "option:tierhaare:leicht",
   "text": "Einzelne Haare auf Sitzen oder im Kofferraum."
  },
  {
   "key": "option:tierhaare:mittel",
   "text": "Haare sitzen in Polstern und Teppichen."
  },
  {
   "key": "option:tierhaare:stark",
   "text": "Viele fest sitzende Haare im ganzen Auto. Richtwert: Den Endpreis nennen wir nach der Prüfung."
  },
  {
   "key": "option:versiegelung:keine",
   "text": "Der Lack ist ungeschützt."
  },
  {
   "key": "option:versiegelung:keramik",
   "text": "Eine Politur trägt die Versiegelung ab. Danach braucht der Lack neuen Schutz."
  },
  {
   "key": "option:versiegelung:unbekannt",
   "text": "Kein Problem, das sehen wir bei der Prüfung."
  },
  {
   "key": "option:versiegelung:wachs",
   "text": "Wachs oder Sprühversiegelung ist auf dem Lack."
  }
 ],
 "faq": []
};
