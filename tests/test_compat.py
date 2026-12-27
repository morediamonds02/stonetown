import json
from harness import *

KEEP = ("wood", "stone", "food", "gems", "army", "plots", "owned", "lvl", "mine", "mill", "farm")

def old_save(env, ver):
    """Prawdziwy zapis utworzony przez starsza wersje gry (nowa gra + kilka ruchow)."""
    with env.game(ver) as g:
        g.evaluate("s.gems+=7;s.wood+=11;s.plots[0]=7;s.plots[1]=8;s.plots[2]=0;s.lastSeen=Date.now();save()")
        env.go(g, ver)  # nagrody za te budynki przyznaje jeszcze stara wersja
        g.evaluate("save()")
        return raw(g)

def forward(env, ver):
    text = old_save(env, ver); old = json.loads(text)
    with env.game(save=text) as g:
        check(not recovery_screen(g), "ekran ratunkowy")
        now = saved(g)
        for k in KEEP:
            if k in old:
                eq(now[k], old[k], k)

@test
def z_main_do_nowej(env):
    """Zapis z opublikowanej wersji wczytuje sie w nowej"""
    forward(env, "main")

@test
def z_v73_do_nowej(env):
    """Zapis z v73 wczytuje sie w nowej"""
    forward(env, "v73")

@test
def z_v72_do_nowej(env):
    """Zapis z v72 (bez numeru wersji) wczytuje sie w nowej i ma kopie .v72"""
    text = old_save(env, "v72"); old = json.loads(text)
    with env.game(save=text) as g:
        check(not recovery_screen(g), "ekran ratunkowy")
        for k in KEEP:
            if k in old:
                eq(saved(g)[k], old[k], k)
        if "saveVersion" not in old:
            eq(raw(g, "stonetown3.v72"), text, "kopia .v72")

def current_save(env, **kw):
    with env.game(save=state(**kw)) as g:
        g.evaluate("var e=s.bld.p[1];if(e)e.l=6;save()")
        return raw(g)

@test
def z_nowej_do_main_i_z_powrotem(env):
    """Cofniecie do main i powrot (bez nowych budynkow): nic nie ginie"""
    text = current_save(env, plots=[0, 7, 8, 9], wood=500000, store=dict(wood=1234, stone=0, food=0),
                        waiting=dict(wood=55, stone=0, food=0))
    cur = json.loads(text)
    with env.game("main", save=text) as g:
        check(not recovery_screen(g), "main odrzuca zapis")
        g.evaluate("save()"); env.go(g, "now")
        back = saved(g)
        for k in KEEP + ("bld",):
            eq(back.get(k), cur.get(k), k)
        for k in ("wood", "stone", "food"):
            total = lambda d: d[k] + d.get("store", {}).get(k, 0) + d.get("waiting", {}).get(k, 0)
            eq(total(back), total(cur), "suma " + k)

@known_bug(2)
def nowe_budynki_w_main(env):
    """Zapis z Targowiskiem, Schowkiem lub Koszarami otwiera sie w wersji awaryjnej"""
    text = current_save(env, plots=[0, 11, 12, 13])
    with env.game("main", save=text) as g:
        check(not recovery_screen(g), "main pokazuje ekran ratunkowy")
