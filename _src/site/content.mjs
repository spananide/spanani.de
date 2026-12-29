// All words of the site, German and English side by side. build.mjs turns this into pages.
// Rules: German says "du". No em dashes. No invented numbers, prices, reply times or testimonials.

export const LINKS = {
  discord: "https://discord.com/users/723110232263491635",
  server: "https://discord.gg/NfVExtZZJs",
  mail: "spanani@tutamail.com",
  github: "https://github.com/spananide"
};

// Filled in when the contact worker is live. While siteKey is empty the page only offers copy, Discord and mail.
export const CONTACT = { endpoint: "https://contact-api.spanani.workers.dev/", siteKey: "0x4AAAAAAHCJ-l-ecq05GTfp" };

// Newest first. home: shown on the start page. demo: runs live inside the band (see demos.js).
export const PROJECTS = [
  {
    id: "meta", home: true, demo: "meta", url: "https://geo.spanani.de/",
    name: { de: "Metawissen", en: "Metawissen" },
    kind: { de: "Geo-Quiz", en: "Geo quiz" },
    line: {
      de: "Erkenne Länder an Schildern, Masten und Straßenstrichen. Mit echten Straßenfotos, Training und Tageslektion.",
      en: "Recognise countries by their signs, poles and road lines. With real street photos, training and a daily lesson. In German."
    }
  },
  {
    id: "store", home: true, url: "https://github.com/spananide/spanani-store", img: ["store", 1440, 750],
    name: { de: "spanani Store", en: "spanani Store" },
    kind: { de: "iPhone-App", en: "iPhone app" },
    line: {
      de: "Mein eigener App-Store fürs iPhone: App aussuchen, mit kostenloser Apple-ID installieren, einmal pro Woche erneuern. Baut auf SideStore und LiveContainer auf, der Code ist offen.",
      en: "My own app store for iPhone: pick an app, install it with a free Apple ID, renew once a week. Built on SideStore and LiveContainer, open source."
    }
  },
  {
    id: "gungame", home: true, wip: true, img: ["gungame", 960, 720],
    name: { de: "Gun Game", en: "Gun Game" },
    kind: { de: "Fortnite-Map", en: "Fortnite map" },
    line: {
      de: "Jeder gegen jeden in einer lila Arena: Jeder Abschuss gibt dir die nächste von zwölf Waffen, und der mit der Spitzhacke gewinnt. Noch in Arbeit.",
      en: "Everyone against everyone in a violet arena: each elimination hands you the next of twelve weapons, and the one with the pickaxe wins. Still in progress."
    }
  },
  {
    id: "bot", home: true, demo: "bot", url: "https://discord.gg/NfVExtZZJs",
    name: { de: "spanani bot", en: "spanani bot" },
    kind: { de: "Discord-Bot", en: "Discord bot" },
    line: {
      de: "Hält meinen Discord-Server am Laufen: Anfragen, Fortschrittskarten, Erinnerungen und Gratis-Tools.",
      en: "Keeps my Discord server running: requests, progress cards, reminders and free tools."
    }
  },
  {
    id: "poker", url: "", img: ["poker", 1280, 800],
    name: { de: "Poker-Turnier", en: "Poker night" },
    kind: { de: "Web-App", en: "Web app" },
    line: {
      de: "Turnieranzeige für den Fernseher: Blinds, Uhr und Sitzplätze, gesteuert vom Handy der Turnierleitung.",
      en: "A tournament screen for the TV: blinds, clock and seats, all run from the director's phone."
    }
  },
  {
    id: "flags", home: true, demo: "flags", url: "https://spanani.de/flags/",
    name: { de: "Flaggenquiz", en: "Flag quiz" },
    kind: { de: "Spiel", en: "Game" },
    line: {
      de: "Lern alle Flaggen der Welt, von Starter bis Unmöglich.",
      en: "Learn every flag in the world, from Starter to Impossible."
    }
  },
  {
    id: "wrapped", page: "wrapped", img: ["wrapped", 1280, 800],
    name: { de: "TikTok Wrapped", en: "TikTok Wrapped" },
    kind: { de: "Tool", en: "Tool" },
    line: {
      de: "Dein TikTok-Jahr als Story: Datenexport auswählen, Karten durchtippen, Bild teilen. Die Datei bleibt auf deinem Gerät.",
      en: "Your TikTok year as a story: pick your data export, tap through the cards, share the picture. The file stays on your device. In German."
    }
  },
  {
    id: "fmhy", url: "https://github.com/spananide/fmhy-ios",
    name: { de: "FMHY fürs iPhone", en: "FMHY for iPhone" },
    kind: { de: "iPhone-App", en: "iPhone app" },
    line: {
      de: "Das FMHY-Wiki als App: durchsuchbar, offline und mit Link-Prüfung. Portiert von einer Android-App, der Code ist offen.",
      en: "The FMHY wiki as an app: searchable, offline and with a link checker. Ported from an Android app, open source."
    }
  },
  {
    id: "games", url: "https://spananide.github.io/georaetsel/", img: ["games", 1280, 800],
    name: { de: "Tagesspiele", en: "Daily games" },
    kind: { de: "Spiel", en: "Game" },
    line: {
      de: "Rätsel, die jeden Tag neu sind: Geografie, Wörter und Logik, mit Rangliste.",
      en: "Puzzles that change every day: geography, words and logic, with a leaderboard. In German."
    }
  },
  {
    id: "clock", home: true, demo: "clock", page: "clock",
    name: { de: "Atomuhr", en: "Atomic clock" },
    kind: { de: "Website", en: "Website" },
    line: {
      de: "Geht genauer als dein Handy: gleicht sich mit Zeitservern ab und rechnet die Abweichung deines Geräts heraus.",
      en: "More accurate than your phone: it checks with time servers and corrects for your device's drift."
    }
  },
  {
    id: "school", page: "pausenklau", img: ["pausenklau", 960, 720],
    name: { de: "Pausenklau", en: "Pausenklau" },
    kind: { de: "Web-App", en: "Web app" },
    line: {
      de: "Foto vom Stundenplan rein, und ein Zähler läuft mit, sobald der Unterricht überzieht.",
      en: "Upload a photo of your timetable and a counter starts as soon as class runs over. In German."
    }
  },
  {
    id: "rust", page: "rust", img: ["rust", 960, 720],
    name: { de: "Rust-Raidrechner", en: "Rust raid calculator" },
    kind: { de: "Tool", en: "Tool" },
    line: {
      de: "Rechnet dir den billigsten Weg in jede Rust-Base aus.",
      en: "Works out the cheapest way into any Rust base."
    }
  },
  {
    id: "tennis", page: "tennis",
    name: { de: "Tennis-Zähler", en: "Tennis tracker" },
    kind: { de: "Tool", en: "Tool" },
    line: {
      de: "Punkt für Punkt am Platz mitzählen, auch ohne Internet: Sätze, Asse, Doppelfehler und Spielverlauf.",
      en: "Keep score courtside, point by point, even without internet: sets, aces, double faults and momentum."
    }
  },
  {
    id: "villager",
    name: { de: "VillagerReroll", en: "VillagerReroll" },
    kind: { de: "Minecraft-Plugin", en: "Minecraft plugin" },
    line: {
      de: "Würfelt die Angebote von Dorfbewohnern direkt vor Ort neu aus. Geschrieben für meinen eigenen Server.",
      en: "Rerolls a villager's trades right where they stand. Written for my own server."
    }
  },
  {
    id: "ww2", url: "https://modrinth.com/resourcepack/ww2-frontline",
    name: { de: "WW2 Frontline", en: "WW2 Frontline" },
    kind: { de: "Minecraft-Paket", en: "Minecraft pack" },
    line: {
      de: "Ressourcenpaket für die Zeit von 1939 bis 1945: Waffen, Uniformen, Rationen und Oberfläche in 32x.",
      en: "A resource pack set between 1939 and 1945: weapons, uniforms, rations and interface in 32x."
    }
  }
];

