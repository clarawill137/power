// ✦ Сила — ядро. Кубик контроля и отдачи, заряд в теле и следы на руках, выученные приёмы, заметка модели,
// разбор её поста (тем же дешёвым запросом «Не пропусти» в Life) и Летописец по ответам.
// Заряд и следы не копятся «на месте», а пересчитываются по живым постам: свайп, правка и удаление
// не считаются дважды — запись старого варианта просто выпадает. Чистое (контроль, отдача, мастерство) гоняется в node.

import * as D from './data.js';

export const VERSION = '0.1.4';
export const H = 36e5;
const MAXQ = 160;

let A = null;
export function setApi(a) { A = a; }
export const api = () => A;

const ctx = () => globalThis.SillyTavern?.getContext?.() || {};
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
export const str = (v, n = 200) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
export const norm = (v) => String(v ?? '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
export const same = (a, b) => { try { if (A?.sameName) return !!A.sameName(a, b); } catch { /* */ } return norm(a) === norm(b); };
export const short = (n) => { try { if (A?.shortName) return A.shortName(n); } catch { /* */ } return String(n || '').trim().split(/\s+/)[0]; };
export const canon = (n) => { try { return A?.canonName?.(n) || String(n || '').trim(); } catch { return String(n || '').trim(); } };
export const chat = () => { try { return A?.chatArr?.() || ctx().chat || []; } catch { return []; } };
/** Чат загружен: ST кладёт шапку (с integrity) в самом конце загрузки — до этого в неё не пишем. */
export const ready = () => { try { return !!ctx().chatMetadata?.integrity; } catch { return false; } };
export const hasChat = () => { try { return ready() && (A?.hasChat ? !!A.hasChat() : true); } catch { return false; } };
export function hash(t) {
    const s = String(t ?? '');
    try { if (A?.hash) return A.hash(s); } catch { /* */ }
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
}
export const plain = (t) => { try { if (A?.plainText) return A.plainText(t); } catch { /* */ } return String(t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); };
export function toast(kind, msg, title = '☀ Сила', opts = {}) {
    try { if (A?.toast) { A.toast(kind, msg, title, opts); return; } } catch { /* */ }
    try { globalThis.toastr?.[kind]?.(msg, title, opts); } catch { /* */ }
}
const clampLvl = (v) => Math.max(1, Math.min(6, Math.round(Number(v) || 2)));

// ───────────── настройки (общие) и состояние чата ─────────────

const DEF = { on: true, who: '', btn: true, show: 'after', detect: true, chron: true, fx: true, serumFrom: 2023, stonesFrom: 2023 };
export function cfg() {
    const es = ctx().extensionSettings || (globalThis.__hpES = globalThis.__hpES || {});
    if (!es.hpower || typeof es.hpower !== 'object') es.hpower = {};
    const c = es.hpower;
    for (const [k, v] of Object.entries(DEF)) if (c[k] === undefined) c[k] = v;
    if (!c.limits || typeof c.limits !== 'object') c.limits = {};
    if (!Array.isArray(c.techs)) c.techs = D.SEED.map(t => ({ ...t, src: [...t.src], lv: [...t.lv] }));
    return c;
}
export const saveCfg = () => { try { ctx().saveSettingsDebounced?.(); } catch { /* */ } };

const blank = () => ({ roll: {}, rec: {}, seen: {}, sugg: [], set: null, armed: null });
let scratch = blank();
export function M() {
    if (!ready()) return scratch;
    const md = ctx().chatMetadata;
    if (!md.hpower || typeof md.hpower !== 'object') md.hpower = blank();
    const s = md.hpower;
    for (const k of ['roll', 'rec', 'seen']) if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {};
    if (!Array.isArray(s.sugg)) s.sugg = [];
    return s;
}
export function saveMeta() { if (!ready()) return; try { ctx().saveMetadataDebounced?.(); } catch { /* */ } }
export function resetScratch() { scratch = blank(); }

/** Чья сила: из настроек, иначе хозяйка Камней в Life, иначе персона игрока. */
export function owner() {
    const c = cfg();
    if (c.who) return c.who;
    try { const s = A?.senses?.stones?.(); if (s?.who) return s.who; } catch { /* */ }
    return canon(ctx().name1) || 'Хеди';
}
export const owns = (n) => !!n && (same(n, owner()) || /^(хеди|hedy|ядвига|яся|солярис|solaris)/i.test(String(n).trim()));
const isUserOwner = () => same(owner(), canon(ctx().name1)) || owns(ctx().name1);

// ───────────── время истории ─────────────

function dateOf(s) {
    try { const d = A?.parseDate?.(s); if (d && !isNaN(d)) return new Date(d.getTime()); } catch { /* */ }
    const t = String(s || '');
    let m = t.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    return null;
}
function tsMs(ts) {
    const d = ts?.story_date ? dateOf(ts.story_date) : null;
    if (!d) return null;
    const m = String(ts.story_time || '').match(/(\d{1,2})[:.](\d{2})/);
    d.setHours(m ? +m[1] : 12, m ? +m[2] : 0, 0, 0);
    return d.getTime();
}
/** Время истории у поста i (Horae пишет его ответам; у её поста — время прошлого ответа). */
export function storyAt(i) {
    const c = chat();
    for (let j = Math.min(i, c.length - 1); j >= 0; j--) { const t = tsMs(c[j]?.horae_meta?.timestamp); if (t != null) return t; }
    return null;
}
export function storyNow() {
    try { const t = tsMs(A?.worldState?.()?.timestamp); if (t != null) return t; } catch { /* */ }
    return storyAt(chat().length - 1);
}
export const storyYear = () => { const t = storyNow(); return t != null ? new Date(t).getFullYear() : null; };

// ───────────── что Life знает о теле ─────────────

/** Есть ли Камни в этой эпохе по Life (0.1.2: только основная ролка — её слова 30.11). Старый Life без ответа — да. */
export function stonesEra() {
    try { const f = A?.senses?.stonesHere; return typeof f === 'function' ? f() !== false : true; } catch { return true; }
}
/** Камни из Life — только там, где они уже в ней (после Финала) и в эпохе, где они есть (основная ролка). */
export function stonesLive() {
    try {
        if (!stonesEra()) return null;
        const s = A?.senses?.stones?.();
        if (!s || !owns(s.who)) return null;
        const y = storyYear();
        return !y || y >= (Number(cfg().stonesFrom) || 2023) ? s : null;
    } catch { return null; }
}
export function bodyNow() {
    const who = owner();
    let hurt = 0, needs = null, fx = [];
    try { hurt = Number(A?.senses?.hurt?.(who)?.lvl) || 0; } catch { /* */ }
    try { needs = A?.senses?.needs?.(who) || null; } catch { /* */ }
    try { fx = A?.senses?.fx?.(who) || []; } catch { /* */ }
    return { hurt, needs, tired: Number.isFinite(needs?.energy) && needs.energy < 30, serum: fx.some(x => /сыворот|serum/i.test(x?.what || '')) };
}
/** Беременна ли сейчас (только чтение Зёрнышка): тогда отдача не тяжелее «шторма» — судьбу беременности кубик не решает. */
export function pregnantNow() {
    try {
        const kids = ctx().chatMetadata?.zernyshko?.kids;
        if (!Array.isArray(kids)) return false;
        const t = storyNow();
        return kids.some(k => k?.stage === 'preg' && k.conception && owns(k.mother) && (t == null || t >= k.conception));
    } catch { return false; }
}
/** Предел тела: до сыворотки / сыворотка / после Камней (по году истории) или её правка. */
export function limitNow() {
    const c = cfg();
    const y = storyYear();
    let k = 'pre';
    if (y ? y >= (Number(c.serumFrom) || 2023) : false) k = 'serum';
    if (stonesLive() && (!y || y >= (Number(c.stonesFrom) || 2023))) k = 'stones';
    const v = Number(c.limits[k]) || D.LIMITS[k].v;
    return { k, v, n: D.LIMITS[k].n };
}

// ───────────── кубик — чистые функции ─────────────

export function d20(rnd = Math.random) {
    if (rnd === Math.random) { try { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return (a[0] % 20) + 1; } catch { /* */ } }
    return Math.floor(rnd() * 20) + 1;
}
export function d100(rnd = Math.random) {
    if (rnd === Math.random) { try { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return (a[0] % 100) + 1; } catch { /* */ } }
    return Math.floor(rnd() * 100) + 1;
}

/** Поправки к контролю → [{ t, v }]. */
export function controlMods(o = {}) {
    const out = [];
    if (o.impro) out.push({ t: 'на ходу — приёма нет', v: o.impro > 2 ? -3 : -1 });
    else { const m = D.MASTERY[Math.max(0, Math.min(5, o.mastery ?? 2))]; out.push({ t: `приём: ${m.n}`, v: m.mod }); }
    if (o.range) out.push({ t: 'не та ступень для приёма', v: -2 });
    const st = D.STONE_MODE[o.stones];
    if (st) out.push({ t: `Камни ${st.n}`, v: st.ctl });
    if (o.over) out.push({ t: 'заряд выше предела', v: -4 });
    if (o.empty) out.push({ t: 'своего заряда мало', v: -3 });
    if (o.tired) out.push({ t: 'вымотана', v: -2 });
    if ((o.hurt || 0) >= 2) out.push({ t: 'раны', v: -2 });
    if (o.serum) out.push({ t: 'сыворотка', v: 2 });
    if (o.fx) out.push({ t: 'следы прошлых выбросов', v: o.fx });
    return out.filter(x => x.v);
}
/** Контроль: d20 + поправки против сложности ступени → crit | ok | over | under | wild. */
export function control(nat, mods, lvl, o = {}) {
    const total = nat + mods.reduce((a, m) => a + m.v, 0);
    const dc = D.DC(lvl);
    if (nat === 20 || total >= dc + 6) return 'crit';
    if (total >= dc) return 'ok';
    if ((nat === 1 && lvl >= 3) || total < dc - 5) return 'wild';   // на искре и ладони единица — просто пшик
    return o.hot ? 'over' : 'under';
}
/** Вероятность отдачи, %: растёт со ступенью, заряд выше предела, Камни, усталость, срыв; сыворотка и мастерство — вниз. */
export function backlashP(lvl, o = {}) {
    let p = D.LVL[clampLvl(lvl)].bl;
    if (o.over) p += 20;
    if (o.stones === 'attack') p += 25; else if (o.stones === 'hum') p += 8;
    if (o.tired) p += 10;
    if (o.out === 'wild') p += 30;
    else if (o.out === 'over') p += 8;
    else if (o.out === 'crit') p -= 15;
    if (o.serum) p -= 12;
    p -= Math.max(0, (o.mastery ?? 2) - 2) * 3;
    return Math.max(0, Math.min(97, Math.round(p)));
}
/** Какая отдача: по ступени, при срыве — на ступень тяжелее; cap — потолок тяжести. */
export const backlashText = (lvl, out, cap = 6) => D.LVL[Math.min(cap, 6, clampLvl(lvl) + (out === 'wild' ? 1 : 0))].sev;

// ───────────── приёмы ─────────────

export const techs = () => cfg().techs;
export const techById = (id) => (id ? techs().find(t => t.id === id) || null : null);
export function techFind(name) {
    const n = norm(name);
    if (!n || n.length < 3) return null;
    return techs().find(t => norm(t.name) === n) || techs().find(t => norm(t.name).length >= 4 && (norm(t.name).includes(n) || n.includes(norm(t.name)))) || null;
}
export function techFor(src, out) { return techs().find(t => t.out === out && (!src || t.src.includes(src))) || null; }

// ───────────── живые записи: заряд и следы ─────────────

// Картинка — не история. SLAY, когда дорисует, меняет её тег (путь, loading/decoding, ролик вместо картинки, метка промта), и
// ключ, посчитанный по всему тексту, «терял» пост: записанное пропадало, хотя история та же. Ключ — по тексту без картинок;
// записи, сделанные раньше, узнаём по прежнему виду тега и перекладываем под новый ключ.
const MEDIA_RE = /<(?:img|video)\b(?:[^>"']|"[^"]*"|'[^']*')*>(?:\s*<\/video>)?/gi;
const VOL_RE = / (?:loading|decoding|preload|poster|data-iig-error)="[^"]*"| (?:controls|autoplay|loop|muted|playsinline)(?=[ >])/gi;
export const bareText = (s) => { const t = String(s || ''); return /<(?:img|video)\b/i.test(t) ? t.replace(MEDIA_RE, x => (x.length > 12000 ? x : '<media>')) : t; };
/** Ключи, под которыми этот же текст записывали до сих пор: как есть и с ещё не нарисованной картинкой. */
export function oldTexts(mes) {
    const t = String(mes || '');
    if (!/<(?:img|video)\b/i.test(t)) return [];
    const gen = t.replace(MEDIA_RE, x => x.replace(VOL_RE, '').replace(/\bsrc="[^"]*"/i, 'src="[IMG:GEN]"'));
    return [...new Set([t, gen, gen.replace(/,"pm":"[^"]*"/g, '')])];
}
const keyMemo = new WeakMap();
const sumOf = (m) => {
    const mes = String(m?.mes || ''), c = keyMemo.get(m);
    if (c && c.mes === mes) return c;
    const n = { mes, h: hash(bareText(mes)), old: null };
    keyMemo.set(m, n);
    return n;
};
export const keyOf = (i) => { const m = chat()[i]; return m ? `${i}:${sumOf(m).h}` : ''; };
const idx = (k) => parseInt(k, 10);
/** Запись этого поста: ключ нынешний или прежний (до 0.1.4 считался вместе с картинками). */
const live = (k) => {
    const i = idx(k);
    if (!Number.isFinite(i)) return false;
    if (keyOf(i) === k) return true;
    const m = chat()[i];
    if (!m) return false;
    const c = sumOf(m);
    c.old ||= oldTexts(c.mes).map(hash);
    return c.old.includes(k.slice(k.indexOf(':') + 1));
};
/** Life поправил текст поста, а пост тот же: заряд и бросок остаются за ним. */
export function rekey(i, oldMes) {
    const key = keyOf(i), s = M();
    if (!key) return false;
    let n = 0;
    for (const t of [bareText(oldMes), String(oldMes ?? '')]) {
        const old = `${i}:${hash(t)}`;
        if (old === key) continue;
        for (const map of [s.roll, s.rec, s.seen]) if (map && map[old] !== undefined) { if (map[key] === undefined) map[key] = map[old]; delete map[old]; n++; }
    }
    if (n) saveMeta();
    return n > 0;
}

const DECAY = 10;       // заряд рассеивается: в час истории
const DECAY_POST = 2;   // за пост, если времени нет
function decay(v, t0, t1, i0, i1) {
    if (v <= 0) return 0;
    if (t0 != null && t1 != null) return t1 > t0 ? Math.max(0, v - DECAY * (t1 - t0) / H) : v;
    return i1 > i0 ? Math.max(0, v - DECAY_POST * (i1 - i0)) : v;
}
function events(before = Infinity) {
    const s = M();
    const ev = [];
    for (const [k, r] of Object.entries(s.roll)) { const i = idx(k); if (i < before && live(k)) ev.push({ i, d: Number(r.d) || 0, r, roll: true }); }
    for (const [k, r] of Object.entries(s.rec)) { const i = idx(k); if (i < before && live(k)) ev.push({ i, d: Number(r.d) || 0, r, roll: false }); }
    return ev.sort((a, b) => a.i - b.i || (a.roll ? -1 : 1));
}
function replay(before = Infinity) {
    const s = M();
    const n = chat().length;
    const set = s.set && Number.isFinite(s.set.i) && s.set.i < Math.min(before, n) ? s.set : null;
    let v = set ? Math.max(0, Number(set.v) || 0) : 0;
    let i0 = set ? set.i : -1;
    let t0 = set ? storyAt(set.i) : null;
    for (const e of events(before)) {
        if (set && e.i <= set.i) continue;
        const t = storyAt(e.i);
        v = Math.max(0, Math.min(MAXQ, decay(v, t0, t, i0, e.i) + e.d));
        i0 = e.i;
        if (t != null) t0 = t;
    }
    return { v, i0, t0 };
}
/** Заряд перед постом u (то, что было в теле, когда она пишет). */
export function chargeBefore(u) { const r = replay(u); return Math.round(decay(r.v, r.t0, storyAt(u), r.i0, u)); }
/** Заряд сейчас. */
export function chargeNow() { const r = replay(); return Math.round(decay(r.v, r.t0, storyNow(), r.i0, chat().length - 1)); }
/** Поправить заряд руками: с последнего поста — v. */
export function chargeSet(v) { const s = M(); s.set = { i: chat().length - 1, v: Math.max(0, Math.min(MAXQ, Math.round(Number(v) || 0))) }; saveMeta(); }

/** Следы бросков, что ещё действуют (на момент поста at или сейчас): [{ id, n, mod, h, left (ч) }]. */
export function fxLive(at = null) {
    const n = chat().length;
    const now = at == null ? storyNow() : storyAt(at);
    const nowI = at == null ? n - 1 : at;
    const out = new Map();
    for (const e of events(at == null ? Infinity : at)) {
        if (!e.roll || !Array.isArray(e.r.fx)) continue;
        const t = storyAt(e.i);
        for (const f of e.r.fx) {
            const left = t != null && now != null ? (t + f.h * H - now) / H : (f.h * 2 - (nowI - e.i)) / 2;
            if (left <= 0) continue;
            const was = out.get(f.id);
            if (!was || left > was.left) out.set(f.id, { ...f, left });
        }
    }
    return [...out.values()];
}

// ───────────── бросок ─────────────

function fxFor(eff, res, hit) {
    const out = [];
    const add = (id, h) => out.push({ id, n: D.FX[id].n, mod: D.FX[id].mod, h });
    if (res === 'wild' || (hit && eff >= 4)) add('heat', eff >= 5 ? 6 : 3);
    if (hit && eff >= 3) add('ache', 24);
    if (eff >= 6) add('drain', 12);
    if (res === 'crit' && !hit) add('flow', 2);
    return out;
}
function suggest(name, what, src, outK, u) {
    const s = M();
    const nm = str(name, 40) || str(what, 40);
    if (!nm || techFind(nm)) return;
    let x = s.sugg.find(g => norm(g.name) === norm(nm));
    if (!x) {
        x = { name: nm, can: str(what, 160), lim: '', src: [D.byId(D.SOURCES, src) ? src : 'self'], out: D.byId(D.OUTPUTS, outK) ? outK : 'push', uses: 0, mes: u };
        s.sugg.push(x);
    }
    x.uses = (Number(x.uses) || 0) + 1;
    if (s.sugg.length > 12) s.sugg.splice(0, s.sugg.length - 12);
}

/** Что выйдет, если сейчас (к посту u): приём, ступень, Камни, заряд, поправки к контролю — без броска. */
export function plan(o = {}) {
    const u = Number.isFinite(o.mes) ? o.mes : chat().length - 1;
    const t = techById(o.tech) || techFind(o.tech);
    const lvl = clampLvl(o.lvl ?? (t ? t.lv[0] : 2));
    const st = stonesLive();
    const mode = st?.mode || '';
    const amp = D.STONE_MODE[mode]?.lvl || 0;
    const eff = Math.min(6, lvl + amp);
    const outK = t?.out || (D.byId(D.OUTPUTS, o.out) ? o.out : 'push');
    const src = (o.src && (t ? t.src.includes(o.src) : D.byId(D.SOURCES, o.src))) ? o.src : (t?.src?.[0] || (D.byId(D.SOURCES, o.src) ? o.src : 'self'));
    const body = bodyNow();
    const lim = limitNow();
    const c0 = o.live ? chargeNow() : chargeBefore(u);
    const cost = D.LVL[eff].cost;
    const over = c0 > lim.v || (outK === 'shield' && c0 + cost > lim.v);
    const empty = src === 'self' && c0 < cost;
    const mk = t ? D.masteryOf(t.uses) : 0;
    const fxMod = (o.live ? fxLive() : fxLive(u)).reduce((a, x) => a + (Number(x.mod) || 0), 0);
    const mods = controlMods({ impro: t ? 0 : lvl, mastery: mk, range: !!t && (lvl < t.lv[0] || lvl > t.lv[1]), stones: mode, over, empty, tired: body.tired, hurt: body.hurt, serum: body.serum, fx: fxMod });
    const hot = mode === 'hum' || mode === 'attack' || c0 > lim.v * 0.7;
    return { u, t, lvl, eff, amp, mode, outK, src, body, lim, c0, cost, over, empty, mk, mods, hot };
}
/** Шанс удержать контроль (точно или ярко), %. */
export function chance(mods, lvl) {
    const m = mods.reduce((a, x) => a + x.v, 0);
    const dc = D.DC(lvl);
    let ok = 0;
    for (let n = 1; n <= 20; n++) if (n === 20 || n + m >= dc) ok++;
    return Math.round((ok / 20) * 100);
}
/** Прикидка для экрана: контроль и отдача для приёма на ступени — сейчас. */
export function preview(tech, lvl, src = '') {
    const P = plan({ tech, lvl, src, live: true });
    return { ...P, ctl: chance(P.mods, P.lvl), p: backlashP(P.eff, { over: P.over, stones: P.mode, tired: P.body.tired, out: 'ok', serum: P.body.serum, mastery: P.mk }) };
}

/**
 * Разрешить применение на пост u. o: { tech (id или имя), lvl 1–6, src, out, what, mes: u, armed }.
 * Исход решает код: контроль d20 против сложности ступени, отдача d100 против вероятности. Пишет бросок к посту.
 */
export function resolve(o = {}, rnd = Math.random) {
    const s = M();
    const P = plan(o);
    const { u, t, lvl, eff, amp, mode, outK, src, body, lim, c0, cost, over, mk, mods, hot } = P;
    const nat = d20(rnd);
    const res = control(nat, mods, lvl, { hot });
    const p = backlashP(eff, { over, stones: mode, tired: body.tired, out: res, serum: body.serum, mastery: mk });
    const bl = d100(rnd);
    const hit = bl <= p;
    // заряд: гашение копит, из своего — тратит, извне — проходит насквозь (оседает остаток)
    const d = outK === 'shield' ? cost : src === 'self' ? -Math.min(cost, Math.max(c0, 0)) : Math.round(cost * 0.2);
    const stone = mode ? D.STONES.find(g => g.id === D.STONE_OF[outK]) || null : null;   // отклик Камня — когда Камни в ней
    const rec = {
        at: Date.now(), mes: u, tech: t?.id || '', name: t?.name || str(o.name, 40) || str(o.what, 60) || 'на ходу', what: str(o.what, 90), impro: !t,
        lvl, eff, amp, src, out: outK, res, nat, mods, dc: D.DC(lvl), p, bl, hit, back: hit ? backlashText(eff, res, pregnantNow() ? 4 : 6) : '',
        stones: mode, stone: stone ? stone.id : '', c0, d, lim: lim.v, fx: fxFor(eff, res, hit), armed: !!o.armed,
    };
    rec.c1 = Math.max(0, Math.min(MAXQ, c0 + d));
    if (t) { t.uses = (Number(t.uses) || 0) + 1; t.last = Date.now(); saveCfg(); }
    else suggest(o.name || o.what, o.what, src, outK, u);
    const key = keyOf(u);
    if (key) {
        s.roll[key] = rec;
        s.seen[key] = 1;
        prune();
    }
    saveMeta();
    return rec;
}
function prune() {
    const s = M();
    const keys = Object.keys(s.roll).sort((a, b) => idx(a) - idx(b));
    for (const k of keys.slice(0, Math.max(0, keys.length - 150))) delete s.roll[k];
    const rk = Object.keys(s.rec).sort((a, b) => idx(a) - idx(b));
    for (const k of rk.slice(0, Math.max(0, rk.length - 200))) delete s.rec[k];
    const sk = Object.keys(s.seen).sort((a, b) => idx(a) - idx(b));
    for (const k of sk.slice(0, Math.max(0, sk.length - 80))) delete s.seen[k];
}

/** Бросок к посту u (если пост не меняли). */
export const rollFor = (u) => (u >= 0 ? M().roll[keyOf(u)] || null : null);
/** Живые броски — свежие сверху. */
export function rolls() {
    const s = M();
    return Object.entries(s.roll).filter(([k]) => live(k)).map(([, r]) => r).sort((a, b) => b.mes - a.mes || b.at - a.at);
}

// ───────────── заготовка к посту ─────────────

export function arm(tech, lvl, src = '') { const s = M(); s.armed = { tech, lvl: clampLvl(lvl), src, at: Date.now() }; saveMeta(); }
export function disarm() { const s = M(); s.armed = null; saveMeta(); }
/** Её пост ушёл: заготовка — бросок сразу, к этому посту. */
export function onSent(u) {
    const s = M();
    if (!cfg().on || !hasChat() || u < 0 || !chat()[u]?.is_user) return null;
    const have = rollFor(u);
    if (have || !s.armed) return have || null;
    const a = s.armed;
    s.armed = null;
    return resolve({ tech: a.tech, lvl: a.lvl, src: a.src, mes: u, armed: true });
}

// ───────────── разбор её поста ─────────────

// (\b в JS не видит кириллицу — границы слова вручную)
const POWER_WORDS = /энерги|(?:^|[^а-яё])(?:ток|током|свет|светом|эми|сила|силой|силу|силы)(?![а-яё])|разряд|молни|вспышк|сияни|жар|огон|огн[еяюё]|пламя|пламен|раскал|импульс|поглот|поглощ|впит|трансмут|распыл|щит|толч|волн[аеуыоой]|камн|ладон|заряд|солярис|выброс|искр|плавит|расплав|гаси|гаш|свечени|светящ/i;
export const looksLikePower = (t) => POWER_WORDS.test(String(t || ''));

const pend = new Map();   // key → { done, late, p, res }
function deferred() { let res; const p = new Promise(r => { res = r; }); return { p, res, done: false, late: false, t0: Date.now() }; }
const lifeWait = () => { try { return Math.max(0, Math.min(20, Number(A?.settings?.()?.reply?.wait) || 8)) * 1000; } catch { return 8000; } };

export const JOIN_RULE = (U, list) => `
Ещё power — только если в этом посте ${U} САМА применяет свою силу (поглощает энергию или превращает её во что-то): {"tech":"приём из списка: ${list} — или короткое имя своими словами, если такого нет","lvl":1–6,"src":"${D.SOURCES.map(x => x.id).join('|')}","out":"${D.OUTPUTS.map(x => x.id).join('|')}","what":"что она делает, 3–8 слов"}. Ступени: 1 искра — лампа, телефон, согреть руки; 2 ладонь — толкнуть человека, вспышка, раскалить замок; 3 удар — выбить дверь, остановить пули, ЭМИ на этаж; 4 шторм — распылить машину, щит на группу; 5 предел — обломки хеликерриера, принять взрыв; 6 запредел — энергия Камней. Только думает о силе, вспоминает, силу применяет кто-то другой — "power":null.`;

/** Взять пост и разбор: { key, take(j) } — исход кубика пишется, только если ответ ещё не начали писать. */
function prepare(u) {
    if (!cfg().on || !cfg().detect || !hasChat()) return null;
    const c = chat();
    const m = c[u];
    if (!m?.is_user || !isUserOwner()) return null;
    if (c.slice(u + 1).some(x => x?.is_user)) return null;               // только её последний пост
    const key = keyOf(u);
    const s = M();
    if (!key || s.roll[key] || s.seen[key]) return null;
    if (s.armed) { onSent(u); return null; }                               // заготовка решает сама
    if (!looksLikePower(plain(m.mes))) return null;
    if (pend.has(key) && !pend.get(key).done) return null;
    const cm = ctx().chatMetadata;
    const df = deferred();
    pend.set(key, df);
    const take = (j) => {
        if (df.done) return;
        df.done = true;
        try {
            if (ctx().chatMetadata !== cm || keyOf(u) !== key) return;     // чат сменился или пост поправили
            const ss = M();
            ss.seen[key] = 1;
            const p = j?.power;
            if (df.late || !p || typeof p !== 'object' || (!str(p.what) && !str(p.tech))) { saveMeta(); return; }
            const t = techFind(str(p.tech, 60));
            resolve({ tech: t?.id || '', name: t ? '' : str(p.tech, 40), what: str(p.what, 90) || str(p.tech, 60), lvl: p.lvl, src: str(p.src, 12), out: str(p.out, 12), mes: u });
            try { A?.decorateSoon?.(); } catch { /* */ }
            globalThis.HedyPower?.repaint?.();
        } catch (e) { console.warn('[Сила] разбор', e); } finally { df.res(); }
    };
    return { key, take };
}
/** Для «Не пропусти» в Life: присоединиться к дешёвому запросу разбора её поста. */
export function join(u) {
    try {
        const p = prepare(u);
        if (!p) return null;
        const U = short(owner());
        return { system: JOIN_RULE(U, techs().map(t => t.name).join(' | ')), input: '', tokens: 130, take: p.take };
    } catch (e) { console.warn('[Сила] разбор', e); return null; }
}
/** Свой запрос, если «Не пропусти» выключено (или Life старый). */
export async function detectOwn(u, wait = 8000) {
    const p = prepare(u);
    if (!p) return;
    const U = short(owner());
    const sys = `Ты помощник рассказчика литературной ролевой на русском. Тебе дают пост игрока.${JOIN_RULE(U, techs().map(t => t.name).join(' | '))}\nОтветь только JSON: {"power":…}`;
    let j = null;
    try {
        const ask = A?.askModel ? A.askModel([{ role: 'system', content: sys }, { role: 'user', content: `Игрок пишет за: ${owner()}\n\nПост игрока:\n${plain(chat()[u]?.mes).slice(0, 24000)}` }], 400, 'Сила') : Promise.resolve('');
        const out = await Promise.race([ask, new Promise(r => setTimeout(() => r(null), wait))]);
        if (out) j = A?.extractJson ? A.extractJson(out) : JSON.parse(String(out).slice(String(out).indexOf('{'), String(out).lastIndexOf('}') + 1));
    } catch (e) { console.warn('[Сила] свой разбор', e); }
    p.take(j);
}

// ───────────── перед ответом ─────────────

/** Последний пост игрока, на который сейчас отвечают. */
export function userIndexFor(type) {
    const c = chat();
    const end = type === 'swipe' ? c.length - 2 : c.length - 1;
    for (let i = end; i >= 0; i--) { const m = c[i]; if (!m || m.is_system) continue; return m.is_user ? i : -1; }
    return -1;
}
/** Перехват перед ответом: дождаться разбора (столько же, сколько ждёт Life, от начала разбора), иначе — свой запрос; потом заметка. */
export async function beforeGen(type, o = {}) {
    if (['quiet', 'impersonate'].includes(type)) return;
    if (!cfg().on || !hasChat()) { setNote(''); return; }
    const u = type === 'continue' ? -1 : userIndexFor(type);
    if (u >= 0) {
        const key = keyOf(u);
        const s = M();
        if (s.armed) onSent(u);
        if (!s.roll[key] && !s.seen[key]) {
            const df = pend.get(key);
            if (df && !df.done) {
                const wait = o.wait ?? Math.max(1500, lifeWait() + 1500 - (Date.now() - df.t0));
                await Promise.race([df.p, new Promise(r => setTimeout(r, wait))]);
                if (!df.done) df.late = true;                              // ответ уже пишется — поздний исход не годится
            } else if (!df) await detectOwn(u, o.wait ?? 8000);
        }
    }
    setNote(promptNote(type));
}

// ───────────── заметка модели ─────────────

export function rollLine(r, U = short(owner())) {
    const lv = D.LVL[r.lvl];
    const o = D.byId(D.OUTPUTS, r.out);
    const stone = r.stone ? D.STONES.find(g => g.id === r.stone) : null;
    return `${U} — «${r.name}»${o && norm(o.n) !== norm(r.name) ? ` (${o.n})` : ''}${r.what && r.what !== r.name ? `: ${r.what}` : ''}; ступень ${r.lvl} «${lv.n}»${r.amp ? `, Камни усилили до ${r.eff}` : ''} — ${D.OUT[r.res].n}: ${D.OUT[r.res].t}; ${r.hit ? `отдача: ${r.back}` : 'без отдачи'}${stone ? `; отклик Камня ${stone.g || stone.n}: ${stone.inf.split(';')[r.stones === 'calm' ? 0 : 1]?.trim() || stone.inf}` : ''}`;
}
/** Строка для соседей (Life «Кубики», «Вкус»): исход на её пост u. */
export function lineFor(u) { const r = rollFor(u); return r ? `Сила: ${rollLine(r)}` : ''; }

export function promptNote(type) {
    try {
        const c = cfg();
        if (!c.on || !hasChat() || ['quiet', 'impersonate'].includes(type)) return '';
        let here = [];
        try { here = (A?.worldState?.()?.scene?.characters_present || []).map(canon); } catch { /* */ }
        if (here.length && !here.some(owns)) return '';
        const U = short(owner());
        const r = type === 'continue' ? null : rollFor(userIndexFor(type));
        const q = chargeNow();
        const lim = limitNow();
        const st = stonesLive();
        const fx = fxLive();
        let fight = false;
        try { const f = A?.chatMeta?.()?.fight; fight = !!f?.stage && !['over', 'off', ''].includes(f.stage); } catch { /* */ }
        const out = [];
        if (r || fight || q >= 20 || (st && st.mode !== 'calm') || fx.length) {
            const sm = st ? D.STONE_MODE[st.mode] : null;
            // приёмы с пределами — только когда силу применяют или идёт бой (иначе хватит состояния)
            const first = (t) => String(t || '').split(';')[0].trim().replace(/[,:\s]+$/, '');
            const ts = r || fight ? techs().slice().sort((a, b) => (b.uses || 0) - (a.uses || 0)).slice(0, 6) : [];
            out.push(`[Сила ${U} — трансмутация энергии (механику ведёт расширение «Сила», исходы решает кубик): в теле заряд ${q} из предела ${lim.v} (${lim.n})${q > lim.v ? ' — выше предела: жжёт изнутри, трещины на руках светятся' : q >= lim.v * 0.7 ? ' — много, держать тяжело' : ''}.${sm ? ` Камни ${sm.n}: ${sm.t}.` : ''}${fx.length ? ` Следы: ${fx.map(x => x.n).join('; ')}.` : ''}${ts.length ? ` Выученные приёмы: ${ts.map(t => `${t.name} — ${first(t.can)} (не может: ${first(t.lim)})`).join(' | ')}. Без приёма — на ходу только простое и с риском; сверх этого и сверх предела сила не делает.` : ''}]`);
        }
        if (r) out.push(`[Сила — кубик этого хода (исход уже решён, сыграй ровно его): ${rollLine(r, U)}. После выброса в теле ~${r.c1}.${r.hit ? ` Отдачу решил кубик — это исключение из «не пиши за игрока»: опиши, что видно снаружи (трещины, кровь, как её шатнуло), но не её слова, решения и мысли.` : ''} Чем кончилось для других — по сцене, без новых сил и ран сверх этого.]`);
        return out.join('\n');
    } catch (e) { console.warn('[Сила] заметка', e); return ''; }
}
export const NOTE_KEY = 'hpower';
let lastNote = null;
export function setNote(text) {
    if (text === lastNote) return;
    lastNote = text;
    try { const c = ctx(); c.setExtensionPrompt?.(NOTE_KEY, text || '', c.extension_prompt_types?.IN_CHAT ?? 1, 0, false, c.extension_prompt_roles?.SYSTEM ?? 0); } catch (e) { console.warn('[Сила] заметка', e); }
}

// ───────────── щит в бою (Life «Кубики» спрашивает, пока решает обмен) ─────────────

const GUARD_W = new Set(['gun', 'boom', 'energy']);
const GUARD_CUT = { crit: 4, over: 4, ok: 3, under: 1, wild: 0 };
/** Её «Гашение» на этот ход: насколько срезать попадание энергией, пулей, взрывом. → { cut, t } или null. */
export function guard(u, w) {
    try {
        if (!cfg().on || !GUARD_W.has(w)) return null;
        const r = rollFor(u);
        if (!r || r.out !== 'shield') return null;
        const cut = GUARD_CUT[r.res] || 0;
        return cut ? { cut, t: cut >= 3 ? 'погасила — ушло в неё' : 'часть погасила' } : null;
    } catch { return null; }
}

// ───────────── Летописец: энергия по ответам ─────────────

export function chronHook(i) {
    if (!cfg().on || !cfg().chron || !hasChat()) return null;
    const U = short(owner());
    const u = (() => { const c = chat(); for (let j = i - 1; j >= 0; j--) { if (!c[j] || c[j].is_system) continue; return c[j].is_user ? j : -1; } return -1; })();
    const r = u >= 0 ? rollFor(u) : null;
    return {
        key: '"hpower": null',
        rule: `
hpower — энергия в теле ${U} по ЭТОМУ посту, если она изменилась помимо броска «Силы» (бросок уже учтён кодом): {"absorb":0–60 (сколько вошло в неё: удар током, взрыв рядом, выстрел энергией, всплеск Камней, подзарядилась от сети),"release":0–60 (сколько выпустила сверх броска),"why":"коротко"}. Ничего такого — null.`,
        tokens: 70,
        input: `СИЛА ${U}: заряд ${chargeNow()} из ${limitNow().v}; бросок этого хода: ${r ? rollLine(r, U) : 'нет'}.`,
    };
}
/** После ответа: принятое и выпущенное сверх броска — запись к посту (свайп её не удвоит). */
export function afterPost(i, j, m) {
    if (!cfg().on || !cfg().chron) return [];
    const s = M();
    const key = `${i}:${hash(bareText((m || chat()[i])?.mes))}`;
    for (const k of Object.keys(s.rec)) if (k !== key && idx(k) === i && live(k)) delete s.rec[k];   // та же запись под прежним ключом — не считать дважды
    const h = j?.hpower;
    const abs = Math.max(0, Math.min(60, Math.round(Number(h?.absorb) || 0)));
    const rel = Math.max(0, Math.min(60, Math.round(Number(h?.release) || 0)));
    if (!abs && !rel) { if (s.rec[key]) { delete s.rec[key]; saveMeta(); } return []; }
    s.rec[key] = { d: abs - rel, abs, rel, why: str(h?.why, 80), at: Date.now() };
    prune();
    saveMeta();
    return [`заряд ${abs ? `+${abs}` : ''}${abs && rel ? ' / ' : ''}${rel ? `−${rel}` : ''}${str(h?.why, 40) ? ` — ${str(h.why, 40)}` : ''}`];
}

// ───────────── приёмы: выучить, править ─────────────

export function learn(sg) {
    const c = cfg();
    const id = `t${Date.now().toString(36)}`;
    c.techs.push({ id, name: sg.name, src: sg.src?.length ? [...sg.src] : ['self'], out: sg.out || 'push', lv: [1, 3], uses: Number(sg.uses) || 0, can: sg.can || '', lim: sg.lim || '', note: sg.mes != null ? `придумала в истории, пост #${sg.mes}` : 'своё' });
    const s = M();
    s.sugg = s.sugg.filter(x => x !== sg && norm(x.name) !== norm(sg.name));
    saveCfg(); saveMeta();
    return id;
}
export function techSave(id, f) {
    const c = cfg();
    let t = techById(id);
    if (!t) { t = { id: `t${Date.now().toString(36)}`, uses: 0, src: ['self'], out: 'push', lv: [1, 3], can: '', lim: '', name: '' }; c.techs.push(t); }
    const src = (Array.isArray(f.src) ? f.src : String(f.src || '').split(',')).map(x => String(x).trim()).filter(x => D.byId(D.SOURCES, x)).slice(0, 8);
    Object.assign(t, {
        name: str(f.name, 40) || t.name || 'Приём', can: str(f.can, 220), lim: str(f.lim, 220), note: str(f.note, 200),
        out: D.byId(D.OUTPUTS, f.out) ? f.out : t.out,
        src: src.length ? src : (t.src?.length ? t.src : ['self']),
        lv: [clampLvl(f.lv0 ?? t.lv[0]), clampLvl(f.lv1 ?? t.lv[1])].sort((a, b) => a - b),
    });
    saveCfg();
    return t.id;
}
export function techDel(id) { const c = cfg(); c.techs = c.techs.filter(t => t.id !== id); saveCfg(); }
export function techsReset() { const c = cfg(); const mine = c.techs.filter(t => !D.SEED.some(x => x.id === t.id)); c.techs = [...D.SEED.map(t => ({ ...t, src: [...t.src], lv: [...t.lv] })), ...mine]; saveCfg(); }
