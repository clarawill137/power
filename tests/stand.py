"""Стенд «Силы» в headless Chrome (390×844, как её айфон): чипы под постами (сюрприз до ответа), солнце у поля ввода,
«Солярис» — Сейчас, Приёмы (с «выучить?»), Камни, Журнал, Настройки, лист правки приёма; скины сороковых и Щ.И.Т.а; трекер Life.
python3 tests/stand.py [папка снимков]"""
import sys, os, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))
SHOTS = sys.argv[1] if len(sys.argv) > 1 else '/tmp/stand-power'
os.makedirs(SHOTS, exist_ok=True)

fails = 0
def ok(cond, what):
    global fails
    print(('✓ ' if cond else '✗ ') + what)
    if not cond: fails += 1

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/tests/stand.html'

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'net::ERR_' not in m.text else None)
    pg.goto(url)
    pg.wait_for_function('window.__ready === true', timeout=20000)
    pg.wait_for_timeout(300)
    # чат
    c1 = pg.inner_text('.mes[mesid="1"] .hp-chip')
    ok('Толчок' in c1 and ('отдача' in c1 or 'без отдачи' in c1), f'под отвеченным постом — исход: {c1.strip()[:90]}')
    c3 = pg.inner_text('.mes[mesid="3"] .hp-chip')
    ok('узнаешь из ответа' in c3, 'под постом без ответа — исход спрятан (сюрприз)')
    ok(pg.locator('#leftSendForm #hp-btn.armed').count() == 1, 'солнце у поля ввода светится: заготовлено')
    ok(pg.locator('#hp-wand').count() == 1 and pg.locator('#hp-drawer').count() == 1, 'палочка и настройки расширения')
    pg.screenshot(path=f'{SHOTS}/1-chat.png')
    pg.click('.mes[mesid="3"] .hp-chip')
    ok('Гашение' in pg.inner_text('.mes[mesid="3"] .hp-chip'), 'тап по спрятанному — подсмотреть')
    # трекер Life
    t = pg.inner_text('#trk')
    ok('из' in t and 'Открыть Солярис' in t, f'трекер для Life: {t.strip()[:60]}')
    # Солярис — Сейчас
    pg.evaluate("window.__U.open('now')")
    pg.wait_for_timeout(450)
    ok(pg.locator('#hp-app.on .hp-core').count() == 1, 'Солярис открыт: ядро')
    ok(pg.locator('.hp-gem').count() == 6, 'шесть Камней кольцом')
    q = pg.inner_text('.hp-core-t b')
    ok(q.isdigit() and int(q) > 0, f'заряд в ядре: {q}')
    ok(pg.locator('.hp-armed').count() == 1 and 'Вспышка' in pg.inner_text('.hp-armed'), 'заготовка видна, её можно снять')
    ok('контроль' in pg.inner_text('.hp-odds') and '%' in pg.inner_text('.hp-odds'), 'прикидка: контроль и отдача в %')
    pg.screenshot(path=f'{SHOTS}/2-now.png')
    pg.evaluate("document.querySelector('.hp-main').scrollTop = 520")
    pg.wait_for_timeout(150)
    pg.screenshot(path=f'{SHOTS}/3-now-cast.png')
    # выбрать приём и ступень — прикидка меняется
    before = pg.inner_text('.hp-odds')
    pg.click('.hp-lvls button:nth-child(5)')
    pg.wait_for_timeout(120)
    ok(pg.inner_text('.hp-odds') != before, 'ступень «предел» — шансы пересчитаны')
    pg.evaluate("document.querySelector('.hp-main').scrollTop = 9999")
    pg.wait_for_timeout(120)
    pg.screenshot(path=f'{SHOTS}/4-now-last.png')
    # Приёмы
    pg.click('.hp-tabs button[data-v="techs"]')
    pg.wait_for_timeout(200)
    ok('Световая игла' in pg.inner_text('.hp-sugg'), '«выучить?» — придуманное в истории')
    ok(pg.locator('.hp-tech').count() >= 8, 'гримуар: стартовые приёмы')
    pg.screenshot(path=f'{SHOTS}/5-techs.png')
    pg.click('.hp-sugg [data-hp="learn"]')
    pg.wait_for_timeout(150)
    ok(pg.locator('.hp-sugg').count() == 0 and 'Световая игла' in pg.inner_text('.hp-techs'), 'выучила — в гримуаре')
    pg.click('.hp-tech [data-hp="tedit"]')
    pg.wait_for_timeout(150)
    ok(pg.locator('.hp-sheet').count() == 1, 'лист правки приёма')
    pg.screenshot(path=f'{SHOTS}/6-edit.png')
    pg.click('[data-hp="mclose"]')
    # Камни
    pg.click('.hp-tabs button[data-v="stones"]')
    pg.wait_for_timeout(150)
    ok('гудят' in pg.inner_text('.hp-st-h') and pg.locator('.hp-st-i').count() == 6, 'Камни: состояние из Life и влияние каждого')
    pg.screenshot(path=f'{SHOTS}/7-stones.png')
    # Журнал
    pg.click('.hp-tabs button[data-v="log"]')
    pg.wait_for_timeout(150)
    ok(pg.locator('.hp-log .hp-roll').count() == 2, 'журнал: два броска')
    pg.screenshot(path=f'{SHOTS}/8-log.png')
    # Настройки
    pg.click('.hp-tabs button[data-v="set"]')
    pg.wait_for_timeout(150)
    ok(pg.locator('.hp-sw').count() >= 5, 'настройки')
    pg.screenshot(path=f'{SHOTS}/9-set.png')
    # приступ Камней
    pg.evaluate("window.__stones({ who: 'Хеди Барлоу', lvl: 84, mode: 'attack', pend: true }); window.__U.open('now')")
    pg.wait_for_timeout(300)
    ok(pg.locator('.hp-core.m-attack').count() == 1, 'приступ: ядро горит')
    pg.screenshot(path=f'{SHOTS}/10-attack.png')
    # скины эпох
    pg.evaluate("window.__setYear('12.05.2014'); window.__U.open('now')")
    pg.wait_for_timeout(300)
    ok(pg.locator('#hp-app.skin-steel').count() == 1 and 'до сыворотки' in pg.inner_text('.hp-top'), '2014: сталь Щ.И.Т.а, до сыворотки')
    pg.screenshot(path=f'{SHOTS}/11-steel.png')
    pg.evaluate("window.__setYear('14.03.1944'); window.__U.open('stones')")
    pg.wait_for_timeout(300)
    ok(pg.locator('#hp-app.skin-sepia').count() == 1 and 'ещё нет' in pg.inner_text('.hp-main'), '1944: сепия, Камней в ней ещё нет')
    pg.screenshot(path=f'{SHOTS}/12-sepia.png')
    # 0.1.2: эпоха без Камней — ни вкладки, ни кольца; до весны 2014-го экран зовётся «Сила»
    pg.evaluate("window.__noStonesEra(true); window.__U.open('stones')")
    pg.wait_for_timeout(300)
    ok(pg.locator('.hp-tabs button[data-v="stones"]').count() == 0 and pg.locator('.hp-gem').count() == 0 and 'СИЛА' in pg.inner_text('.hp-top'), '1944 без Камней в эпохе: ни вкладки Камней, ни кольца, экран «Сила»')
    pg.screenshot(path=f'{SHOTS}/13-no-stones-era.png')
    pg.evaluate("window.__noStonesEra(false)")
    ok(not errors, f'ошибок на странице нет: {errors[:3]}')
    b.close()
srv.shutdown()
print('упало:', fails) if fails else print('стенд «Силы»: всё зелёное')
sys.exit(1 if fails else 0)
