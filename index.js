// ✦ Сила — механика силы Хеди: трансмутация энергии по кубику. Живёт рядом с Life (как Ангар): через LifeBridge
// получает время Horae, Камни, раны и усталость, Летописца по ответам и строку в «Сцене»; её пост разбирает
// тем же дешёвым запросом «Не пропусти»; заметку модели ставит сама, перед самым ответом.
// Мост для соседей: globalThis.HedyPower — owns (Life не пишет её силу в «Способностях»), line (Кубики, Вкус), guard (бой).

import * as C from './core.js';
import * as U from './ui.js';

const ID = 'hpower';
let api = null;

function register() {
    const B = globalThis.LifeBridge;
    if (!B?.register) return false;
    // присоединиться к разбору её поста («Не пропусти» в Life): Life 0.90+ читает LifeBridge.joins
    if (!Array.isArray(B.joins)) B.joins = [];
    if (!B.joins.includes(C.join)) B.joins.push(C.join);
    B.register({
        id: ID,
        init(a) { api = a; C.setApi(a); },
        chron: (i) => C.chronHook(i),
        rekey: (i, old) => C.rekey(i, old),   // Life 1.11: текст поста поправили, пост тот же
        afterPost: (i, j, m) => {
            const t = C.afterPost(i, j, m);
            if (t.length) C.toast('info', t.map(C.esc).join(' · '), '☀ Сила', { timeOut: 4000 });
            U.renderSoon();
        },
        sceneHtml: () => U.sceneHtml(),
    });
    try {
        api?.shelf?.tracker?.({
            id: 'hpower', ico: '☀', name: 'Сила',
            hint: 'Заряд в теле Хеди, предел, Камни и следы на руках — из «Силы». Исходы приёмов решает кубик: контроль d20 против ступени, отдача — по интенсивности и состоянию.',
            on: () => C.cfg().on && C.hasChat(), state: () => U.trackerState(), html: () => U.trackerHtml(), idle: 'Сейчас тихо: заряда нет.',
        });
    } catch (e) { console.warn('[Сила] трекер', e); }
    return true;
}

// ───────────── палочка, настройки, команда ─────────────

function addWand() {
    const menu = document.getElementById('extensionsMenu');
    if (!menu) return false;
    if (document.getElementById('hp-wand')) return true;
    const el = document.createElement('div');
    el.id = 'hp-wand';
    el.className = 'list-group-item flex-container flexGap5 interactable';
    el.tabIndex = 0;
    el.innerHTML = '<div class="fa-solid fa-sun extensionsMenuExtensionButton"></div><span>Сила</span>';
    el.addEventListener('click', () => { try { $('#extensionsMenu').fadeOut(200); } catch { /* */ } U.open(); });
    menu.append(el);
    return true;
}

function settingsDrawer() {
    const host = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    if (!host || document.getElementById('hp-drawer')) return;
    const s = C.cfg();
    host.insertAdjacentHTML('beforeend', `
    <div id="hp-drawer" class="inline-drawer">
        <div class="inline-drawer-toggle inline-drawer-header"><b>☀ Сила</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div>
        <div class="inline-drawer-content">
            <label class="checkbox_label"><input type="checkbox" data-hpd="on" ${s.on ? 'checked' : ''}> Включено</label>
            <label class="checkbox_label"><input type="checkbox" data-hpd="detect" ${s.detect ? 'checked' : ''}> Замечать силу в моих постах (запрос «Не пропусти»)</label>
            <label class="checkbox_label"><input type="checkbox" data-hpd="chron" ${s.chron ? 'checked' : ''}> Летописец считает заряд по ответам</label>
            <label class="checkbox_label"><input type="checkbox" data-hpd="btn" ${s.btn ? 'checked' : ''}> Солнце у поля ввода</label>
            <small>Палочка или пульт Life → «Сила», солнце у поля ввода, команда <code>/power</code> (now · techs · stones · log). Нужен Life.</small>
            <div class="menu_button" id="hp_open" style="margin-top:6px">Открыть</div>
        </div>
    </div>`);
    host.querySelectorAll('[data-hpd]').forEach(el => el.addEventListener('change', () => {
        C.cfg()[el.dataset.hpd] = el.checked;
        C.saveCfg();
        U.paintBtn(); U.paintChips();
    }));
    document.getElementById('hp_open')?.addEventListener('click', () => U.open());
}

