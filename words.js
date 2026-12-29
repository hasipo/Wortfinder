// Jede Zeile: Bild Wort;Oberbegriff;Beschreibungen
const PLACES={
'🏠 Zuhause':`🛋️ Sofa;Möbel;weich,zum Sitzen
🪑 Stuhl;Möbel;zum Sitzen,vier Beine
🛏️ Bett;Möbel;weich,zum Schlafen
📺 Fernseher;Gerät;zum Schauen,abends
📞 Telefon;Gerät;zum Anrufen
👓 Brille;Gegenstand;zum Sehen,aus Glas
🔑 Schlüssel;Gegenstand;klein,aus Metall,zum Aufschließen
📖 Buch;Gegenstand;zum Lesen,aus Papier
🚪 Tür;Haus;zum Öffnen
🪟 Fenster;Haus;aus Glas,zum Lüften`,
'🍳 Küche':`☕ Kaffee;Getränk;heiß,braun,morgens
💧 Wasser;Getränk;kalt,durchsichtig
🍞 Brot;Essen;gebacken,zum Frühstück
🍎 Apfel;Obst;rund,süß,rot
🥔 Kartoffel;Gemüse;aus der Erde,zum Kochen
🍴 Besteck;Gegenstand;aus Metall,zum Essen
🍽️ Teller;Geschirr;rund,zum Essen
🥛 Glas;Geschirr;zum Trinken,zerbrechlich
🍳 Pfanne;Kochgeschirr;heiß,zum Braten
🧊 Kühlschrank;Gerät;kalt,groß`,
'🛁 Bad':`🪥 Zahnbürste;Pflege;zum Putzen,klein
🧼 Seife;Pflege;glatt,zum Waschen
🚿 Dusche;Bad;nass,warm
🚽 Toilette;Bad;weiß
🪞 Spiegel;Gegenstand;aus Glas,zum Anschauen
🧻 Toilettenpapier;Gegenstand;weiß,auf der Rolle
💊 Tabletten;Gesundheit;klein,morgens und abends
🛁 Badewanne;Bad;nass,groß`,
'🌳 Draußen':`🌳 Baum;Natur;groß,grün
🌷 Blume;Natur;bunt,duftet
☀️ Sonne;Wetter;warm,hell
🌧️ Regen;Wetter;nass,grau
🐕 Hund;Tier;bellt,vier Beine
🐈 Katze;Tier;weich,miaut
🐦 Vogel;Tier;fliegt,singt
🏡 Garten;Ort;grün,am Haus
🪑 Bank;Möbel;zum Ausruhen`,
'🔧 Werkstatt':`🔨 Hammer;Werkzeug;aus Metall,zum Schlagen
🪛 Schraubendreher;Werkzeug;zum Drehen
🔧 Schraubenschlüssel;Werkzeug;aus Metall,für Muttern
🪚 Säge;Werkzeug;scharf,für Holz
🔩 Schraube;Kleinteil;klein,aus Metall
📏 Zollstock;Werkzeug;zum Messen
🪜 Leiter;Gegenstand;zum Klettern,hoch
🪣 Eimer;Gegenstand;rund,für Wasser`,
'🚗 Unterwegs':`🚗 Auto;Fahrzeug;vier Räder,schnell
🚌 Bus;Fahrzeug;groß,viele Leute
🚆 Zug;Fahrzeug;auf Schienen
🚲 Fahrrad;Fahrzeug;zwei Räder
🛒 Supermarkt;Ort;zum Einkaufen
🏥 Krankenhaus;Ort;Ärzte
👛 Geldbeutel;Gegenstand;klein,für Geld
✈️ Flugzeug;Fahrzeug;fliegt,Urlaub`,
'🧑‍🤝‍🧑 Personen':`🙋 ich;Person;
👩 Frau;Person;
👨 Mann;Person;
🧒 Kind;Person;klein,jung
👵 Oma;Familie;
👴 Opa;Familie;
👪 Familie;Familie;
🤝 Freunde;Person;
👩‍⚕️ Ärztin / Arzt;Beruf;hilft
🏘️ Nachbarn;Person;nebenan`,
'😊 Gefühle':`😊 froh;Gefühl;gut
😢 traurig;Gefühl;schlecht
😠 wütend;Gefühl;laut
😨 Angst;Gefühl;
😴 müde;Gefühl;schlafen
🤕 Schmerzen;Körper;tut weh
🥶 kalt;Körper;
🥵 heiß;Körper;
😌 zufrieden;Gefühl;ruhig
😮 überrascht;Gefühl;plötzlich`,
'🏃 Tun':`🚶 gehen;Tätigkeit;Beine
🍽️ essen;Tätigkeit;Mund
🥤 trinken;Tätigkeit;Mund
😴 schlafen;Tätigkeit;Bett
🗣️ sprechen;Tätigkeit;Mund
👀 sehen;Tätigkeit;Augen
🛒 kaufen;Tätigkeit;Geld
🛠️ reparieren;Tätigkeit;Werkzeug
🤲 helfen;Tätigkeit;
🎉 feiern;Tätigkeit;Fest`,
'🕒 Wann':`⬅️ gestern;Zeit;vorbei
⏺️ heute;Zeit;jetzt
➡️ morgen;Zeit;kommt noch
🌅 morgens;Tageszeit;früh
🌞 mittags;Tageszeit;
🌙 abends;Tageszeit;spät
⏳ früher;Zeit;lange her
🎄 Weihnachten;Fest;Winter
🎂 Geburtstag;Fest;Kuchen`};