// key: value sent to the contact worker; ask: the words used in the request sentence.
// proof: ids of projects that show it, or "server" for the Discord server. scene: moving picture beside the text (scenes.js).
export const SERVICES = [
  {
    id: "websites", scene: "page", proof: ["meta", "flags"], ask: { de: "eine Website", en: "a website" },
    name: { de: "Websites", en: "Websites" }, cta: { de: "Website anfragen", en: "Ask for a website" },
    short: { de: "Für Communitys, Gameserver und kleine Firmen.", en: "For communities, game servers and small businesses." },
    long: {
      de: "Ich baue deine Seite von Grund auf für deine Inhalte und bringe sie auf deine Domain. Sie lädt schnell und funktioniert auf dem Handy so gut wie am PC. Die Seite, auf der du gerade bist, ist auch von mir.",
      en: "I build your site from scratch around your content and put it on your domain. It loads fast and works as well on a phone as on a PC. The site you're on right now is mine too."
    }
  },
  {
    id: "discord-bots", scene: "chat", proof: ["bot"], ask: { de: "einen Discord-Bot", en: "a Discord bot" },
    name: { de: "Discord-Bots", en: "Discord bots" }, cta: { de: "Bot anfragen", en: "Ask for a bot" },
    short: { de: "Tickets, Level, Giveaways oder etwas, das es noch nicht gibt.", en: "Tickets, levels, giveaways or something that doesn't exist yet." },
    long: {
      de: "Fertige Bots können vieles, aber oft fehlt genau das eine. Dann schreibe ich dir einen eigenen. Ich hoste ihn, oder du bekommst ihn übergeben.",
      en: "Ready-made bots can do a lot, but often the one thing you need is missing. Then I write you your own. I host it, or I hand it over to you."
    }
  },
  {
    id: "minecraft-mods", scene: "mine", proof: ["villager", "ww2"], ask: { de: "eine Minecraft-Mod", en: "a Minecraft mod" },
    name: { de: "Minecraft-Mods", en: "Minecraft mods" }, cta: { de: "Mod anfragen", en: "Ask for a mod" },
    short: { de: "Mods für Fabric, NeoForge und Forge, Plugins für Paper und Spigot.", en: "Mods for Fabric, NeoForge and Forge, plugins for Paper and Spigot." },
    long: {
      de: "Neue Gegenstände, Minispiele, ein Wirtschaftssystem oder die eine Sache, die deine Spieler nervt. Ob das eine Mod oder ein Plugin wird, hängt von deinem Server ab. Das klären wir zuerst.",
      en: "New items, minigames, an economy or the one thing that annoys your players. Whether that becomes a mod or a plugin depends on your server, so we settle that first."
    }
  },
  {
    id: "server-setup", scene: "tidy", proof: ["server"], ask: { de: "Hilfe mit meinem Discord-Server", en: "help with my Discord server" },
    name: { de: "Server-Einrichtung", en: "Server setup" }, cta: { de: "Server aufräumen lassen", en: "Get your server tidied up" },
    short: { de: "Kanäle, Rollen und Rechte, die neue Leute sofort verstehen.", en: "Channels, roles and permissions that new people understand right away." },
    long: {
      de: "Vierzig Kanäle, die niemand liest, und Rollen, die keiner mehr erklären kann? Ich räume deinen Discord-Server auf oder baue ihn neu, und dein Team bekommt eine kurze Anleitung dazu.",
      en: "Forty channels nobody reads and roles nobody can explain? I tidy up your Discord server or build it from scratch, and your team gets a short guide to it."
    }
  },
  {
    id: "custom", scene: "night", proof: ["rust", "tennis", "clock"], ask: { de: "ein eigenes Tool", en: "a custom tool" },
    name: { de: "Eigene Tools", en: "Custom tools" }, cta: { de: "Tool anfragen", en: "Ask for a tool" },
    short: { de: "Rechner, Tracker und Automatisierung.", en: "Calculators, trackers and automation." },
    long: {
      de: "Wenn dich etwas jede Woche Handarbeit kostet, kann das meistens ein Skript machen. Ich baue Rechner, Tracker und Automatisierungen, auch für sehr spezielle Fälle. Lohnt es sich nicht, sage ich dir das vorher.",
      en: "If something costs you manual work every week, a script can usually do it. I build calculators, trackers and automation, even for very specific cases. If it isn't worth it, I tell you beforehand."
    }
  }
];

