import datetime, json
from harness import *

@known_bug(4)
def dwie_karty(env):
    """Starsza karta nie nadpisuje nowszego postepu"""
    with env.game(save=state(gems=100)) as g:
        g2 = g.context.new_page(); g2.clock.install(time=T0); env.go(g2)
        g.evaluate("s.gems=500;save()"); g.wait_for_timeout(200)
        g2.evaluate("save()")
        eq(saved(g)["gems"], 500, "diamenty")

@known_bug(5)
def zadania_po_polnocy(env):
    """Zadania dzienne odnawiaja sie po polnocy bez restartu"""
    with env.game(save=state(qDate="Wed Jun 10 2026", qDone=[1, 1, 1])) as g:
        g.clock.fast_forward(13 * 3600 * 1000); g.clock.run_for(3000)
        eq(g.evaluate("s.qDone"), [0, 0, 0], "zadania nowego dnia")

@known_bug(6)
def nick_bez_html(env):
    """Nick nie jest wstawiany do rankingu jako HTML"""
    with env.game(save=state()) as g:
        g.evaluate("s.nick='<i id=x1>a</i>';openPanel()")
        check(not g.evaluate("!!document.getElementById('x1')"), "nick dziala jako HTML")

@known_bug(8)
def powtarzane_przestawianie_zegara(env):
    """Zegar w przod, cofniety i znowu w przod nie daje drugiej porcji zbiorow"""
    with env.game(save=state(plots=[0, 7])) as g:
        now = g.evaluate("Date.now()") / 1000
        g.clock.set_system_time(now + 9 * 3600); g.clock.run_for(1500)
        g.evaluate("el('mOk').click()"); g.clock.run_for(300)
        first = g.evaluate("s.stone")
        g.clock.set_system_time(now); g.clock.run_for(1500)
        g.clock.set_system_time(now + 9 * 3600); g.clock.run_for(1500)
        eq(g.evaluate("s.pending.stone"), 0, "druga porcja")
        check(g.evaluate("s.stone") >= first, "zasoby zmalaly")
