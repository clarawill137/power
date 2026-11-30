// ✦ Сила — экран «Солярис»: ядро (заряд к пределу, Камни кольцом), руки с трещинами, следы, заготовка приёма
// к посту с прикидкой шанса, гримуар выученных приёмов, Камни (состояние из Life и влияние), журнал бросков.
// Снаружи: солнце у поля ввода, чип броска под её постом (виден после ответа), строка в «Сцене» и трекер Life.

import * as C from './core.js';
import * as D from './data.js';

const esc = (v) => C.esc(v);
const ui = { tab: 'now', modal: null, pick: { tech: '', lvl: 2, src: '' }, peek: new Set() };
const TABS = [['now', 'Сейчас', 'sun'], ['techs', 'Приёмы', 'book'], ['stones', 'Камни', 'gem'], ['log', 'Журнал', 'list'], ['set', 'Настройки', 'gear']];

const ICO = {
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M4.6 4.6l1.9 1.9M17.5 17.5l1.9 1.9M2.5 12h2.6M18.9 12h2.6M4.6 19.4l1.9-1.9M17.5 6.5l1.9-1.9"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h7M9 11.5h5"/>',
    gem: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 18 3-18"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1.2"/><circle cx="3.5" cy="12" r="1.2"/><circle cx="3.5" cy="18" r="1.2"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
};
const ic = (k, cls = '') => `<svg viewBox="0 0 24 24" class="hp-i ${cls}" aria-hidden="true">${ICO[k] || ''}</svg>`;
export const SUN = `<svg viewBox="0 0 24 24" class="hp-sun" aria-hidden="true">${ICO.sun}</svg>`;

function skin() {
    const y = C.storyYear();
    if (y && y < 1960) return 'sepia';
    if (y && y < 2023) return 'steel';
    return 'solar';
}
function host() {
    let d = document.getElementById('hp-dialog');
    if (d) return d;
    d = document.createElement('dialog');
    d.id = 'hp-dialog';
    d.innerHTML = '<div id="hp-app" class="hp"><header class="hp-top"></header><main class="hp-main"></main><nav class="hp-tabs"></nav><div class="hp-modal" hidden></div></div>';
    document.body.append(d);
    d.addEventListener('click', onClick);
    d.addEventListener('change', onChange);
    d.addEventListener('cancel', (e) => { e.preventDefault(); if (ui.modal) { ui.modal = null; paintModal(); } else close(); });
    return d;
}
export const isOpen = () => !!document.getElementById('hp-dialog')?.open;
export function open(tab = null) {
    if (!C.hasChat()) { C.toast('info', 'Сначала открой чат'); return; }
    if (tab && TABS.some(t => t[0] === tab)) ui.tab = tab;
    ui.modal = null;
    ui.fresh = true;
    const d = host();
    render();
    if (!d.open) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
    const app = d.querySelector('#hp-app');
    app.classList.remove('on');
    requestAnimationFrame(() => requestAnimationFrame(() => app.classList.add('on')));
}
export function close() {
    const d = document.getElementById('hp-dialog');
    if (!d) return;
    d.querySelector('#hp-app')?.classList.remove('on');
    setTimeout(() => { if (d.open) d.close(); else d.removeAttribute('open'); }, 180);
}
let rt = 0;
export function renderSoon() { clearTimeout(rt); rt = setTimeout(() => { if (isOpen()) render(); paintBtn(); paintChips(); }, 120); }

// ───────────── картинки ─────────────