// Words inside the moving pictures on the services page.
export const SCENES = {
  de: {
    page: "Deine Seite",
    chat: [
      ["/ticket", "Ticket 12 ist offen. Nur du und das Team können es lesen."],
      ["/level", "Level 7. Noch 140 XP bis Level 8."],
      ["/erinnere 18:00 Raid", "Mache ich. Ich pinge dich um 18:00 Uhr an."]
    ],
    channels: { keep: ["willkommen", "news", "chat", "hilfe"], drop: ["general-2", "memes-alt", "test123", "news-neu", "talk-talk", "asdf", "bilder-2", "archiv-3", "chat-chat", "nicht-löschen"] },
    night: [["02:00", "Sicherung gemacht"], ["04:15", "Neue Preise geholt"], ["06:30", "Tabelle ausgefüllt"], ["07:00", "Bericht verschickt"]]
  },
  en: {
    page: "Your site",
    chat: [
      ["/ticket", "Ticket 12 is open. Only you and the team can read it."],
      ["/level", "Level 7. 140 XP to go until level 8."],
      ["/remind 18:00 raid", "Will do. I'll ping you at 18:00."]
    ],
    channels: { keep: ["welcome", "news", "chat", "help"], drop: ["general-2", "memes-old", "test123", "news-new", "talk-talk", "asdf", "pics-2", "archive-3", "chat-chat", "do-not-delete"] },
    night: [["02:00", "Backup done"], ["04:15", "New prices fetched"], ["06:30", "Spreadsheet filled in"], ["07:00", "Report sent"]]
  }
};

