import { demo } from './demo.js';
import { rank, suggest } from './match.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const MOOD = [['', 'Alle'], ['lachen', 'Lustig'], ['gruseln', 'Horror'], ['bauen', 'Bauen und Sandbox'], ['kaempfen', 'Shooter und Kampf'], ['knobeln', 'Strategie und Rätsel']];
const TIME = [['', 'Alle'], ['kurz', 'Kurze Runden'], ['lang', 'Lange Sitzung']];
// Schlagwörter, die in der Liste erscheinen, wichtigste zuerst
const LABELS = { 'horror': 'Horror', 'survival': 'Survival', 'moba': 'MOBA', 'shooter': 'Shooter', 'fighting': 'Kampfspiel', 'party': 'Party', 'puzzle': 'Rätsel', 'racing': 'Rennspiel', 'sport': 'Sport', 'turn-based-strategy-tbs': 'Rundenstrategie', 'real-time-strategy-rts': 'Echtzeitstrategie', 'role-playing-rpg': 'Rollenspiel', 'strategy': 'Strategie', 'sandbox': 'Sandbox', 'platform': 'Plattformer', 'comedy': 'Humor', 'open-world': 'Offene Welt', 'adventure': 'Abenteuer', 'action': 'Action' };
const state = { data: demo, isDemo: true, profiles: [], mood: '', time: '', skipped: new Set(), shown: 10 };

// Eingabefelder
function addSlot(value = '') {
  const n = $('slots').children.length;
  if (n >= 8) return;
  const input = el('input', { value, id: `p${n}`, placeholder: 'Profil-Link oder Name', autocomplete: 'off', spellcheck: false, ariaLabel: `Steam-Profil von Person ${n + 1}` });
  $('slots').append(input);
  $('add').hidden = n >= 7;
}
$('add').onclick = () => { addSlot(); $('slots').lastChild.focus(); };

for (const [id, options] of [['mood', MOOD], ['time', TIME]]) {
  $(id).append(...options.map(([value, textContent]) => el('option', { value, textContent })));
  $(id).onchange = () => { state[id] = $(id).value; state.skipped.clear(); state.shown = 10; render(); };
}

const artUrl = (game, size) => `https://images.igdb.com/igdb/image/upload/t_${size}/${encodeURIComponent(game.cover)}.jpg`;
function cover(game, size) {
  const box = el('div', { className: 'cover' }, el('span', { textContent: game.name }));
  if (game.cover) {
    const img = el('img', { alt: '', loading: 'lazy', src: artUrl(game, size) });
    img.onerror = () => img.remove(); // dann bleibt der Titel stehen
    box.append(img);
  }
  return box;
}
function avatar(i, off) {
  const p = state.data.players[i];
  const box = el('span', { className: off ? 'av off' : 'av', textContent: p.name.slice(0, 1).toUpperCase(), title: off ? `${p.name} fehlt das Spiel` : p.name });
  if (p.avatar) { const img = el('img', { alt: '', src: p.avatar }); img.onerror = () => img.remove(); box.append(img); }
  return box;
}
const names = list => list.map(i => state.data.players[i].name).join(', ');
const size = g => g.max === null ? 'Unbekannt' : g.max > 32 ? 'Über 32' : `Bis ${g.max}`;
const labels = (g, n) => Object.keys(LABELS).filter(t => g.tags.includes(t)).slice(0, n).map(t => LABELS[t]).join(', ');
const owners = g => g.missing.length ? `${names(g.missing)} fehlt das Spiel` : 'Alle besitzen es';
const steamLink = (g, props, ...kids) => el('a', { href: `https://store.steampowered.com/app/${g.id}/`, target: '_blank', rel: 'noopener', ...props }, ...kids);

function people(g) {
  return el('ul', { className: 'people' }, ...state.data.players.map((p, i) => {
    const h = g.hours[i];
    const text = p.hidden ? 'Bibliothek privat' : h === undefined ? 'Nicht im Besitz' : h < 1 ? 'Nicht gespielt' : `${h.toLocaleString('de')} Std.`;
    return el('li', {}, avatar(i, h === undefined), el('b', { textContent: p.name }), el('span', { textContent: text }));
  }));
}

function empty() {
  const { data } = state;
  const none = !data.games.length;
  const hidden = data.players.filter(p => p.hidden).map(p => p.name);
  const box = el('div', { className: 'empty' }, el('p', { textContent:
    none && hidden.length ? `Nicht sichtbar: ${hidden.join(', ')}. Stellt bei Steam unter „Datenschutzeinstellungen“ die Spieldetails auf öffentlich.`
      : none ? 'Ihr habt keine gemeinsamen Mehrspieler-Spiele.' : 'Kein Spiel passt zu dieser Auswahl.' }));
  if (!none) {
    const b = el('button', { type: 'button', className: 'btn', textContent: 'Filter zurücksetzen' });
    b.onclick = () => { state.mood = state.time = ''; state.skipped.clear(); render(); };
    box.append(b);
  }
  return box;
}

