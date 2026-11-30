// «Сила» без таверны: кубик контроля и отдачи, заряд и следы пересчётом по живым постам (свайп и правка не удваивают),
// Камни из Life, предел по эпохам, разбор её поста тем же запросом «Не пропусти», заготовка, щит в бою, заметка модели,
// Летописец, приёмы и «выучить», беременность (кубик её не решает), защита шапки чата (integrity).
import assert from 'node:assert/strict';

const ctx = { chat: [], chatMetadata: { integrity: 'x1' }, extensionSettings: {}, name1: 'Хеди Барлоу', saveMetadataDebounced() {}, saveSettingsDebounced() {}, prompts: {},
    setExtensionPrompt(k, v) { ctx.prompts[k] = v; }, extension_prompt_types: { IN_CHAT: 1 }, extension_prompt_roles: { SYSTEM: 0 } };
globalThis.SillyTavern = { getContext: () => ctx };
const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').trim();
let date = '21.11.2024', time = '18:00', present = ['Хеди Барлоу', 'Bucky Barnes'];
let stones = null, hurt = 0, energy = 80, fxl = [], fight = null, asked = null, reply = null;
const api = {
    worldState: () => ({ timestamp: { story_date: date, story_time: time }, scene: { location: 'склад в Ред-Хуке', characters_present: present } }),
    parseDate: (s) => { const m = String(s).match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; },
    hash: (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); },
    canonName: (n) => String(n || '').trim(), sameName: (a, b) => norm(a) === norm(b), shortName: (n) => String(n).split(' ')[0],
    chatArr: () => ctx.chat, hasChat: () => true, plainText: (t) => String(t || ''), chatMeta: () => ({ fight }),
    senses: { stones: () => stones, hurt: () => ({ lvl: hurt, n: hurt ? 1 : 0 }), needs: () => ({ energy }), fx: () => fxl },
    askModel: async (msgs) => { asked = msgs; return reply; }, extractJson: (t) => { try { return JSON.parse(t); } catch { return null; } },
    toast() {}, decorateSoon() {},
};
const C = await import('../core.js');
const D = await import('../data.js');
C.setApi(api);
const seq = (list) => { let k = 0; return () => list[k++ % list.length]; };
const r20 = (n) => (n - 0.5) / 20, r100 = (n) => (n - 0.5) / 100;   // rnd под нужную грань
const stamp = (d, t) => ({ timestamp: { story_date: d, story_time: t } });
const ai = (mes, d = date, t = time) => { date = d; time = t; ctx.chat.push({ name: 'Bucky Barnes', mes, is_user: false, horae_meta: stamp(d, t) }); return ctx.chat.length - 1; };   // Horae: время истории — по последнему ответу
const me = (mes) => { ctx.chat.push({ name: 'Хеди Барлоу', mes, is_user: true }); return ctx.chat.length - 1; };
let n = 0;
const t = (c, msg) => { assert.ok(c, msg); n++; };

// 1. настройки и приёмы
const c = C.cfg();
t(c.on && c.detect && c.show === 'after' && c.techs.length === D.SEED.length, 'настройки по умолчанию, стартовые приёмы');
t(C.techFind('распыление')?.id === 'dis' && C.techFind('толчок')?.id === 'push' && !C.techFind('xx'), 'приём по имени');
t(D.masteryOf(0) === 0 && D.masteryOf(5) === 2 && D.masteryOf(30) === 5, 'мастерство по числу применений');

// 2. чистые функции: контроль и отдача
t(C.control(20, [{ v: -10 }], 6) === 'crit' && C.control(1, [], 3) === 'wild' && C.control(1, [], 1) === 'under', 'натуральные 20 и 1 (на искре единица — пшик)');
t(C.control(10, [], 2) === 'ok' && C.control(10, [], 4, { hot: true }) === 'over' && C.control(10, [], 4) === 'under' && C.control(7, [], 4) === 'wild', 'точно, перехлёст горячей, недобор холодной');
t(C.backlashP(1) === 2 && C.backlashP(5) === 55 && C.backlashP(6, { over: true, stones: 'attack' }) === 97, 'отдача растёт с интенсивностью, потолок 97%');
t(C.backlashP(3, { serum: true, mastery: 5 }) < C.backlashP(3), 'сыворотка и мастерство снижают отдачу');
t(C.backlashP(3, { out: 'wild' }) === 45 && C.backlashP(3, { out: 'crit' }) === 0, 'срыв +30%, ярко −15%');
t(/кровь из носа/.test(C.backlashText(3, 'ok')) && C.backlashText(3, 'wild') === D.LVL[4].sev && C.backlashText(6, 'ok', 4) === D.LVL[4].sev, 'отдача словами: срыв тяжелее, потолок');
t(C.chance([], 1) === 85 && C.chance([{ v: -30 }], 6) === 5, 'шанс контроля: искра 85% без поправок, 20 проходит всегда');

