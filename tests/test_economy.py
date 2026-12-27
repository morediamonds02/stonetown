import json, os, random
from harness import *

GOLDEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "golden_economy.json")

def measure(env):
    """Produkcja na minute, koszty i pojemnosci dla ustalonych ukladow."""
    out = {}
    with env.game(save=state(plots=[0])) as g:
        out["budynki"] = g.evaluate("BUILDINGS.map(b=>[b[0],b[2],b[3],b[4]])")
        out["ulepszenia"] = g.evaluate("UPGRADE_COST")
        out["magazyn"] = g.evaluate("[MAIN_CAP,SCHOWEK_CAP]")
    for lvl in (1, 10, 30):
        for t in (1, 2, 7, 8, 9, 4):
            for bl in (1, 10, 30):
                with env.game(save=state(lvl=lvl, plots=[t])) as g:
                    got = g.evaluate("""l=>{if(s.bld.p[0])s.bld.p[0].l=l;var a=[s.wood,s.stone,s.food,s.army];
                        tick=0;produceOnline();return [s.wood-a[0],s.stone-a[1],s.food-a[2],s.army-a[3]]}""", bl)
                    out["minuta krol.%d typ%d poz%d" % (lvl, t, bl)] = got
    return out

@test
def produkcja_i_ceny_bez_zmian(env):
    """Produkcja, ceny i pojemnosci zgodne ze wzorcem sprzed etapu 8.0"""
    got = json.loads(json.dumps(measure(env)))
    with open(GOLDEN, encoding="utf-8") as f:
        want = json.load(f)
    diff = [k for k in set(got) | set(want) if got.get(k) != want.get(k)]
    check(not diff, "roznice: %s" % sorted(diff)[:8])

def offline(env, minutes, **kw):
    s = state(plots=[0, 7, 8, 9], lastSeen=ms() - minutes * 60000, **kw)
    with env.game(save=s) as g:
        d = saved(g); env.go(g)
        eq(saved(g)["pending"], d["pending"], "restart nie nalicza drugi raz")
        return d

@test
def offline_limit_8h(env):
    """Zbiory offline rosna z czasem i koncza sie na 8 godzinach"""
    a, b, c = (offline(env, m)["pending"] for m in (60, 480, 3000))
    check(a["stone"] > 0 and b["stone"] == 8 * a["stone"], (a, b))
    eq(c, b, "powyzej 8 godzin")

@test
def limit_nie_kasuje_zasobow(env):
    """Pelny magazyn i Schowek: nic nie znika, produkcja staje"""
    s = state(plots=[0, 7, 8, 9, 12], wood=600000, stone=500000, food=500000, store=dict(wood=100000, stone=100000, food=100000))
    with env.game(save=s) as g:
        total = "['wood','stone','food'].map(r=>s[r]+((s.store||{})[r]||0)+((s.waiting||{})[r]||0))"
        a = g.evaluate(total); g.evaluate("tick=0;produceOnline();save()")
        eq(g.evaluate(total), a, "suma surowcow")

@test
def nadwyzka_i_kolejka(env):
    """Nadwyzka idzie do Schowka, reszta czeka i wraca po zwolnieniu miejsca bez strat"""
    with env.game(save=state(plots=[0, 12], wood=500000)) as g:
        total = "s.wood+((s.store||{}).wood||0)+((s.waiting||{}).wood||0)"
        g.evaluate("s.wood+=150000;save()")
        eq(g.evaluate("[s.wood,s.store.wood,s.waiting.wood]"), [500000, 100000, 50000], "podzial")
        g.evaluate("s.wood-=120000;save()")
        eq(g.evaluate(total), 530000, "suma po wydatku")
        eq(g.evaluate("s.waiting.wood"), 0, "kolejka oprozniona")

@test
def losowe_krolestwa(env):
    """20 losowych ukladow: godzina gry bez bledow, zasoby nie maleja"""
    rnd = random.Random(8)
    for _ in range(20):
        plots = [rnd.choice([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) for _ in range(rnd.randint(3, 40))]
        with env.game(save=state(lvl=rnd.randint(1, 60), plots=plots)) as g:
            a = g.evaluate("[s.wood,s.stone,s.food,s.gems,s.army]")
            g.clock.run_for(65000)
            z = g.evaluate("[s.wood,s.stone,s.food,s.gems,s.army]")
            check(all(y >= x for x, y in zip(a, z)), (plots, a, z))
