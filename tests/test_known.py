import datetime, json
from harness import *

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
