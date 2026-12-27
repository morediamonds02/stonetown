from harness import *

@test
def nowa_gra_startuje(env):
    """Nowa gra: brak ekranu ratunkowego, zapis powstaje"""
    with env.game() as g:
        check(not recovery_screen(g), "ekran ratunkowy przy nowej grze")
        d = saved(g)
        eq((d["saveVersion"], len(d["plots"])), (1, 105), "wersja i liczba pol")

@test
def przyciski_otwieraja_okna(env):
    """Przyciski glowne otwieraja swoje okna"""
    pairs = [("#gemsBtn", "panel"), ("#cityBtn", "cityPanel"), ("#questBtn", "questPanel"),
             ("#waitBtn", "waitPanel"), ("#bWorld", "world"), ("#bCastle", "panel")]
    for btn, box in pairs:
        with env.game(save=state(plots=[0, 7])) as g:
            g.locator(btn).click(); g.clock.run_for(300)
            check(g.evaluate("i=>getComputedStyle(el(i)).display!='none'", box), btn + " nie otworzyl " + box)

@test
def restart_niczego_nie_gubi(env):
    """Zapis i ponowne uruchomienie zachowuja surowce, budynki, Schowek i kolejke"""
    s = state(plots=[0, 7, 8, 9, 12], store=dict(wood=10, stone=20, food=30), waiting=dict(wood=0, stone=0, food=0))
    s.update(wood=500000, stone=500000, food=500000)
    with env.game(save=s) as g:
        a = saved(g); env.go(g); b = saved(g)
        for k in ("wood", "stone", "food", "gems", "army", "plots", "bld", "store", "waiting"):
            eq(b.get(k), a.get(k), k)
