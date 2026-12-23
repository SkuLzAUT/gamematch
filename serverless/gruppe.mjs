// POST /api/gruppe  { profiles: ["https://steamcommunity.com/id/...", ...] }
// Liest Steam-Bibliotheken, findet gemeinsame Mehrspieler-Spiele und ergänzt Daten aus IGDB.
// Speichert nichts. Braucht STEAM_API_KEY, TWITCH_CLIENT_ID und TWITCH_CLIENT_SECRET.
const STEAM = 'https://api.steampowered.com';
const MAX_PLAYERS = 8;
const MAX_CANDIDATES = 1500;
const WINDOWS = 6; // Plattform-ID bei IGDB
// Gepflegte Auswahl für „Könnte euch auch gefallen“ (Steam-Nummern, Mehrspieler mit bekannter Spielerzahl)
const SUGGESTIONS = [
  440, 570, 230410, 238960, 291550, 1172470, 1097150, 1085660, 578080, 2073850, 3527290, 1966720, 2881650, 739630, 548430,
  553850, 892970, 105600, 413150, 648800, 322330, 728880, 1599600, 477160, 945360, 550, 218620, 381210, 252950, 1086940,
  435150, 582010, 242760, 1326470, 962130, 526870, 361420, 275850, 1149460, 107410, 581320, 632360, 427520, 674940,
  286160, 493520, 1203620, 306130, 236390, 594650, 359550,
];
let token = null;

