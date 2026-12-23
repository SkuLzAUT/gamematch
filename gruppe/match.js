// Reine Auswahl-Logik, ohne Oberfläche. Zeit und Laune werden aus Genres geschätzt.
export const MOODS = {
  lachen: ['comedy', 'party'],
  gruseln: ['horror'],
  bauen: ['sandbox'],
  kaempfen: ['shooter', 'fighting', 'hack-and-slash-beat-em-up', 'moba', 'battle-royale'],
  knobeln: ['puzzle', 'strategy', 'tactical', 'real-time-strategy-rts', 'turn-based-strategy-tbs'],
};
export const TIMES = {
  kurz: ['party', 'arcade', 'fighting', 'moba', 'shooter', 'racing', 'sport', 'battle-royale'],
  lang: ['survival', 'open-world', 'role-playing-rpg', 'turn-based-strategy-tbs', '4x-explore-expand-exploit-and-exterminate'],
};
const hits = (game, list) => !list || list.some(tag => game.tags.includes(tag));

export function rank({ players, games }, { mood, time, skipped = new Set() } = {}) {
  const visible = players.map((p, i) => i).filter(i => !players[i].hidden);
  return games
    .filter(g => !skipped.has(g.id) && (g.max === null || g.max >= players.length) && hits(g, MOODS[mood]) && hits(g, TIMES[time]))
    .map(g => {
      const missing = visible.filter(i => !(i in g.hours));
      const unplayed = visible.filter(i => g.hours[i] < 2).length;
      const score = g.rating / 4 - missing.length * 30 - (g.max === null ? 12 : 0) - (g.max > 32 ? 4 : 0) + unplayed * 1.5;
      return { ...g, missing, score };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

// Spiele, die noch niemand hat: ähnlich zu dem, womit die Gruppe Zeit verbringt.
export function suggest({ players, games, suggestions = [] }, { mood, time } = {}) {
  const taste = {};
  let total = 0;
  for (const g of games) {
    const weight = Math.sqrt(Object.values(g.hours).reduce((a, b) => a + b, 0));
    total += weight;
    for (const tag of g.tags) taste[tag] = (taste[tag] ?? 0) + weight;
  }
  const likeness = g => total && g.tags.length ? g.tags.reduce((a, t) => a + (taste[t] ?? 0), 0) / g.tags.length / total : 0;
  return suggestions
    .filter(g => g.max >= players.length && hits(g, MOODS[mood]) && hits(g, TIMES[time]))
    .map(g => ({ ...g, score: g.rating / 4 + likeness(g) * 40 }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}
