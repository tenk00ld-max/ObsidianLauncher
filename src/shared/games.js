'use strict';
// Le catalogue. Aucune donnée de jeu ici : seulement des textes et des réglages écrits pour OL.

const ENGINES = {
  clockwork: {
    name: 'Clockwork', repo: 'watchmakerers/clockwork', exe: 'clockwork.exe', asset: '^clockwork-windows-x86_64\\.zip$',
  },
  yw4: {
    name: 'YW4 Recomp', repo: 'ILFforever/YW4Recomp', exe: 'YW4 Recomp.exe', asset: '^YW4-Recomp-Launcher-.*-portable\\.zip$',
  },
  col: {
    name: 'Core of Light', repo: 'tsapZ/SkylandersCoreOfLight', exe: 'coreoflight.exe', asset: '^CoreOfLightPortable-.*\\.zip$',
  },
};

// Identifiants des cartouches 3DS reconnues par Clockwork : [jeu, version, région, module]
const TITLES = {
  '0004000000167700': ['yw1', '', 'USA', 'yw1'],
  '000400000019a900': ['yw2', 'Bony Spirits', 'USA', 'yw2bf'],
  '000400000019aa00': ['yw2', 'Fleshy Souls', 'USA', 'yw2bf'],
  '00040000001b2700': ['yw2', 'Psychic Specters', 'USA', 'yw2'],
  '00040000001ceb00': ['blasters', 'Red Cat Corps', 'USA', 'blasters'],
  '00040000001cef00': ['blasters', 'White Dog Squad', 'USA', 'blasters'],
  '00040000001d6700': ['yw3', '', 'USA', 'yw3'],
  '0004000000167800': ['yw1', '', 'Europe', 'yw1_eur'],
  '000400000019ab00': ['yw2', 'Esprits farceurs / Bony Spirits', 'Europe', 'yw2bf_eur'],
  '000400000019ac00': ['yw2', 'Fantômes bouffis / Fleshy Souls', 'Europe', 'yw2bf_eur'],
  '00040000001b2900': ['yw2', 'Spectres psychiques', 'Europe', 'yw2_eur'],
  '00040000001cec00': ['blasters', 'Red Cat Corps', 'Europe', 'blasters_eur'],
  '00040000001cf000': ['blasters', 'White Dog Squad', 'Europe', 'blasters_eur'],
  '00040000001d6800': ['yw3', '', 'Europe', 'yw3_eur'],
  '00040000000cf400': ['yw1', '', 'Japon', 'yw1_jpn'],
  '000400000012f900': ['yw2', 'Ganso', 'Japon', 'yw2bf_jpn'],
  '000400000012f800': ['yw2', 'Honke', 'Japon', 'yw2bf_jpn'],
  '0004000000155100': ['yw2', 'Shin\'uchi', 'Japon', 'yw2_jpn'],
  '000400000016c700': ['blasters', 'Red Cat Corps', 'Japon', 'blasters_jpn'],
  '000400000016c600': ['blasters', 'White Dog Squad', 'Japon', 'blasters_jpn'],
  '0004000000191000': ['yw3', 'Sushi', 'Japon', 'yw3_jpn'],
  '0004000000191100': ['yw3', 'Tempura', 'Japon', 'yw3_jpn'],
  '00040000001af400': ['yw3', 'Sukiyaki', 'Japon', 'yw3sk_jpn'],
  '00040000001c9400': ['busters2', 'Sword', 'Japon', 'busters2'],
  '00040000001c9c00': ['busters2', 'Magnum', 'Japon', 'busters2'],
  '0004000000167600': ['yw1', '', 'Corée', 'yw1_kor'],
  '000400000019ae00': ['yw2', 'Bony Spirits', 'Corée', 'yw2bf_kor'],
  '000400000019af00': ['yw2', 'Fleshy Souls', 'Corée', 'yw2bf_kor'],
  '00040000001b2a00': ['yw2', 'Psychic Specters', 'Corée', 'yw2_kor'],
  '00040000001ced00': ['blasters', 'Red Cat Corps', 'Corée', 'blasters_kor'],
  '00040000001cf200': ['blasters', 'White Dog Squad', 'Corée', 'blasters_kor'],
};

