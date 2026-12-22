// Картинка дорисовалась — пост тот же: заряд из него считается и ровно один раз; старые ключи узнаём.
import assert from 'node:assert/strict';

const ctx = { chat: [], chatMetadata: { integrity: 'x' }, extensionSettings: {}, name1: 'Хеди', saveMetadataDebounced() {}, saveSettingsDebounced() {}, setExtensionPrompt() {}, extension_prompt_types: { IN_CHAT: 1 }, extension_prompt_roles: { SYSTEM: 0 } };
globalThis.SillyTavern = { getContext: () => ctx };
const ins = `data-iig-instruction='{"style":"x","prompt":"two people at the window","aspect_ratio":"3:2"}'`;
const img = (src, o = '') => `Он кивнул.\n<img${o} ${ins} src="${src}">\nОна улыбнулась.`;
const gen = img('[IMG:GEN]'), done = img('/user/images/a.jpg', ' loading="lazy" decoding="async"'), again = done.replace('"aspect_ratio"', '"pm":"9b","aspect_ratio"').replace('a.jpg', 'b.jpg');
const film = `Он кивнул.\n<video controls loop muted playsinline preload="none" poster="/p.jpg" ${ins} src="/user/images/a.mp4"></video>\nОна улыбнулась.`;
const djb = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const C = await import('../core.js');
C.setApi({ hasChat: () => true, chatArr: () => ctx.chat, hash: djb, canonName: (n) => String(n || ''), sameName: (a, b) => a === b, shortName: String, plainText: String, worldState: () => ({}), parseDate: () => null, chatMeta: () => ({}), senses: {}, toast() {}, decorateSoon() {} });
C.cfg().on = true; C.cfg().chron = true;
const m = { name: 'Баки', mes: gen, is_user: false };
ctx.chat.push(m);
const base = C.chargeNow();
C.afterPost(0, { hpower: { absorb: 10, release: 0, why: 'удар' } }, m);
const up = C.chargeNow(); assert.equal(up, base + 10);
for (const t of [done, again, film]) { m.mes = t; assert.equal(C.chargeNow(), up, 'картинка сменилась — заряд тот же'); }
m.mes = done.replace('кивнул', 'ушёл'); assert.equal(C.chargeNow(), base, 'другой текст — записи нет');
// запись до 0.1.4 — под ключом вместе с картинкой; перечитали пост — не удваивается
m.mes = again; const s = C.M(); const rec = Object.values(s.rec)[0]; s.rec = { [`0:${djb(gen)}`]: rec };
assert.equal(C.chargeNow(), up, 'прежний ключ узнан'); C.afterPost(0, { hpower: { absorb: 10 } }, m); assert.equal(C.chargeNow(), up, 'перечитали — не удвоилось'); assert.equal(Object.keys(s.rec).length, 1);
const was = m.mes; m.mes += '\nИ погасил свет.'; assert.equal(C.chargeNow(), base); assert.ok(C.rekey(0, was)); assert.equal(C.chargeNow(), up, 'дописали пост — заряд остался за ним');
console.log('Сила · картинка в посте: все проверки прошли');