/** Ядро: кольцо из шести Камней, дуга заряда (метка предела на ⅔ круга, за ней — красная зона), солнце внутри. */
function coreSvg(q, lim, st, last, sev) {
    const R = 104, L = 2 * Math.PI * R;
    const full = lim.v * 1.5;
    const f = Math.max(0, Math.min(1, q / full));
    const over = q > lim.v;
    const mode = st?.mode || '';
    const glow = mode === 'attack' ? 1 : mode === 'hum' ? 0.75 : st ? 0.4 : 0.12;
    const lit = last ? D.STONE_OF[last.out] : '';
    const ang = (k) => -Math.PI / 2 + (k * Math.PI) / 3;
    // 0.1.2: в эпохе без Камней (всё, кроме основной ролки) кольца Камней нет вовсе
    const gems = !C.stonesEra() ? '' : D.STONES.map((g, k) => {
        const x = 150 + Math.cos(ang(k)) * 133, y = 150 + Math.sin(ang(k)) * 133;
        const on = lit === g.id && !!st;
        return `<g class="hp-gem${on ? ' on' : ''}${st ? '' : ' off'}" style="--c:${g.c};--g:${on ? 1 : glow}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" class="halo"/><path d="M${x.toFixed(1)} ${(y - 10).toFixed(1)} l8 10 l-8 10 l-8 -10 Z" class="gem"/><title>${esc(g.n)}</title></g>`;
    }).join('');
    const tick = (() => { const a = -Math.PI / 2 + (2 / 3) * 2 * Math.PI; const x1 = 150 + Math.cos(a) * (R - 13), y1 = 150 + Math.sin(a) * (R - 13), x2 = 150 + Math.cos(a) * (R + 13), y2 = 150 + Math.sin(a) * (R + 13); return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="hp-lim"/>`; })();
    const red = `<circle cx="150" cy="150" r="${R}" class="hp-red" stroke-dasharray="${(L / 3).toFixed(1)} ${L.toFixed(1)}" stroke-dashoffset="${(-(2 / 3) * L).toFixed(1)}" transform="rotate(-90 150 150)"/>`;
    const k = Math.max(sev / 5, over ? Math.min(1, (q - lim.v) / (lim.v * 0.4) + 0.4) : 0);
    const cracks = k > 0 ? `<g class="hp-cracks" style="--k:${k.toFixed(2)}"><path d="M150 150 L130 122 L124 100 M130 122 L108 116"/><path d="M150 150 L176 128 L188 104 M176 128 L200 134"/><path d="M150 150 L158 182 L150 206 M158 182 L180 192"/><path d="M150 150 L120 168 L98 166"/></g>` : '';
    const rays = Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; const r1 = 58 + f * 24, r2 = 70 + f * 34; return `<line x1="${(150 + Math.cos(a) * r1).toFixed(1)}" y1="${(150 + Math.sin(a) * r1).toFixed(1)}" x2="${(150 + Math.cos(a) * r2).toFixed(1)}" y2="${(150 + Math.sin(a) * r2).toFixed(1)}"/>`; }).join('');
    return `<svg viewBox="0 0 300 300" class="hp-core${over ? ' over' : ''} m-${mode || 'none'}" style="--f:${f.toFixed(3)}" role="img" aria-label="Заряд ${q} из ${lim.v}">
        <defs>
            <radialGradient id="hpSunG" cx="50%" cy="46%" r="54%"><stop offset="0%" stop-color="#fffdf3"/><stop offset="34%" stop-color="var(--sun1)"/><stop offset="72%" stop-color="var(--sun2)" stop-opacity=".85"/><stop offset="100%" stop-color="var(--sun2)" stop-opacity="0"/></radialGradient>
            <linearGradient id="hpArcG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="var(--acc)"/><stop offset="100%" stop-color="var(--acc2)"/></linearGradient>
        </defs>
        <circle cx="150" cy="150" r="133" class="hp-ring"/>
        ${gems}
        <circle cx="150" cy="150" r="${R}" class="hp-track"/>
        ${red}
        <circle cx="150" cy="150" r="${R}" class="hp-arc" stroke-dasharray="${(f * L).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 150 150)"/>
        ${tick}
        <g class="hp-rays">${rays}</g>
        <circle cx="150" cy="150" r="${(40 + f * 30).toFixed(1)}" fill="url(#hpSunG)" class="hp-heart"/>
        ${cracks}
    </svg>`;
}

const HAND = 'M30 140 L30 112 C 24 104, 22 92, 22 80 L 8 62 C 4 57, 9 50, 15 54 L 24 64 L 24 26 C 24 19, 34 19, 34 26 L 35 52 L 37 16 C 37 9, 47 9, 47 16 L 48 50 L 51 20 C 51 13, 61 13, 61 20 L 60 52 L 64 32 C 65 25, 75 26, 74 33 L 70 70 C 70 90, 72 104, 70 112 L 70 140 L 68 180 L 32 180 Z';
const CRACKS = [
    ['M29 24 l2 8 l-2 6', 'M42 14 l-1 9 l3 5', 'M56 18 l1 8 l-3 6'],
    ['M30 40 l3 10 l-3 8', 'M43 30 l-2 12 l4 8', 'M56 34 l2 10 l-4 9', 'M69 36 l-2 9'],
    ['M34 62 l6 10 l-2 9 l7 6', 'M56 62 l-5 11 l4 8', 'M14 58 l6 6'],
    ['M44 92 l-4 12 l6 10 l-3 12', 'M58 94 l3 10 l-5 12'],
    ['M46 140 l-3 14 l5 12 l-2 12', 'M55 146 l4 12 l-4 14'],
];
/** Руки: трещины проступают по тяжести свежей отдачи (и по ранам из Life). */
function handsSvg(sev) {
    const k = Math.max(0, Math.min(5, sev));
    const cr = CRACKS.slice(0, k).flat().map(d => `<path d="${d}"/>`).join('');
    const one = `<path class="hp-arm" d="${HAND}"/><g class="hp-hcr">${cr}</g>`;
    return `<svg viewBox="0 0 200 184" class="hp-hands s-${k}" role="img" aria-label="Руки"><g transform="translate(4 2)">${one}</g><g transform="translate(196 2) scale(-1 1)">${one}</g></svg>`;
}

// ───────────── экран ─────────────

export function render() {
    const app = document.getElementById('hp-app');
    if (!app) return;
    const lim = C.limitNow();
    app.className = `hp skin-${skin()}${C.cfg().fx ? '' : ' nofx'}${app.classList.contains('on') ? ' on' : ''}`;
    const y = C.storyYear();
    // 0.1.2: имени «Солярис» до весны 2014-го нет (сороковые, Гидра) — тогда экран просто «Сила»
    const brand = y && y < 2014 ? 'СИЛА' : 'СОЛЯРИС';
    app.querySelector('.hp-top').innerHTML = `<div class="hp-brand">${SUN}<div><b>${brand}</b><small>${esc(C.short(C.owner()))} · ${esc(lim.n)}${y ? ` · ${y}` : ''}</small></div></div><button class="hp-x" data-hp="close" aria-label="Закрыть">${ic('x')}</button>`;
    const sg = C.M().sugg.length;
    // 0.1.2: вне эпохи Камней вкладки «Камни» нет
    if (ui.tab === 'stones' && !C.stonesEra()) ui.tab = 'now';
    app.querySelector('.hp-tabs').innerHTML = TABS.filter(([k]) => k !== 'stones' || C.stonesEra()).map(([k, l, i]) => `<button class="${ui.tab === k ? 'on' : ''}" data-hp="tab" data-v="${k}">${ic(i)}<span>${l}</span>${k === 'techs' && sg ? `<i>${sg}</i>` : ''}</button>`).join('');
    const main = app.querySelector('.hp-main');
    const top = ui.fresh ? 0 : main.scrollTop;
    ui.fresh = false;
    try {
        main.innerHTML = ui.tab === 'techs' ? techsHtml() : ui.tab === 'stones' ? stonesHtml() : ui.tab === 'log' ? logHtml() : ui.tab === 'set' ? setHtml() : nowHtml();
    } catch (e) { console.warn('[Сила] экран', e); main.innerHTML = `<p class="hp-empty">Не нарисовалось: ${esc(e?.message || e)}</p>`; }
    main.scrollTop = top;
    paintModal();
}

function freshSev() {
    const now = C.storyNow();
    const n = C.chat().length;
    let sev = 0;
    for (const r of C.rolls().slice(0, 12)) {
        if (!r.hit) continue;
        const t = C.storyAt(r.mes);
        const fresh = t != null && now != null ? now - t < 72 * C.H : n - 1 - r.mes < 30;
        if (fresh) sev = Math.max(sev, Math.min(5, r.eff + (r.res === 'wild' ? 1 : 0) - 1));
    }
    const hurt = C.bodyNow().hurt || 0;
    return Math.max(sev, hurt >= 3 ? 2 : hurt >= 2 ? 1 : 0);
}
const stateWord = (q, lim) => (q > lim.v ? 'выше предела — жжёт изнутри' : q >= lim.v * 0.7 ? 'много — держать тяжело' : q >= lim.v * 0.3 ? 'держит ровно' : q > 0 ? 'почти пусто' : 'пусто');

function nowHtml() {
    const s = C.M();
    const q = C.chargeNow();
    const lim = C.limitNow();
    const st = C.stonesLive();
    const fx = C.fxLive();
    const rs = C.rolls();
    const last = rs[0] || null;
    const sev = freshSev();
    const sm = st ? D.STONE_MODE[st.mode] : null;
    const ts = C.techs().slice().sort((a, b) => (b.uses || 0) - (a.uses || 0));
    if (!C.techById(ui.pick.tech) && ts[0]) ui.pick.tech = ts[0].id;
    const pt = C.techById(ui.pick.tech);
    const pv = pt ? C.preview(pt.id, ui.pick.lvl, ui.pick.src) : null;
    const armed = s.armed ? C.techById(s.armed.tech) : null;
    const body = C.bodyNow();
    return `<section class="hp-hero">
        <div class="hp-core-w">${coreSvg(q, lim, st, last, sev)}<div class="hp-core-t"><b>${q}</b><small>из ${lim.v}</small></div></div>
        <div class="hp-adj"><button data-hp="q-" aria-label="Меньше">${ic('minus')}</button><span>${esc(stateWord(q, lim))}</span><button data-hp="q+" aria-label="Больше">${ic('plus')}</button></div>
        <div class="hp-kvs">
            <div><span>Предел тела</span><b>${lim.v}</b><small>${esc(lim.n)}</small></div>
            <div><span>Камни</span><b class="${st ? `m-${st.mode}` : ''}">${sm ? esc(sm.n) : '—'}</b><small>${sm ? esc(sm.t.split(' — ')[0]) : C.stonesEra() ? 'не в ней' : 'не в этой эпохе'}</small></div>
            <div><span>Тело</span><b>${body.hurt >= 2 ? 'ранена' : body.tired ? 'вымотана' : 'в порядке'}</b><small>${body.serum ? 'сыворотка действует' : `раны ${body.hurt || 0}/4`}</small></div>
        </div>
    </section>
    <section class="hp-card hp-body">
        <div class="hp-hands-w">${handsSvg(sev)}</div>
        <div class="hp-body-t"><h4>Руки и следы</h4>
            ${fx.length ? `<ul class="hp-fx">${fx.map(x => `<li class="${x.mod > 0 ? 'good' : ''}"><b>${esc(x.n)}</b><small>контроль ${x.mod > 0 ? '+' : ''}${x.mod} · ещё ~${Math.max(1, Math.round(x.left))} ч</small></li>`).join('')}</ul>` : '<p class="hp-dim">Свежей отдачи нет — руки чистые.</p>'}
            <p class="hp-dim">Трещины — по свежей отдаче и ранам из Life; раны после ответа записывает Летописец в «Травмы».</p>
        </div>
    </section>
    <section class="hp-card hp-cast">
        <h4>Заготовить к посту</h4>
        ${armed ? `<div class="hp-armed">${SUN}<span><b>«${esc(armed.name)}»</b> · ступень ${s.armed.lvl} — бросится, когда уйдёт твой пост</span><button data-hp="disarm">снять</button></div>` : ''}
        <div class="hp-chips">${ts.map(t => `<button class="${ui.pick.tech === t.id ? 'on' : ''}" data-hp="pick" data-v="${t.id}">${esc(t.name)}<i class="hp-dots">${'●'.repeat(D.masteryOf(t.uses) + 1)}</i></button>`).join('')}</div>
        ${pt ? `<p class="hp-can">${esc(pt.can)}<br><span class="hp-dim"><b>Не может:</b> ${esc(pt.lim)}</span></p>` : ''}
        <div class="hp-lvls">${D.LVL.slice(1).map((l, k) => `<button class="${ui.pick.lvl === k + 1 ? 'on' : ''}${pt && (k + 1 < pt.lv[0] || k + 1 > pt.lv[1]) ? ' far' : ''}" data-hp="lvl" data-v="${k + 1}"><b>${k + 1}</b><small>${esc(l.n)}</small></button>`).join('')}</div>
        <p class="hp-dim hp-lv-ex">${esc(D.LVL[ui.pick.lvl].ex)}</p>
        ${pv ? `<div class="hp-odds">
            <div><span>контроль</span><b>${pv.ctl}%</b><i class="hp-bar"><i style="width:${pv.ctl}%"></i></i></div>
            <div class="bad"><span>отдача</span><b>${pv.p}%</b><i class="hp-bar"><i style="width:${pv.p}%"></i></i></div>
            <small>${pv.mods.map(m => `${esc(m.t)} ${m.v > 0 ? '+' : ''}${m.v}`).join(' · ')}${pv.amp ? ` · Камни: выйдет на ступень ${pv.eff}` : ''} · цена ${pv.cost}</small>
        </div>` : ''}
        ${pt && pt.src.length > 1 ? `<div class="hp-src">${pt.src.map(id => { const x = D.byId(D.SOURCES, id); return x ? `<button class="${(ui.pick.src || pt.src[0]) === id ? 'on' : ''}" data-hp="src" data-v="${id}" title="${esc(x.hint)}">${x.ico} ${esc(x.n)}</button>` : ''; }).join('')}</div>` : ''}
        <button class="hp-go" data-hp="arm">${SUN}<span>Заготовить к посту</span></button>
        <p class="hp-dim">Можно и без заготовки: напиши в посте, что она делает силой, — «Не пропусти» в Life заметит, и кубик бросится сам.</p>
    </section>
    ${last ? `<section class="hp-card"><h4>Последний бросок</h4>${rollCard(last, true)}</section>` : ''}`;
}

function rollCard(r, big = false) {
    const o = D.OUT[r.res] || D.OUT.ok;
    const out = D.byId(D.OUTPUTS, r.out);
    const mods = (r.mods || []).map(m => `${esc(m.t)} ${m.v > 0 ? '+' : ''}${m.v}`).join(' · ');
    const stone = r.stone ? D.STONES.find(g => g.id === r.stone) : null;
    return `<div class="hp-roll o-${r.res}${r.hit ? ' hit' : ''}">
        <div class="hp-roll-h"><b>«${esc(r.name)}»</b><span>${out ? `${out.ico} ${esc(out.n)} · ` : ''}ступень ${r.lvl}${r.amp ? `→${r.eff}` : ''} · пост #${r.mes}${r.armed ? ' · заготовка' : ''}</span></div>
        ${r.what && r.what !== r.name ? `<p class="hp-dim">${esc(r.what)}</p>` : ''}
        <div class="hp-dice"><span class="d20">${r.nat}</span><span class="vs">против ${r.dc}</span><b>${esc(o.n)}</b></div>
        ${big ? `<p>${esc(o.t)}</p>` : ''}
        <div class="hp-bl">${r.hit ? `<b>отдача</b> — ${esc(r.back)}` : 'без отдачи'} <small>(${r.p}% · выпало ${r.bl})</small></div>
        <div class="hp-q"><span>заряд ${r.c0} → ${r.c1}</span>${stone ? `<span style="--c:${stone.c}" class="hp-st">◆ ${esc(stone.n)}</span>` : ''}</div>
        ${big && mods ? `<small class="hp-dim">${mods}</small>` : ''}
    </div>`;
}

function techsHtml() {
    const s = C.M();
    const sugg = s.sugg.length ? `<section class="hp-card hp-sugg"><h4>Придумала в истории — выучить?</h4>${s.sugg.map((x, k) => `<div class="hp-sg"><div><b>«${esc(x.name)}»</b><small>${esc(x.can)}${x.uses > 1 ? ` · было ${x.uses} раза` : ''}${x.mes != null ? ` · пост #${x.mes}` : ''}</small></div><span><button class="hp-mini on" data-hp="learn" data-v="${k}">выучить</button><button class="hp-mini" data-hp="nolearn" data-v="${k}">нет</button></span></div>`).join('')}</section>` : '';
    const card = (t) => {
        const mk = D.masteryOf(t.uses);
        const out = D.byId(D.OUTPUTS, t.out);
        const next = D.MASTERY[mk + 1];
        return `<article class="hp-tech">
            <header><b>${esc(t.name)}</b>${t.lore ? '<i class="hp-lore">лор</i>' : ''}<button class="hp-ed" data-hp="tedit" data-v="${t.id}" aria-label="Править">${ic('edit')}</button></header>
            <div class="hp-flow">${t.src.map(id => { const x = D.byId(D.SOURCES, id); return x ? `<span title="${esc(x.n)}">${x.ico}</span>` : ''; }).join('')}<em>→</em><span title="${esc(out?.n || '')}">${out?.ico || ''}</span><small>${esc(out?.n || '')} · ступени ${t.lv[0]}–${t.lv[1]}</small></div>
            <div class="hp-pips">${D.MASTERY.map((m, k) => `<i class="${k <= mk ? 'on' : ''}"></i>`).join('')}<small>${esc(D.MASTERY[mk].n)} (${D.MASTERY[mk].mod > 0 ? '+' : ''}${D.MASTERY[mk].mod}) · ${t.uses || 0} раз${next ? ` · до «${esc(next.n)}» ${next.at - (t.uses || 0)}` : ''}</small></div>
            <p>${esc(t.can)}</p>
            <p class="hp-lim"><b>Не может:</b> ${esc(t.lim)}</p>
            ${t.note ? `<p class="hp-dim">${esc(t.note)}</p>` : ''}
        </article>`;
    };
    return `${sugg}<p class="hp-dim hp-pad">Мастерство растёт с каждым применением по кубику; без приёма — импровизация: контроль хуже, и в «выучить» попадёт то, что она придумала.</p>
    <div class="hp-techs">${C.techs().map(card).join('')}</div>
    <div class="hp-acts"><button class="hp-go ghost" data-hp="tedit" data-v="">${ic('plus')}<span>Новый приём</span></button><button class="hp-go ghost" data-hp="treset"><span>Вернуть стартовые</span></button></div>`;
}

function stonesHtml() {
    const st = C.stonesLive();
    const sm = st ? D.STONE_MODE[st.mode] : null;
    const y = C.storyYear();
    const head = st
        ? `<div class="hp-st-h m-${st.mode}"><b>${esc(sm.n)}</b><span>${esc(sm.t)}</span>
            <div class="hp-st-g"><i style="width:${Math.round(Number(st.lvl) || 0)}%"></i><em style="left:35%"></em><em style="left:70%"></em></div>
            <small>Контроль ${sm.ctl > 0 ? '+' : ''}${sm.ctl}${sm.lvl ? ` · выброс на ступень сильнее задуманного` : ''}${st.mode === 'attack' ? ' · отдача +25%' : st.mode === 'hum' ? ' · отдача +8%' : ''}${st.pend ? ' · приступ — сыграй его' : ''}</small></div>`
        : `<p class="hp-empty">${y && y < (Number(C.cfg().stonesFrom) || 2023) ? `В ${y}-м Камней в ней ещё нет — они придут после Финала.` : !C.stonesEra() ? 'В этой эпохе Камней в ней нет — они только в основной ролке.' : 'Камни в Life выключены или не знают, чьи они (Life → Психика → Камни).'}</p>`;
    return `<section class="hp-card hp-stones">${head}
        <div class="hp-st-list">${D.STONES.map(g => { const outs = Object.entries(D.STONE_OF).filter(([, v]) => v === g.id).map(([k]) => D.byId(D.OUTPUTS, k)?.n).filter(Boolean); return `<div class="hp-st-i" style="--c:${g.c}"><i></i><div><b>${esc(g.n)}</b><small>${esc(g.inf)}</small>${outs.length ? `<em>откликается на: ${esc(outs.join(', '))}</em>` : ''}</div></div>`; }).join('')}</div>
        <p class="hp-dim">Состояние Камней ведёт Life по времени истории: к норме за сутки, сила и стресс разгоняют, покой гасит. Здесь — как оно влияет на силу: контроль, отдача, мощь сверх задуманного и отклик Камня в броске.</p>
    </section>`;
}

function logHtml() {
    const l = C.rolls();
    if (!l.length) return '<p class="hp-empty">Бросков ещё не было. Заготовь приём или напиши в посте, что она делает силой.</p>';
    const n = l.length, hits = l.filter(r => r.hit).length, wild = l.filter(r => r.res === 'wild').length;
    return `<div class="hp-sum"><span><b>${n}</b> бросков</span><span><b>${hits}</b> с отдачей</span><span><b>${wild}</b> срывов</span></div><div class="hp-log">${l.map(r => rollCard(r)).join('')}</div>`;
}

function setHtml() {
    const c = C.cfg();
    const chk = (k, label, v = !!c[k]) => `<label class="hp-sw"><input type="checkbox" data-hpc="${k}" ${v ? 'checked' : ''}><span></span><em>${label}</em></label>`;
    return `<section class="hp-card hp-set">
        ${chk('on', 'Сила включена')}
        ${chk('detect', 'Замечать силу в моих постах (тем же запросом «Не пропусти» в Life)')}
        ${chk('chron', 'Летописец считает заряд по ответам (принятое и выпущенное сверх броска)')}
        ${chk('btn', 'Солнце у поля ввода')}
        ${chk('show', 'Исход под моим постом — только после ответа (сюрприз)', c.show !== 'now')}
        ${chk('fx', 'Анимации')}
        <label class="hp-f"><span>Чья сила</span><input type="text" data-hpc="who" value="${esc(c.who)}" placeholder="${esc(C.owner())}"></label>
        <h4>Предел тела по эпохам</h4>
        ${Object.entries(D.LIMITS).map(([k, x]) => `<label class="hp-f"><span>${esc(x.n)}</span><input type="number" min="20" max="200" data-hpl="${k}" value="${Number(c.limits[k]) || x.v}"></label>`).join('')}
        <div class="hp-row"><label class="hp-f"><span>Сыворотка — с года</span><input type="number" data-hpc="serumFrom" value="${Number(c.serumFrom) || 2023}"></label><label class="hp-f"><span>Камни в ней — с года</span><input type="number" data-hpc="stonesFrom" value="${Number(c.stonesFrom) || 2023}"></label></div>
        <p class="hp-dim">Пределы — заготовка по лорбуку, поправь под свой канон. Беременность кубик не трогает: пока она есть, отдача не тяжелее «шторма».</p>
        <button class="hp-go ghost" data-hp="charge0"><span>Обнулить заряд в этом чате</span></button>
    </section>`;
}

// ───────────── правка приёма ─────────────

function paintModal() {
    const box = document.querySelector('#hp-app .hp-modal');
    if (!box) return;
    if (!ui.modal) { box.hidden = true; box.innerHTML = ''; return; }
    const t = ui.modal.id ? C.techById(ui.modal.id) : null;
    const f = t || { name: '', can: '', lim: '', note: '', out: 'push', src: ['self'], lv: [1, 3] };
    box.hidden = false;
    box.innerHTML = `<div class="hp-sheet">
        <h4>${t ? 'Приём' : 'Новый приём'}</h4>
        <label class="hp-f"><span>Название</span><input data-tf="name" value="${esc(f.name)}"></label>
        <label class="hp-f"><span>Что делает</span><textarea data-tf="can" rows="2">${esc(f.can)}</textarea></label>
        <label class="hp-f"><span>Чего не может</span><textarea data-tf="lim" rows="2">${esc(f.lim)}</textarea></label>
        <div class="hp-f"><span>Откуда энергия</span><div class="hp-ticks">${D.SOURCES.map(x => `<label><input type="checkbox" data-tsrc="${x.id}" ${f.src.includes(x.id) ? 'checked' : ''}><span>${x.ico} ${esc(x.n)}</span></label>`).join('')}</div></div>
        <label class="hp-f"><span>Во что</span><select data-tf="out">${D.OUTPUTS.map(x => `<option value="${x.id}" ${f.out === x.id ? 'selected' : ''}>${x.ico} ${esc(x.n)}</option>`).join('')}</select></label>
        <div class="hp-row"><label class="hp-f"><span>Ступени от</span><input type="number" min="1" max="6" data-tf="lv0" value="${f.lv[0]}"></label><label class="hp-f"><span>до</span><input type="number" min="1" max="6" data-tf="lv1" value="${f.lv[1]}"></label></div>
        <label class="hp-f"><span>Заметка</span><input data-tf="note" value="${esc(f.note || '')}"></label>
        <div class="hp-acts"><button class="hp-go" data-hp="tsave"><span>Сохранить</span></button>${t ? '<button class="hp-go ghost danger" data-hp="tdel"><span>Удалить</span></button>' : ''}<button class="hp-go ghost" data-hp="mclose"><span>Отмена</span></button></div>
    </div>`;
}

// ───────────── клики ─────────────

function onClick(e) {
    const b = e.target.closest?.('[data-hp]');
    if (!b) { if (e.target.id === 'hp-dialog') close(); else if (e.target.classList?.contains('hp-modal')) { ui.modal = null; paintModal(); } return; }
    e.preventDefault();
    const a = b.dataset.hp, v = b.dataset.v;
    const s = C.M();
    switch (a) {
        case 'close': close(); return;
        case 'tab': ui.fresh = ui.tab !== v; ui.tab = v; break;
        case 'pick': { ui.pick.tech = v; ui.pick.src = ''; const t = C.techById(v); if (t && (ui.pick.lvl < t.lv[0] || ui.pick.lvl > t.lv[1])) ui.pick.lvl = t.lv[0]; break; }
        case 'lvl': ui.pick.lvl = Number(v) || 2; break;
        case 'src': ui.pick.src = v; break;
        case 'arm': {
            const t = C.techById(ui.pick.tech);
            if (!t) return;
            C.arm(t.id, ui.pick.lvl, ui.pick.src || t.src[0]);
            C.toast('success', `«${esc(t.name)}», ступень ${ui.pick.lvl} — уйдёт с твоим постом`);
            paintBtn();
            break;
        }
        case 'disarm': C.disarm(); paintBtn(); break;
        case 'q-': case 'q+': C.chargeSet(C.chargeNow() + (a === 'q+' ? 10 : -10)); break;
        case 'learn': { const sg = s.sugg[Number(v)]; if (sg) { C.learn(sg); C.toast('success', `Выучен приём «${esc(sg.name)}»`); } break; }
        case 'nolearn': s.sugg.splice(Number(v), 1); C.saveMeta(); break;
        case 'tedit': ui.modal = { id: v || '' }; paintModal(); return;
        case 'mclose': ui.modal = null; paintModal(); return;
        case 'tsave': {
            const box = document.querySelector('#hp-app .hp-modal');
            const val = (k) => box.querySelector(`[data-tf="${k}"]`)?.value || '';
            C.techSave(ui.modal?.id || '', { name: val('name'), can: val('can'), lim: val('lim'), note: val('note'), out: val('out'), lv0: val('lv0'), lv1: val('lv1'), src: [...box.querySelectorAll('[data-tsrc]:checked')].map(x => x.dataset.tsrc) });
            ui.modal = null;
            break;
        }
        case 'tdel': if (ui.modal?.id && globalThis.confirm?.('Удалить приём?') !== false) { C.techDel(ui.modal.id); ui.modal = null; } break;
        case 'treset': if (globalThis.confirm?.('Вернуть стартовые приёмы? Свои останутся, мастерство стартовых начнётся заново.') !== false) C.techsReset(); break;
        case 'charge0': C.chargeSet(0); break;
        default: return;
    }
    render();
}
function onChange(e) {
    const el = e.target;
    const c = C.cfg();
    if (el.dataset.hpc) {
        const k = el.dataset.hpc;
        if (k === 'show') c.show = el.checked ? 'after' : 'now';
        else if (el.type === 'checkbox') c[k] = el.checked;
        else if (el.type === 'number') c[k] = Number(el.value) || c[k];
        else c[k] = el.value.trim();
        C.saveCfg();
        paintBtn(); paintChips();
        if (k === 'fx' || k === 'who' || k.endsWith('From')) render();
    }
    if (el.dataset.hpl) { c.limits[el.dataset.hpl] = Math.max(20, Math.min(200, Number(el.value) || 0)); C.saveCfg(); render(); }
}

// ───────────── солнце у поля ввода ─────────────

export function paintBtn() {
    const c = C.cfg();
    let el = document.getElementById('hp-btn');
    if (!c.on || !c.btn || !C.hasChat()) { el?.remove(); return; }
    if (!el) {
        const bar = document.getElementById('leftSendForm');
        if (!bar) return;
        el = document.createElement('div');
        el.id = 'hp-btn';
        el.className = 'fa-solid fa-sun interactable';
        el.tabIndex = 0;
        el.addEventListener('click', () => open('now'));
        bar.append(el);
    }
    const a = C.M().armed;
    const t = a ? C.techById(a.tech) : null;
    el.classList.toggle('armed', !!t);
    el.title = t ? `Сила: заготовлено «${t.name}», ступень ${a.lvl}` : 'Сила — Солярис';
}

// ───────────── чип под её постом ─────────────

const answered = (id) => C.chat().slice(id + 1).some(m => m && !m.is_user && !m.is_system);
export function paintChips() {
    const c = C.cfg();
    const list = C.chat();
    document.querySelectorAll('#chat .mes[mesid]').forEach(el => {
        const id = Number(el.getAttribute('mesid'));
        const old = el.querySelector(':scope .hp-chip');
        const r = c.on && C.hasChat() && list[id]?.is_user ? C.rollFor(id) : null;
        if (!r) { old?.remove(); return; }
        const hide = c.show !== 'now' && !answered(id) && !ui.peek.has(`${id}:${r.at}`);
        const o = D.OUT[r.res] || D.OUT.ok;
        const html = hide
            ? `<div class="hp-chip hid" data-hpm="${id}">${SUN}<span>сила — кубик брошен, узнаешь из ответа</span></div>`
            : `<div class="hp-chip o-${r.res}${r.hit ? ' hit' : ''}" data-hpm="${id}">${SUN}<span>«${esc(r.name)}» · ${r.lvl}${r.amp ? `→${r.eff}` : ''} — <b>${esc(o.n)}</b>${r.hit ? ` · отдача: ${esc(r.back)}` : ' · без отдачи'}</span></div>`;
        if (old && old.dataset.sig === html) return;
        old?.remove();
        const box = el.querySelector('.mes_block') || el;
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        const node = tmp.firstElementChild;
        node.dataset.sig = html;
        node.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); if (node.classList.contains('hid')) { ui.peek.add(`${id}:${r.at}`); paintChips(); } else open('log'); });
        const anchor = box.querySelector(':scope > .mes_text');
        if (anchor) anchor.after(node); else box.append(node);
    });
}

// ───────────── для Life: строка в «Сцене» и трекер ─────────────

export function sceneHtml() {
    try {
        if (!C.cfg().on || !C.hasChat()) return '';
        const q = C.chargeNow();
        const lim = C.limitNow();
        const st = C.stonesLive();
        const a = C.M().armed ? C.techById(C.M().armed.tech) : null;
        if (!q && !a && !(st && st.mode !== 'calm') && !C.fxLive().length) return '';
        return `<div class="hp-scene" data-hp-open="now">${SUN}<span><b>Сила</b> · заряд ${q}/${lim.v}${st ? ` · Камни ${esc(D.STONE_MODE[st.mode]?.n || '')}` : ''}${a ? ` · заготовлено «${esc(a.name)}»` : ''}</span></div>`;
    } catch { return ''; }
}
export function trackerState() {
    try {
        if (!C.cfg().on || !C.hasChat()) return '';
        const q = C.chargeNow();
        const lim = C.limitNow();
        return q > lim.v ? 'выше предела' : q ? `${q}/${lim.v}` : C.M().armed ? 'заготовлено' : '';
    } catch { return ''; }
}
export function trackerHtml() {
    const q = C.chargeNow();
    const lim = C.limitNow();
    const st = C.stonesLive();
    const last = C.rolls()[0];
    const fx = C.fxLive();
    return `<div class="hp-trk">
        <div class="hp-trk-q"><b>${q}</b><span>из ${lim.v} · ${esc(stateWord(q, lim))}</span><i class="hp-bar"><i style="width:${Math.min(100, Math.round((q / (lim.v * 1.5)) * 100))}%"></i><em style="left:66.6%"></em></i></div>
        ${st ? `<div class="hp-trk-r">Камни: <b>${esc(D.STONE_MODE[st.mode]?.n || '')}</b></div>` : ''}
        ${fx.length ? `<div class="hp-trk-r">Следы: ${esc(fx.map(x => x.n).join('; '))}</div>` : ''}
        ${last ? `<div class="hp-trk-r">Последний: «${esc(last.name)}» — ${esc(D.OUT[last.res]?.n || '')}${last.hit ? `, отдача: ${esc(last.back)}` : ''}</div>` : ''}
        <button class="hp-trk-open" data-hp-open="now">${SUN}<span>Открыть Солярис</span></button>
    </div>`;
}