// 3. integrity: пока чат грузится — в шапку не пишем
ctx.chatMetadata = {};
C.M().charge = 1;
t(!ctx.chatMetadata.hpower, 'без integrity — шапка не тронута');
ctx.chatMetadata = { integrity: 'x1' };
C.resetScratch();

// 4. бросок на её пост: контроль, отдача, заряд
ai('Склад. Двое с автоматами у ворот.');
const u1 = me('Хеди вскинула ладонь — волна ударила в ворота.');
const r1 = C.resolve({ tech: 'push', lvl: 3, src: 'kin', mes: u1 }, seq([r20(12), r100(10)]));
t(r1.res === 'ok' && r1.hit && r1.nat === 12 && r1.dc === 10, `приём привычный (+2): 12+2 против 10 → точно (${r1.res}), отдача 10 ≤ ${r1.p}`);
t(r1.mods.some(m => /приём/.test(m.t)) && r1.back === D.LVL[3].sev, 'отдача ступени 3 — трещины, кровь из носа');
t(r1.d === Math.round(D.LVL[3].cost * 0.2) && C.chargeNow() === r1.d, `извне насквозь — оседает остаток (${C.chargeNow()})`);
t(C.rollFor(u1) === r1 && C.rolls()[0] === r1, 'бросок держится за пост');
t(C.techById('push').uses === 11, 'применение растит мастерство');
t(C.fxLive().some(x => x.id === 'ache'), 'после отдачи на ступени 3 — ломит руки');

// 5. гашение копит, сверху предела — штраф и риск
ai('Очередь — прямо в неё.', date, '18:05');
const u2 = me('Хеди приняла очередь в ладони.');
const r2 = C.resolve({ tech: 'absorb', lvl: 4, mes: u2 }, seq([r20(15), r100(99)]));
t(r2.d === D.LVL[4].cost && Math.abs(C.chargeNow() - (r1.d - 10 * 5 / 60 + r2.d)) < 1, `гашение копит (за 5 минут остаток чуть рассеялся): ${C.chargeNow()}`);
C.chargeSet(95);
ai('Тишина.', date, '18:06');
const u3 = me('Она выпустила всё разом.');
const r3 = C.resolve({ tech: 'push', lvl: 2, src: 'self', mes: u3 }, seq([r20(10), r100(99)]));
t(r3.mods.some(m => m.t === 'заряд выше предела'), 'заряд выше предела (95 > 85 с сывороткой) — штраф');
t(r3.d === -D.LVL[2].cost, 'из своего — тратит');

// 6. свайп и правка её поста: бросок выпадает, заряд пересчитан
const before = C.chargeNow();
ctx.chat[u3].mes = 'Она передумала и опустила руки.';
t(!C.rollFor(u3) && C.chargeNow() !== before, 'правка поста — бросок выпал, заряд пересчитан');
ctx.chat[u3].mes = 'Она выпустила всё разом.';
t(C.rollFor(u3) === r3 && C.chargeNow() === before, 'вернула текст — бросок вернулся');

// 7. время истории: заряд рассеивается ~10 в час
C.chargeSet(50);
const q0 = C.chargeNow();
time = '20:00';
ai('Прошло два часа.', date, '20:00');
t(C.chargeNow() === Math.round(q0 - 10 * (114 / 60)), `с 18:06 до 20:00 — около −19 (${q0} → ${C.chargeNow()})`);

// 8. Камни из Life и предел по эпохам
stones = { who: 'Хеди Барлоу', lvl: 50, mode: 'hum', pend: false };
t(C.limitNow().k === 'stones' && C.limitNow().v === 100, 'после Финала с Камнями — предел 100');
const pv = C.preview('push', 3);
t(pv.amp === 1 && pv.eff === 4 && pv.mods.some(m => /Камни гудят/.test(m.t)), 'Камни гудят: контроль −2, выброс на ступень сильнее');
date = '12.05.2014';
t(C.limitNow().k === 'pre' && !C.stonesLive(), '2014: до сыворотки, Камней в ней нет');
date = '21.11.2024';
// 0.1.2: эпоха без Камней (Life говорит stonesHere() === false) — Камней нет, даже если дата позже Финала или её нет
api.senses.stonesHere = () => false;
t(!C.stonesEra() && !C.stonesLive() && C.limitNow().k === 'serum', 'эпоха без Камней: их нет и в «Силе», предел — сыворотка');
api.senses.stonesHere = () => true;
t(C.stonesEra() && C.stonesLive()?.mode === 'hum', 'эпоха Камней (основная ролка): Камни из Life');
delete api.senses.stonesHere;
t(C.stonesEra(), 'старый Life без stonesHere — как раньше');
stones = null;
t(C.limitNow().k === 'serum', '2024 без Камней в Life — сыворотка');
stones = { who: 'Хеди Барлоу', lvl: 80, mode: 'attack', pend: true };
ai('Свет мигает.');
const u4 = me('Хеди распылила грузовик.');
const r4 = C.resolve({ tech: 'dis', lvl: 4, mes: u4 }, seq([r20(18), r100(40)]));
t(r4.eff === 5 && r4.mods.some(m => m.v === -6) && r4.stone === 'reality', 'приступ: контроль −6, ступень 4→5, отклик Камня Реальности');
t(/отклик Камня Реальности/.test(C.rollLine(r4)), 'отклик Камня — в строке модели');
stones = null;