export const PROCESS = {
  de: "Schreib mir in ein paar Sätzen, was du brauchst. Ich sage dir, was ich bauen würde, wie lange das dauert und was es kostet. Wenn du zustimmst, fange ich an. Unterwegs zeige ich dir Zwischenstände, und am Ende gehört dir alles, auch der Quellcode.",
  en: "Tell me in a few sentences what you need. I tell you what I'd build, how long it takes and what it costs. If you agree, I start. I show you how it's going along the way, and in the end all of it is yours, source code included."
};

export const FAQ = {
  de: [
    ["Was kostet das?", "Das hängt vom Umfang ab. Schreib mir, worum es geht, dann nenne ich dir einen Preis, bevor ich anfange."],
    ["Wer hostet das?", "Ich richte es ein und halte es am Laufen, oder du bekommst alles und hostest selbst."],
    ["Was, wenn Minecraft oder Discord etwas ändert?", "Sag mir, was nicht mehr geht, und ich sage dir, was die Anpassung kostet."],
    ["Ich weiß noch nicht genau, was ich brauche.", "Macht nichts. Schreib einfach, was dich gerade stört."]
  ],
  en: [
    ["What does it cost?", "That depends on the size. Tell me what it's about and I'll give you a price before I start."],
    ["Who hosts it?", "I set it up and keep it running, or you get everything and host it yourself."],
    ["What if Minecraft or Discord changes something?", "Tell me what stopped working and I'll tell you what the update costs."],
    ["I don't know exactly what I need yet.", "That's fine. Just write what's bothering you right now."]
  ]
};

