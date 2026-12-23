// Beispielgruppe: Spieldaten aus IGDB, Personen und Spielstunden erfunden.
const g = (id, cover, name, max, rating, tags, ...h) => ({ id, name, max, rating, cover, tags: tags.split(' '), hours: Object.fromEntries(h.map((x, i) => [i, x]).filter(([, x]) => x !== null)) });
export const demo = {
  players: ['Mira', 'Jonas', 'Aylin', 'Ben'].map(name => ({ name, hidden: false })),
  games: [
    g(548430, 'coaat4', 'Deep Rock Galactic', 4, 81, 'co-operative shooter adventure action science-fiction', 62, 14, 3, 88),
    g(728880, 'coasbb', 'Overcooked! 2', 4, 80, 'co-operative simulator arcade comedy party', 9, 2, 0, 5),
    g(892970, 'cocygu', 'Valheim', 10, 87, 'co-operative role-playing-rpg adventure fantasy survival sandbox open-world', 41, 120, 0, 17),
    g(945360, 'co6kqt', 'Among Us', 15, 77, 'multiplayer strategy party survival', 22, 31, 18, 12),
    g(739630, 'coamcz', 'Phasmophobia', 4, 68, 'co-operative puzzle tactical horror thriller', 6, 0, null, 11),
    g(550, 'co1y2f', 'Left 4 Dead 2', 8, 85, 'co-operative shooter horror survival', 33, 70, 4, 102),
    g(105600, 'coaamg', 'Terraria', 255, 82, 'co-operative platform role-playing-rpg survival sandbox open-world', 0, 54, 12, 3),
    g(477160, 'cocx4j', 'Human: Fall Flat', 8, 71, 'co-operative platform puzzle simulator comedy sandbox', 4, 0, 7, 2),
    g(3527290, 'cocokj', 'Peak', 4, 83, 'co-operative platform adventure open-world', 12, 8, 5, null),
    g(1966720, 'co5ive', 'Lethal Company', 4, 76, 'co-operative horror comedy science-fiction', 15, 19, 0, 27),
    g(289070, 'coaaqr', "Sid Meier's Civilization VI", 6, 84, 'multiplayer simulator strategy turn-based-strategy-tbs 4x-explore-expand-exploit-and-exterminate', 140, 3, null, 66),
    g(291550, 'co6i3u', 'Brawlhalla', 8, 71, 'multiplayer fighting platform arcade action', 1, 0, 9, 30),
    g(730, 'coaczd', 'Counter-Strike 2', 99, 69, 'multiplayer shooter tactical action warfare', 210, 480, 0, 95),
    g(413150, 'coa93h', 'Stardew Valley', 4, 88, 'co-operative role-playing-rpg simulator strategy sandbox', 80, null, 160, 0),
    g(1426210, 'cob22v', 'It Takes Two', 2, 89, 'co-operative platform puzzle adventure', 14, 0, 14, 0),
  ],
  suggestions: [
    [553850, 'coabbf', 'Helldivers 2', 4, 84, 'co-operative shooter tactical action science-fiction'],
    [230410, 'codyf3', 'Warframe', 4, 74, 'co-operative shooter role-playing-rpg adventure action science-fiction', { free: true }],
    [1172470, 'codd3d', 'Apex Legends', 60, 82, 'multiplayer battle-royale shooter tactical action science-fiction', { free: true }],
    [1326470, 'cobyfc', 'Sons of the Forest', 8, 74, 'co-operative simulator adventure action horror survival'],
    [632360, 'coaavb', 'Risk of Rain 2', 4, 86, 'co-operative shooter adventure action science-fiction survival'],
    [526870, 'co8tfy', 'Satisfactory', 4, 84, 'co-operative simulator strategy adventure science-fiction sandbox open-world'],
    [1599600, 'co4ty9', 'PlateUp!', 4, 80, 'co-operative simulator strategy action party'],
    [1086940, 'co670h', "Baldur's Gate III", 4, 95, 'co-operative role-playing-rpg strategy turn-based-strategy-tbs adventure fantasy'],
    [648800, 'co1xdc', 'Raft', 8, 77, 'co-operative simulator adventure survival sandbox open-world'],
  ].map(([id, cover, name, max, rating, tags, price = null]) => ({ id, cover, name, max, rating, tags: tags.split(' '), price })),
};