const SPEC_3DS = {
  min: { Système: 'Windows 10 ou 11, 64 bits', Processeur: '4 cœurs', Mémoire: '8 Go', 'Carte graphique': 'Compatible Vulkan', Disque: '6 Go + 7 Go pour le compilateur' },
  rec: { Système: 'Windows 11, 64 bits', Processeur: '6 cœurs récents', Mémoire: '16 Go', 'Carte graphique': 'GTX 1060, RX 580 ou mieux', Disque: 'SSD, 15 Go libres' },
  note: 'Estimation OL : Clockwork ne publie pas de configuration officielle. Le compilateur ne s’installe qu’une fois, pour tous les jeux 3DS.',
};
const SPEC_SKY = {
  min: { Système: 'Windows 10 ou 11, 64 bits', Processeur: '4 cœurs', Mémoire: '8 Go', 'Carte graphique': 'Compatible DirectX 12 (720p)', Disque: '20 Go libres' },
  rec: { Système: 'Windows 11, 64 bits', Processeur: 'Ryzen 5 5600 ou équivalent', Mémoire: '16 Go', 'Carte graphique': 'RTX 2060, RX 6600 ou mieux', Disque: 'SSD, 20 Go libres' },
  note: 'Windows et DirectX 12 viennent de Core of Light, le reste est une estimation OL. Son auteur obtient 60 fps en 1440p avec un Ryzen 5 5600 et une RX 6800 XT.',
};
const SPEC_YW4 = {
  min: { Système: 'Windows 10 ou 11, 64 bits', Processeur: 'x86-64 avec FMA3 (2013 ou après)', Mémoire: '8 Go', 'Carte graphique': 'Compatible Vulkan 1.3', Disque: '21 Go pendant l’installation, puis 9 à 11 Go' },
  rec: { Système: 'Windows 11, 64 bits', Processeur: '6 cœurs récents', Mémoire: '16 Go', 'Carte graphique': 'RTX 3060, RX 6600 XT ou mieux', Disque: 'SSD, 25 Go libres' },
  note: 'FMA3, Vulkan 1.3 et l’espace disque viennent de YW4 Recomp, le reste est une estimation OL. Mesuré par ses testeurs : 40 à 54 fps en 1440p sur une RX 580.',
};

// Trophées OL : ces jeux n'ont pas de succès d'origine. « auto » est suivi par OL, le reste se coche à la main.
const auto = [
  { id: 'start', name: 'Premier éclat', desc: 'Lancer le jeu pour la première fois.', tier: 'bronze', auto: { launches: 1 } },
  { id: 'h1', name: 'Mise en jambes', desc: 'Jouer 1 heure.', tier: 'bronze', auto: { playtime: 3600 } },
  { id: 'days3', name: 'Jamais deux sans trois', desc: 'Jouer 3 jours différents.', tier: 'bronze', auto: { days: 3 } },
  { id: 'night', name: 'Noctambule', desc: 'Jouer entre minuit et 5 h du matin.', tier: 'bronze', auto: { night: 1 } },
  { id: 'long', name: 'Encore cinq minutes', desc: 'Jouer 2 heures d’affilée.', tier: 'argent', auto: { longest: 7200 } },
  { id: 'h10', name: 'Habitué', desc: 'Jouer 10 heures.', tier: 'argent', auto: { playtime: 36000 } },
  { id: 'h30', name: 'Taillé dans la roche', desc: 'Jouer 30 heures.', tier: 'or', auto: { playtime: 108000 } },
];
const t = (id, name, desc, tier) => ({ id, name, desc, tier });
const rpg = [
  t('friend', 'Premier ami', 'Devenir ami avec un premier Yo-kai.', 'bronze'),
  t('boss', 'Même pas peur', 'Vaincre un premier boss.', 'bronze'),
  t('friends50', 'Carnet d’adresses', 'Devenir ami avec 50 Yo-kai différents.', 'argent'),
  t('credits', 'Générique de fin', 'Terminer l’histoire principale.', 'or'),
  t('medallium', 'Tous réunis', 'Compléter l’encyclopédie des Yo-kai.', 'or'),
];
const action = [
  t('mission', 'Bon pour le service', 'Réussir une première mission.', 'bronze'),
  t('boss', 'Même pas peur', 'Vaincre un premier boss.', 'bronze'),
  t('team', 'Travail d’équipe', 'Réussir une mission avec un autre joueur.', 'argent'),
  t('credits', 'Générique de fin', 'Terminer l’histoire principale.', 'or'),
];

const yw = (o) => ({ series: 'Yo-kai Watch', engine: 'clockwork', platform: 'Nintendo 3DS', size: '1 à 4 Go', romLabel: 'la copie de ta cartouche (.3ds, .cci ou .cxi)', ext: ['3ds', 'cci', 'cxi'], procs: ['clockwork.exe'], spec: SPEC_3DS, trophies: [...auto, ...(o.kind === 'action' ? action : rpg)], ...o });
const sky = (o) => ({ series: 'Skylanders', engine: 'col', platform: 'Xbox 360', size: 'jusqu’à 8 Go', romLabel: 'la copie de ton disque Xbox 360 (.iso)', ext: ['iso'], procs: [o.exe], spec: SPEC_SKY, trophies: null, ...o });