// Page texts. {request} marks a link to #anfrage.
export const T = {
  de: {
    lang: "de", other: "en", otherName: "English",
    metaHome: ["spanani: Websites, Bots und Mods", "Ich baue Websites, Discord-Bots und Minecraft-Mods. Schau dir meine Projekte an, probier sie direkt aus und frag dein eigenes an."],
    metaProjects: ["Projekte von spanani", "Alles, was ich gebaut habe: Websites, Apps, Bots, Spiele und Minecraft-Mods. Vieles davon läuft direkt auf der Seite."],
    metaServices: ["Was spanani für dich baut", "Websites, Discord-Bots, Minecraft-Mods, Server-Einrichtung und eigene Tools, und wie ein Projekt abläuft."],
    metaContact: ["Projekt anfragen bei spanani", "Füll einen Satz aus und schick ihn ab, oder schreib mir auf Discord oder per Mail."],
    meta404: ["Seite nicht gefunden", "Diese Seite gibt es nicht."],
    skip: "Zum Inhalt springen",
    navProjects: "Projekte", navServices: "Leistungen", navRequest: "Anfragen",
    words: ["Websites", "Bots", "Mods"],
    ctaRequest: "Projekt anfragen", ctaDiscord: "Auf Discord schreiben",
    logoLabel: "Das spanani-Logo in 3D, zum Drehen ziehen",
    statement: "Ich bin spanani. Das hier baue ich alles selbst, und du schreibst direkt mit mir, auf Deutsch oder Englisch.",
    proof: "Schon gebaut:", ownServer: "mein eigener Server", open: "Öffnen", preview: "Bild von",
    allProjects: "Alle Projekte ansehen", allServices: "Wie ein Projekt abläuft",
    price: "Was es kostet, sage ich dir, bevor ich anfange.",
    projectsTitle: "Projekte",
    projectsLead: "Alles hier ist von mir, das Neueste zuerst. Tipp auf einen Namen, dann klappt er auf.",
    servicesTitle: "Leistungen",
    servicesLead: "Das kann ich für dich bauen. Den Preis nenne ich dir vorher.",
    stepsTitle: "So läuft es ab", faqTitle: "Häufige Fragen",
    contactTitle: "Anfragen",
    nfTitle: "Weg", nfLead: "Diese Seite gibt es nicht oder nicht mehr.", nfHome: "Zur Startseite",
    footer: { imprint: "Impressum", privacy: "Datenschutz", tools: "Gratis-Tools", changelog: "Änderungen", clock: "Uhr" }
  },
  en: {
    lang: "en", other: "de", otherName: "Deutsch",
    metaHome: ["spanani: websites, bots and mods", "I build websites, Discord bots and Minecraft mods. Look at my projects, try them right here and ask for your own."],
    metaProjects: ["Projects by spanani", "Everything I've built: websites, apps, bots, games and Minecraft mods. Many of them run right on the page."],
    metaServices: ["What spanani builds for you", "Websites, Discord bots, Minecraft mods, server setup and custom tools. How it works and what you get."],
    metaContact: ["Ask spanani for a project", "Fill in one sentence and send it, or write to me on Discord or by email."],
    meta404: ["Page not found", "This page doesn't exist."],
    skip: "Skip to content",
    navProjects: "Projects", navServices: "Services", navRequest: "Request",
    words: ["Websites", "Bots", "Mods"],
    ctaRequest: "Request a project", ctaDiscord: "Message me on Discord",
    logoLabel: "The spanani logo in 3D, drag to turn it",
    statement: "I'm spanani. I build all of this myself, and you talk to me directly, in German or English.",
    proof: "Already built:", ownServer: "my own server", open: "Open", preview: "Picture of",
    allProjects: "See all projects", allServices: "How a project works",
    price: "You get a price before I start.",
    projectsTitle: "Projects",
    projectsLead: "Everything here is mine, newest first. Tap a name to open it.",
    servicesTitle: "Services",
    servicesLead: "This is what I can build for you. You get the price beforehand.",
    stepsTitle: "How it works", faqTitle: "Common questions",
    contactTitle: "Request",
    nfTitle: "Gone", nfLead: "This page doesn't exist, or not any more.", nfHome: "Go to the start page",
    footer: { imprint: "Impressum", privacy: "Privacy", tools: "Free tools", changelog: "Changelog", clock: "Clock" }
  }
};