const row = (g, middle) => el('li', {}, steamLink(g, {}, cover(g, 'cover_small_2x'),
  el('span', { className: 'name' }, el('b', { textContent: g.name }), el('small', { textContent: labels(g, 3) })), middle,
  el('span', { className: 'max', textContent: g.max === null ? 'Spielerzahl unbekannt' : `${size(g)} Spieler` }),
  el('span', { className: 'rate', textContent: g.rating || '' })));

function priceTag(p) {
  const box = el('span', { className: 'price' });
  if (p?.off) box.append(el('em', { textContent: `−${p.off} %` }));
  if (p) box.append(p.free ? 'Kostenlos' : p.text);
  return box;
}

function renderSuggestions() {
  // Zwei der sechs Plätze gehen an kostenlose Spiele, sofern welche passen.
  const all = suggest(state.data, state);
  const free = all.filter(g => g.price?.free).slice(0, 2);
  const list = [...all.filter(g => !free.includes(g)).slice(0, 6 - free.length), ...free];
  $('ideas').hidden = !list.length;
  $('ideaList').replaceChildren(...list.map(g => row(g, priceTag(g.price))));
}

function render() {
  const { data } = state;
  $('mood').value = state.mood; $('time').value = state.time;
  $('who').textContent = state.isDemo ? 'Beispielgruppe mit erfundenen Personen' : names(data.players.map((_, i) => i));
  const [top, ...rest] = rank(data, state);
  $('more').hidden = !rest.length;
  renderSuggestions();
  if (!top) return $('pick').replaceChildren(empty());

  const copy = el('button', { type: 'button', className: 'btn main', textContent: 'Für Discord kopieren' });
  copy.onclick = async () => {
    const link = state.isDemo ? '' : `\n${location.origin}${location.pathname}#${state.profiles.map(encodeURIComponent).join(',')}`;
    const text = `**Heute Abend: ${top.name}**\n${owners(top)}. Spieler: ${size(top)}.${rest.length ? `\nAlternativen: ${rest.slice(0, 3).map(g => g.name).join(', ')}` : ''}${link}`;
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Kopiert'; } catch { copy.textContent = 'Kopieren nicht möglich'; }
  };
  const skip = el('button', { type: 'button', className: 'btn', textContent: 'Nächster Vorschlag' });
  skip.onclick = () => { state.skipped.add(top.id); render(); };
  const fact = (k, v) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }));

  const card = el('article', { className: 'pick' });
  if (top.cover) {
    const back = el('img', { className: 'back', alt: '', src: artUrl(top, 'cover_big') });
    back.onerror = () => back.remove();
    card.append(back);
  }
  card.append(cover(top, 'cover_big_2x'), el('div', { className: 'info' },
    el('h2', { textContent: top.name }),
    el('p', { className: top.missing.length ? 'own warn' : 'own', textContent: owners(top) }),
    el('dl', {}, fact('Spieler', size(top)), fact('Wertung', top.rating ? `${top.rating} von 100` : 'Keine'), fact('Genre', labels(top, 2) || 'Keine Angabe')),
    people(top),
    el('div', { className: 'actions' }, copy, skip, steamLink(top, { textContent: 'Im Steam-Shop öffnen' }))));
  $('pick').replaceChildren(card);

  $('count').textContent = rest.length === 1 ? 'Ein weiteres Spiel' : `${rest.length} weitere Spiele`;
  $('list').replaceChildren(...rest.slice(0, state.shown).map(g =>
    row(g, el('span', { className: 'avs' }, ...data.players.map((_, i) => avatar(i, !(i in g.hours)))))));
  $('all').hidden = rest.length <= state.shown;
}

async function load(profiles) {
  const fail = text => { $('error').textContent = text; $('error').hidden = !text; };
  fail('');
  if (profiles.length < 2) return fail('Tragt mindestens zwei Steam-Profile ein.');
  $('go').disabled = true; $('go').textContent = 'Wird verglichen …';
  try {
    const res = await fetch('/api/gruppe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ profiles }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(res.status === 429 ? 'Zu viele Anfragen. Wartet eine Minute.' : body.error || 'Die Steam-Verbindung ist gerade nicht erreichbar.');
    Object.assign(state, { data: body, isDemo: false, profiles, skipped: new Set(), shown: 10 });
    history.replaceState(null, '', '#' + profiles.map(encodeURIComponent).join(','));
    render();
    $('who').scrollIntoView({ block: 'nearest' });
  } catch (e) {
    fail(e instanceof TypeError ? 'Keine Verbindung. Prüft euer Internet und versucht es noch einmal.' : e.message);
  } finally {
    $('go').disabled = false; $('go').textContent = 'Bibliotheken vergleichen';
  }
}
$('all').onclick = () => {
  const first = state.shown;
  state.shown += 20;
  render();
  $('list').children[first]?.querySelector('a').focus();
};
$('form').onsubmit = e => { e.preventDefault(); load([...$('slots').querySelectorAll('input')].map(i => i.value.trim()).filter(Boolean)); };

let shared = [];
try { shared = location.hash.slice(1).split(',').map(decodeURIComponent).filter(Boolean).slice(0, 8); } catch { /* kaputter Link */ }
if (shared.length < 2) shared = [];
for (let i = 0; i < Math.max(3, shared.length); i++) addSlot(shared[i]);
render();
if (shared.length) load(shared);