// 9. беременность: отдача не тяжелее «шторма»
ctx.chatMetadata.zernyshko = { kids: [{ stage: 'preg', mother: 'Хеди Барлоу', conception: new Date(2024, 9, 1).getTime() }] };
ai('Взрыв.');
const u5 = me('Она приняла взрыв на себя.');
const r5 = C.resolve({ tech: 'absorb', lvl: 6, mes: u5 }, seq([r20(1), r100(1)]));
t(r5.hit && r5.back === D.LVL[4].sev && !/сердце|шее/.test(r5.back), `беременна — отдача не тяжелее ступени 4 (${r5.back})`);
t(!/беремен|малыш|ребён/i.test(C.promptNote('normal')), 'в заметке модели о беременности ни слова');
delete ctx.chatMetadata.zernyshko;

// 10. заметка модели
ai('Тишина после.');
const u6 = me('Хеди толкнула дверь силой.');
const r6 = C.resolve({ tech: 'push', lvl: 2, mes: u6 }, seq([r20(14), r100(3)]));
const note = C.promptNote('normal');
t(/\[Сила Хеди — трансмутация энергии/.test(note) && /Выученные приёмы: /.test(note), 'заметка: заряд, предел, приёмы с пределами');
t(/кубик этого хода/.test(note) && /«Толчок»/.test(note), 'заметка: исход этого хода');
t(r6.hit ? /исключение из «не пиши за игрока»/.test(note) : true, 'отдача по ней — исключение из «не пиши за игрока»');
t(!/кубик этого хода/.test(C.promptNote('continue')), 'продолжение — без броска');
present = ['Bucky Barnes', 'Наташа'];
t(C.promptNote('normal') === '', 'её нет в сцене — заметки нет');
present = ['Хеди Барлоу', 'Bucky Barnes'];
t(/Сила: Хеди — «Толчок»/.test(C.lineFor(u6)), 'строка для «Кубиков» и «Вкуса»');

// 11. разбор её поста: тем же запросом «Не пропусти»
ai('Он прицелился.');
const u7 = me('Хеди вскинула ладонь, и вспышка ослепила всех троих.');
const j7 = C.join(u7);
t(j7 && /Ещё power/.test(j7.system) && /Вспышка/.test(j7.system), 'присоединяется к разбору, список приёмов — в правиле');
t(C.join(u7) === null, 'пока разбор идёт — второй раз не присоединяется');
j7.take({ items: [], power: { tech: 'Вспышка', lvl: 2, src: 'light', out: 'light', what: 'вспышка ослепила троих' } });
t(C.rollFor(u7)?.tech === 'flash' && C.rollFor(u7).what === 'вспышка ослепила троих', 'бросок по разбору');
t(C.join(u7) === null, 'разобран — больше не бросаем');
ai('Ответ.');
const u8 = me('Она просто сжала кулаки и промолчала.');
t(C.join(u8) === null, 'без признаков силы — не присоединяется');
const u9 = me('Хеди разрядом выжгла камеры.');
const j9 = C.join(u9);
j9.take({ power: null });
t(!C.rollFor(u9) && C.join(u9) === null, 'модель сказала null — без броска, второй раз не спрашиваем');
// поздний ответ — не годится
ai('Ответ.');
const u10 = me('Хеди раскалила замок ладонью.');
const j10 = C.join(u10);
const gen = C.beforeGen('normal');   // ждёт до 4 c
await new Promise(r => setTimeout(r, 20));
j10.take({ power: { tech: 'Раскалённая ладонь', lvl: 2, what: 'раскалила замок' } });
await gen;
t(!!C.rollFor(u10), 'ответ пришёл, пока ждали, — исход в заметке');
t(/«Раскалённая ладонь»/.test(ctx.prompts.hpower), 'заметку ставит сама — перед ответом');
// не успел до ответа — поздний исход выбрасывается (модель его не видела)
ai('Ответ.');
const u10b = me('Хеди погасила свет во всём здании.');
const j10b = C.join(u10b);
await C.beforeGen('normal', { wait: 30 });
j10b.take({ power: { tech: 'Импульс', lvl: 3, what: 'погасила свет в здании' } });
t(!C.rollFor(u10b) && C.join(u10b) === null, 'разбор опоздал к ответу — исход не пишем и не переспрашиваем');
// импровизация → «выучить?»
ai('Ответ.');
const u11 = me('Хеди свернула свет в тугую нить и прожгла стекло.');
C.join(u11).take({ power: { tech: 'Световая игла', lvl: 3, src: 'light', out: 'light', what: 'нить света прожгла стекло' } });
const r11 = C.rollFor(u11);
t(r11.impro && r11.mods.some(m => /на ходу/.test(m.t)) && C.M().sugg.some(x => x.name === 'Световая игла'), 'на ходу: штраф, и в «выучить?»');
const id = C.learn(C.M().sugg.find(x => x.name === 'Световая игла'));
t(C.techById(id)?.name === 'Световая игла' && !C.M().sugg.some(x => x.name === 'Световая игла'), 'выучила — приём в гримуаре');

// 12. свой запрос, если «Не пропусти» выключено
ai('Ответ.');
const u12 = me('Хеди распылила обломки, падающие на Баки.');
reply = '{"power":{"tech":"Распыление","lvl":4,"what":"распылила обломки"}}';
await C.beforeGen('normal');
t(asked && /Ещё power/.test(asked[0].content) && C.rollFor(u12)?.tech === 'dis', 'свой дешёвый запрос, если Life не разбирал');

// 13. заготовка к посту
ai('Ответ.');
C.arm('absorb', 3);
t(C.M().armed?.tech === 'absorb', 'заготовлено');
const u13 = me('Она шагнула навстречу выстрелу.');
t(C.join(u13) === null && C.rollFor(u13)?.armed && !C.M().armed, 'заготовка бросается с постом, разбор не нужен');
t(C.onSent(u13) === C.rollFor(u13), 'повторно — тот же бросок');

// 14. щит в бою (Life «Кубики»)
const sh = C.rollFor(u13);
const g = C.guard(u13, 'gun');
t(sh.res === 'wild' ? g === null : g && g.cut >= 1, `гашение срезает пулю (${sh.res}: ${g?.cut})`);
t(C.guard(u13, 'blade') === null && C.guard(u12, 'gun') === null, 'нож не гасит; распыление — не щит');

// 15. Летописец по ответам: принятое сверх броска; свайп не удваивает
const hk = C.chronHook(ctx.chat.length);
t(hk && /hpower/.test(hk.rule) && /бросок уже учтён/.test(hk.rule), 'Летописец: правило hpower');
const q1 = C.chargeNow();
const a1 = ai('Молния ударила в крышу — ток прошёл через неё.');
t(C.afterPost(a1, { hpower: { absorb: 20, release: 0, why: 'молния' } }, ctx.chat[a1]).length === 1, 'тост «заряд +20»');
const q2 = C.chargeNow();
t(q2 === Math.min(160, q1 + 20), `молния: +20 (${q1} → ${q2})`);
ctx.chat[a1].mes = 'Молния ударила рядом, мимо.';   // свайп ответа
C.afterPost(a1, { hpower: null }, ctx.chat[a1]);
t(C.chargeNow() === q1, 'свайп ответа: старая запись выпала, новая пустая');
ctx.chat[a1].mes = 'Молния ударила в крышу — ток прошёл через неё.';
t(C.chargeNow() === q2, 'свайп назад — снова +20, без нового запроса');

// 16. следы: перегрев и ломота живут по часам
C.chargeSet(0);
ai('Ответ.');
const u16 = me('Хеди ударила штормом.');
C.resolve({ tech: 'push', lvl: 4, mes: u16 }, seq([r20(2), r100(1)]));
t(C.fxLive().some(x => x.id === 'heat') && C.fxLive().some(x => x.id === 'ache'), 'срыв на шторме: перегрев и ломота');
ai('Прошли сутки с лишним.', '22.11.2024', '21:00');
t(!C.fxLive().some(x => x.id === 'heat') && !C.fxLive().some(x => x.id === 'ache'), 'через сутки — прошло');

// 17. правка приёма
const tid = C.techSave('', { name: 'Тепловой кокон', can: 'держит тепло вокруг', lim: 'не дольше часа', out: 'heat', src: ['self', 'heat', 'zzz'], lv0: 1, lv1: 9 });
const tt = C.techById(tid);
t(tt && tt.src.join() === 'self,heat' && tt.lv.join() === '1,6', 'новый приём: источники и ступени проверены');
C.techDel(tid);
t(!C.techById(tid), 'удалён');

console.log(`Сила: ${n} проверок — всё зелёное`);