class UserError extends Error {}
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export function parseProfile(input) {
  const text = String(input ?? '').trim().replace(/\/+$/, '');
  const id = text.match(/^(?:(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/profiles\/)?(7656119\d{10})$/i);
  if (id) return { steamid: id[1] };
  const name = text.match(/^(?:(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/id\/)?([\w-]{2,32})$/i);
  return name ? { vanity: name[1] } : null;
}

async function steam(path, params) {
  const url = new URL(STEAM + path);
  for (const [k, v] of Object.entries({ key: process.env.STEAM_API_KEY, ...params })) url.searchParams.set(k, v);
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Steam ${path} ${res.status}`); // ohne URL, sie enthält den Schlüssel
  return (await res.json()).response ?? {};
}

async function igdb(query) {
  const { TWITCH_CLIENT_ID: id, TWITCH_CLIENT_SECRET: secret } = process.env;
  if (!token || token.expires < Date.now()) {
    const res = await fetch('https://id.twitch.tv/oauth2/token', {
      method: 'POST', body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'client_credentials' }),
    });
    if (!res.ok) throw new Error(`Twitch ${res.status}`);
    const data = await res.json();
    token = { value: data.access_token, expires: Date.now() + (data.expires_in - 300) * 1000 };
  }
  const res = await fetch('https://api.igdb.com/v4/external_games', {
    method: 'POST', headers: { 'Client-ID': id, Authorization: `Bearer ${token.value}` }, body: query,
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`IGDB ${res.status}`);
  return res.json();
}

// Größte bekannte Spielerzahl, Windows-Angaben zuerst. null = unbekannt.
export function maxPlayers(modes = []) {
  const best = list => Math.max(0, ...list.flatMap(m => [m.onlinecoopmax, m.onlinemax, m.offlinemax]).map(n => n || 0));
  return best(modes.filter(m => !m.platform || m.platform === WINDOWS)) || best(modes) || null;
}

// Steam-Nummern -> Spieldaten, nur Spiele mit Mehrspieler-Modus
async function lookup(ids) {
  const found = new Map();
  for (let i = 0; i < ids.length; i += 500) {
    const uids = ids.slice(i, i + 500).map(id => `"${id}"`).join(',');
    const rows = await igdb(`fields uid,game.name,game.cover.image_id,game.game_modes.slug,game.genres.slug,game.themes.slug,game.total_rating,game.multiplayer_modes.*; where external_game_source = 1 & uid = (${uids}); limit 500;`);
    for (const { uid, game } of rows) {
      const modes = (game?.game_modes ?? []).map(m => m.slug);
      const id = Number(uid);
      if (found.has(id) || !modes.some(m => m !== 'single-player')) continue;
      found.set(id, {
        id, name: game.name, cover: game.cover?.image_id ?? null,
        max: maxPlayers(game.multiplayer_modes), rating: Math.round(game.total_rating ?? 0),
        tags: [...modes, ...(game.genres ?? []).map(g => g.slug), ...(game.themes ?? []).map(t => t.slug)],
      });
    }
  }
  return found;
}

// Aktuelle Preise aus dem Steam-Shop. Fällt der Shop aus, bleiben die Preise einfach weg.
async function prices(ids) {
  try {
    const url = `https://store.steampowered.com/api/appdetails?appids=${ids.join(',')}&filters=price_overview&cc=at&l=german`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const data = (await res.json()) ?? {};
    return Object.fromEntries(Object.entries(data).filter(([, d]) => d.success).map(([id, { data: d }]) => {
      const p = d?.price_overview;
      return [id, p ? { text: p.final_formatted, off: p.discount_percent } : { free: true }];
    }));
  } catch (error) {
    console.warn('gruppe: Preise', error.message);
    return {};
  }
}

async function findGames(profiles) {
  const parsed = profiles.map(parseProfile);
  const bad = parsed.findIndex(p => !p);
  if (bad >= 0) throw new UserError(`Profil ${bad + 1} ist kein gültiger Steam-Link oder Profilname.`);

  const ids = await Promise.all(parsed.map(async (p, i) => {
    if (p.steamid) return p.steamid;
    const r = await steam('/ISteamUser/ResolveVanityURL/v1/', { vanityurl: p.vanity });
    if (r.success !== 1) throw new UserError(`Profil ${i + 1} („${p.vanity}“) gibt es bei Steam nicht. Kopiere am besten den ganzen Link aus dem Profil.`);
    return r.steamid;
  }));
  if (new Set(ids).size < ids.length) throw new UserError('Ein Profil ist doppelt eingetragen.');

  const [summary, ...libraries] = await Promise.all([
    steam('/ISteamUser/GetPlayerSummaries/v2/', { steamids: ids.join(',') }),
    ...ids.map(steamid => steam('/IPlayerService/GetOwnedGames/v1/', { steamid, include_appinfo: 1, include_played_free_games: 1 })),
  ]);
  const people = new Map((summary.players ?? []).map(p => [p.steamid, p]));
  const players = ids.map((id, i) => ({
    name: people.get(id)?.personaname ?? `Spieler ${i + 1}`,
    avatar: people.get(id)?.avatarmedium ?? null,
    hidden: !Array.isArray(libraries[i].games),
  }));

  const visible = players.filter(p => !p.hidden).length;
  if (visible < 2) return { players, games: [], suggestions: [] };

  const owned = new Map();
  libraries.forEach((lib, i) => (lib.games ?? []).forEach(g => {
    const entry = owned.get(g.appid) ?? { id: g.appid, name: g.name, hours: {} };
    entry.hours[i] = Math.round(g.playtime_forever / 60);
    owned.set(g.appid, entry);
  }));
  // Höchstens einer aus der Gruppe darf das Spiel noch nicht haben.
  const need = Math.max(2, visible - 1);
  const candidates = [...owned.values()]
    .filter(g => Object.keys(g.hours).length >= need)
    .sort((a, b) => Object.keys(b.hours).length - Object.keys(a.hours).length)
    .slice(0, MAX_CANDIDATES);

  const fresh = SUGGESTIONS.filter(id => !owned.has(id));
  const [info, price] = await Promise.all([lookup([...candidates.map(g => g.id), ...fresh]), prices(fresh)]);
  return {
    players,
    games: candidates.filter(g => info.has(g.id)).map(g => ({ ...info.get(g.id), name: info.get(g.id).name ?? g.name, hours: g.hours })),
    suggestions: fresh.filter(id => info.has(id)).map(id => ({ ...info.get(id), price: price[id] ?? null })),
  };
}

export default async req => {
  if (!process.env.STEAM_API_KEY) return json({ error: 'Die Steam-Verbindung ist noch nicht eingerichtet.' }, 503);
  let profiles;
  try { profiles = (await req.json()).profiles; } catch { profiles = null; }
  if (!Array.isArray(profiles) || profiles.length < 2 || profiles.length > MAX_PLAYERS)
    return json({ error: `Gib 2 bis ${MAX_PLAYERS} Steam-Profile an.` }, 400);
  try {
    return json(await findGames(profiles));
  } catch (error) {
    if (error instanceof UserError) return json({ error: error.message }, 422);
    console.error('gruppe:', error.message);
    return json({ error: 'Steam oder die Spieledatenbank antwortet gerade nicht. Versuch es in einer Minute noch einmal.' }, 502);
  }
};

export const config = {
  path: '/api/gruppe', method: 'POST',
  rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 15 },
};