const TABS = ['now', 'techs', 'stones', 'log', 'set'];
function registerSlash() {
    try {
        const { SlashCommandParser, SlashCommand } = SillyTavern.getContext();
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'power',
            helpString: `Сила Хеди («Солярис»): заряд, приёмы, Камни, журнал бросков. Можно сразу вкладку: /power ${TABS.join('|')}`,
            returns: 'ничего',
            unnamedArgumentList: [],
            callback: (_a, v) => { const t = String(v || '').trim().toLowerCase(); U.open(TABS.includes(t) ? t : null); return ''; },
        }));
    } catch (e) { console.warn('[Сила] команда', e); }
}

// ───────────── мост ─────────────

globalThis.HedyPower = {
    version: C.VERSION,
    open: (tab) => U.open(tab),
    /** Её сила ведётся здесь — Life не дублирует её в «Способностях». */
    owns: (name) => { try { return C.cfg().on && C.owns(name); } catch { return false; } },
    /** Исход на её пост u — строкой (Life «Кубики» → «Вкус» не уберёт его как «за игрока»). */
    line: (u) => { try { return C.cfg().on ? C.lineFor(u) : ''; } catch { return ''; } },
    /** Бой: её «Гашение» на этот ход срезает попадание пулей, взрывом, энергией. */
    guard: (u, w) => C.guard(u, w),
    state: () => { try { return { charge: C.chargeNow(), limit: C.limitNow(), stones: C.stonesLive(), fx: C.fxLive(), armed: C.M().armed }; } catch { return null; } },
    repaint: () => U.renderSoon(),
};

// ST зовёт перехватчики по loading_order: Life (90) уже дождался «Не пропусти», здесь — своё и заметка
globalThis.hpower_intercept = async function (_chat, _size, _abort, type) {
    try { await C.beforeGen(type); } catch (e) { console.warn('[Сила] перед ответом', e); }
};

jQuery(async () => {
    C.cfg();
    settingsDrawer();
    registerSlash();
    if (!addWand()) { let t = 0; const iv = setInterval(() => { if (addWand() || ++t > 40) clearInterval(iv); }, 500); }
    // кнопки из «Сцены» и трекера Life
    document.addEventListener('click', (e) => {
        const b = e.target.closest?.('[data-hp-open]');
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        U.open(b.dataset.hpOpen || 'now');
    }, true);
    let tries = 0;
    const iv = setInterval(() => {
        if (register()) { clearInterval(iv); console.log('[Сила] подключилась к Life'); U.renderSoon(); return; }
        if (++tries > 120) { clearInterval(iv); window.toastr?.warning?.('«Сила» живёт рядом с Life, а Life не найден или старый (нужен мост LifeBridge).', '☀ Сила', { timeOut: 12000 }); }
    }, 500);
    try {
        const { eventSource, event_types: E } = SillyTavern.getContext();
        const paint = () => U.renderSoon();
        if (E.MESSAGE_SENT) eventSource.on(E.MESSAGE_SENT, (id) => { try { const r = C.onSent(Number(id)); if (r) U.renderSoon(); } catch (e) { console.warn('[Сила] заготовка', e); } });
        for (const ev of [E.CHARACTER_MESSAGE_RENDERED, E.USER_MESSAGE_RENDERED, E.MESSAGE_SWIPED, E.MESSAGE_DELETED, E.MESSAGE_EDITED, E.MESSAGE_UPDATED, E.MORE_MESSAGES_LOADED]) if (ev) eventSource.on(ev, paint);
        // заметка живёт только на время ответа: в чужие тихие запросы она не уходит
        for (const ev of [E.GENERATION_ENDED, E.GENERATION_STOPPED]) if (ev) eventSource.on(ev, () => { C.setNote(''); paint(); });
        eventSource.on(E.CHAT_CHANGED, () => { C.setNote(''); C.resetScratch(); if (U.isOpen()) U.close(); setTimeout(paint, 600); });
        if (E.APP_READY) eventSource.on(E.APP_READY, () => { addWand(); settingsDrawer(); paint(); });
    } catch (e) { console.warn('[Сила] события', e); }
});