// The request sentence. Parts in order: before, kind select, mid1, when select, mid2, idea field, mid3, contact field, end.
export const REQUEST = {
  de: {
    before: "Ich brauche ", kinds: ["etwas, das ich noch erklären muss"],
    mid1: ", und zwar ", whens: ["so bald wie möglich", "in den nächsten Wochen", "ohne Eile"],
    mid2: ". Es geht um ", idea: "deine Idee", mid3: ". Du erreichst mich unter ", contact: "Discord oder E-Mail", end: ".",
    labels: { kind: "Was brauchst du?", when: "Bis wann?", idea: "Worum geht es?", contact: "Wie erreiche ich dich?" },
    send: "Abschicken", sending: "Wird abgeschickt", copy: "Text kopieren", copied: "Kopiert",
    discord: "Auf Discord schreiben", mail: "Per Mail schicken", mailSubject: "Projektanfrage",
    sent: "Angekommen. Ich melde mich bei dir unter {contact}.",
    errIdea: "Schreib noch kurz dazu, worum es geht.",
    errContact: "Es fehlt noch, wie ich dich erreiche.",
    errSend: "Das hat nicht geklappt. Dein Text ist noch da: Kopier ihn und schreib mir auf Discord oder per Mail.",
    privacy: "Wenn du abschickst, landet der Satz bei mir auf Discord.", privacyLink: "Datenschutz"
  },
  en: {
    before: "I need ", kinds: ["something I still have to explain"],
    mid1: ", ", whens: ["as soon as possible", "in the next few weeks", "no rush"],
    mid2: ". It's about ", idea: "your idea", mid3: ". You can reach me at ", contact: "Discord or email", end: ".",
    labels: { kind: "What do you need?", when: "By when?", idea: "What is it about?", contact: "How can I reach you?" },
    send: "Send", sending: "Sending", copy: "Copy text", copied: "Copied",
    discord: "Message me on Discord", mail: "Send by email", mailSubject: "Project request",
    sent: "It's here. I'll get back to you at {contact}.",
    errIdea: "Add a few words on what it's about.",
    errContact: "I still need a way to reach you.",
    errSend: "That didn't work. Your text is still here: copy it and write to me on Discord or by email.",
    privacy: "When you send it, the sentence reaches me on Discord.", privacyLink: "Privacy"
  }
};

// Words inside the live demos.
export const DEMO_TEXT = {
  de: {
    next: "Weiter", right: "Richtig!", wrong: "Falsch, das ist", streak: "Serie",
    flagAsk: "Welches Land ist das?", flagNext: "Nächste Flagge", flagAlt: "Flagge zum Erraten",
    metaAsk: "Wo ist das?", metaNext: "Weiter", metaAlt: "Straßenfoto zum Erraten", photo: "Foto",
    clockNote: "Zeit deines Geräts",
    botHello: "Hi! Was brauchst du?", botReset: "Andere Frage", botAsk: "Projekt anfragen"
  },
  en: {
    next: "Next", right: "Right!", wrong: "Wrong, this is", streak: "Streak",
    flagAsk: "Which country is this?", flagNext: "Next flag", flagAlt: "Flag to guess",
    metaAsk: "Where is this?", metaNext: "Next", metaAlt: "Street photo to guess", photo: "Photo",
    clockNote: "Your device's time",
    botHello: "Hi! What do you need?", botReset: "Ask something else", botAsk: "Request a project"
  }
};