const GAMES = [
  yw({ id: 'yw1', title: 'Yo-kai Watch', mark: '1', year: 2013, hue: 48, tag: 'La montre qui révèle l’invisible',
    desc: 'Une montre étrange, un fantôme majordome un peu collant, et toute une ville hantée par des Yo-kai farceurs. Tu les cherches à la loupe, tu les affrontes à six, et les vaincus deviennent parfois tes amis.' }),
  yw({ id: 'yw2', title: 'Yo-kai Watch 2', mark: '2', year: 2014, hue: 14, tag: 'Retour vers le passé',
    desc: 'La montre a disparu, et la réponse se cache soixante ans plus tôt. Une carte bien plus grande, le train, et une guerre entre deux clans de Yo-kai. Les trois versions sont prises en charge, dont Spectres psychiques, la plus complète.' }),
  yw({ id: 'blasters', kind: 'action', title: 'Yo-kai Watch Blasters', mark: 'B', year: 2015, hue: 350, tag: 'Quatre Yo-kai, un gros boss',
    desc: 'Ici, tu contrôles directement les Yo-kai. En équipe de quatre, tu patrouilles, tu ramasses des orbes et tu fais tomber des boss énormes. Fait pour jouer à plusieurs.' }),
  yw({ id: 'yw3', title: 'Yo-kai Watch 3', mark: '3', year: 2016, hue: 200, tag: 'Deux héros, deux continents',
    desc: 'Un déménagement aux États-Unis d’un côté, une agence de détectives de l’autre. Les combats passent sur une grille où tu déplaces ton équipe : c’est le plus long et le plus riche des épisodes 3DS.' }),
  yw({ id: 'busters2', kind: 'action', title: 'Yo-kai Watch Busters 2', mark: 'B2', year: 2017, hue: 165, tag: 'Chasse au trésor, version japonaise',
    desc: 'La suite de Blasters, sortie seulement au Japon. Cap sur une île pleine de ruines, de pièges et de trésors, en version Sword ou Magnum. Le jeu est en japonais.' }),
  yw({ id: 'yw4', title: 'Yo-kai Watch 4++', mark: '4', year: 2019, hue: 275, engine: 'yw4', platform: 'Nintendo Switch', size: '9 à 11 Go installé', romLabel: 'ta copie Switch', ext: null, procs: ['yw4.exe'], spec: SPEC_YW4, tag: 'Plusieurs époques, une seule équipe',
    desc: 'Le premier épisode en vraie 3D, sorti seulement au Japon. Les héros de plusieurs générations se battent aux côtés de leurs Yo-kai, en temps réel. Il faut la version 4++ avec la mise à jour 2.2.0 ; un patch anglais existe côté mods.' }),
  sky({ id: 'ssa', title: 'Skylanders: Spyro’s Adventure', mark: 'SA', year: 2011, hue: 265, exe: 'ssarecompiled.exe', dir: 'Spyro\'s Adventure', app: 'Spyro\'s Adventure Recompiled', tag: 'Le portail s’ouvre',
    desc: 'Le tout premier. Kaos a détruit le Cœur de Lumière et changé les Skylanders en figurines : pose-les sur le portail pour les ramener et reconstruire le Cœur.' }),
  sky({ id: 'giants', title: 'Skylanders: Giants', mark: 'G', year: 2012, hue: 28, exe: 'giantsrecompiled.exe', dir: 'Giants', app: 'Giants Recompiled', tag: 'Plus grands, plus lourds',
    desc: 'Les Géants, premiers gardiens des Skylands, sont de retour. Ils soulèvent des rochers, brisent les murs et ouvrent des passages que les autres ne peuvent pas franchir.' }),
  sky({ id: 'swapforce', title: 'Skylanders: Swap Force', mark: 'SF', year: 2013, hue: 190, exe: 'swapforcerecompiled.exe', dir: 'Swap Force', app: 'Swap Force Recompiled', tag: 'Haut et bas, à toi de mélanger',
    desc: 'Les héros se coupent en deux : échange le haut et le bas des figurines pour créer des centaines de combinaisons. Les Skylanders savent enfin sauter.' }),
  sky({ id: 'trapteam', title: 'Skylanders: Trap Team', mark: 'TT', year: 2014, hue: 140, exe: 'trapteamrecompiled.exe', dir: 'Trap Team', app: 'Trap Team Recompiled', tag: 'Capture les méchants, joue avec',
    desc: 'Kaos a fait exploser la prison des Skylands. Capture les méchants dans des pièges en Traptanium, puis appelle-les au combat quand tu veux.' }),
  sky({ id: 'superchargers', title: 'Skylanders: SuperChargers', mark: 'SC', year: 2015, hue: 5, exe: 'superchargersrecompiled.exe', dir: 'SuperChargers', app: 'SuperChargers Recompiled', tag: 'Terre, mer et ciel',
    desc: 'Les Skylanders prennent le volant. Voitures, bateaux et avions s’invitent dans les niveaux, avec un mode course à part entière.' }),
  sky({ id: 'imaginators', title: 'Skylanders: Imaginators', mark: 'IM', year: 2016, hue: 310, exe: 'imaginatorsrecompiled.exe', dir: 'Imaginators', app: 'Imaginators Recompiled', tag: 'Crée ton propre Skylander',
    desc: 'Le dernier épisode te laisse inventer ton héros : corps, pouvoirs, voix et équipement. Les Senseis t’apprennent les techniques secrètes de chaque classe.' }),
];

module.exports = { ENGINES, TITLES, GAMES };