// Street photos for the Metawissen demo: Mapillary, CC BY-SA 4.0. clue = [x1, y1, x2, y2] as fractions of the photo.
export const META_PHOTOS = [
  { id: "jp", key: "189729702983089", by: "jmmapiranger", clue: [0.366, 0.3, 0.633, 0.6], name: { de: "Japan", en: "Japan" }, why: { de: "Stoppschilder sind hier umgedrehte rote Dreiecke.", en: "Stop signs here are upside-down red triangles." } },
  { id: "us", key: "1300163161883165", by: "bennieboy", clue: [0.4, 0.366, 0.6, 0.632], name: { de: "USA", en: "USA" }, why: { de: "Gelbe Tafel mit schwarzem Winkel in der Kurve.", en: "A yellow board with a black chevron in the bend." } },
  { id: "gb", key: "827893099189606", by: "tonys999", clue: [0.23, 0.14, 1, 0.77], name: { de: "Großbritannien", en: "United Kingdom" }, why: { de: "Reihenhäuser aus rotem Backstein, dazu Linksverkehr.", en: "Terraced houses in red brick, and traffic on the left." } },
  { id: "au", key: "470328648515060", by: "bob3bob3", clue: [0, 0.5, 1, 0.93], name: { de: "Australien", en: "Australia" }, why: { de: "Tiefrote Erde und weites, leeres Land.", en: "Deep red soil and wide, empty land." } },
  { id: "th", key: "1088480619923590", by: "ThailandCambodia", clue: [0.213, 0, 0.547, 0.72], name: { de: "Thailand", en: "Thailand" }, why: { de: "Betonmasten, dicht behangen mit Kabelbündeln.", en: "Concrete poles, heavy with bundles of cable." } },
  { id: "ie", key: "645053450058411", by: "annekaro", clue: [0.306, 0.334, 0.528, 0.667], name: { de: "Irland", en: "Ireland" }, why: { de: "Gelbe Warnrauten wie in Amerika, aber in Europa.", en: "Yellow warning diamonds like in America, but in Europe." } },
  { id: "ke", key: "321665816079888", by: "jozef020", clue: [0, 0.52, 1, 1], name: { de: "Kenia", en: "Kenya" }, why: { de: "Leuchtend rote Erde direkt am Straßenrand.", en: "Bright red soil right beside the road." } },
  { id: "se", key: "1274619154118256", by: "roadroid", clue: [0.333, 0.376, 0.667, 0.626], name: { de: "Schweden", en: "Sweden" }, why: { de: "Rot gestrichene Holzhäuser mit weißen Ecken.", en: "Wooden houses painted red with white corners." } },
  { id: "nl", key: "946347174303350", by: "teddy73", clue: [0, 0.54, 1, 0.99], name: { de: "Niederlande", en: "Netherlands" }, why: { de: "Weiße Haifischzähne auf der Straße heißen: Vorfahrt achten.", en: "White shark teeth on the road mean: give way." } },
  { id: "br", key: "1115351544249013", by: "Guilhermello", clue: [0.04, 0.649, 0.77, 1], name: { de: "Brasilien", en: "Brazil" }, why: { de: "Doppelte gelbe Linie in der Mitte, weiße am Rand.", en: "A double yellow line in the middle, white at the edge." } }
];

// Fitted headlines of the tool pages. Each entry is one line. After a change run tools/measure.mjs.
export const TOOL_TITLES = {
  rust: ["Rust raid", "calculator"],
  tennis: ["Tennis"],
  pausenklau: ["Pausenklau"],
  wrapped: ["TikTok", "Wrapped"],
  tools: ["Free tools"],
  timestamp: ["Discord", "timestamps"],
  permissions: ["Discord", "permissions"],
  embed: ["Discord", "embeds"],
  motd: ["Minecraft", "MOTD"],
  changelog: ["Changelog"],
  botPrivacy: ["Privacy policy"],
  botTerms: ["Terms of service"]
};
