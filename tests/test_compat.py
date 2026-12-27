import json, random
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

# ---- wersja awaryjna (galaz etap-8-0-awaryjna) ----

def total(d, r):
    return d[r] + (d.get("store") or {}).get(r, 0) + (d.get("waiting") or {}).get(r, 0)

FIELDS = ("wood", "stone", "food", "gems", "army", "plots", "owned", "lvl", "mine", "mill", "farm",
          "bld", "store", "waiting", "pending", "prog", "best", "saveVersion")

def full_save(env):
    """Zapis z nowej wersji: wszystkie budynki, rozne poziomy, pelny Schowek i kolejka."""
    s = state(lvl=30, plots=[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 7, 12], wood=500000, stone=500000,
              food=500000, store=dict(wood=100000, stone=200, food=30), waiting=dict(wood=5000, stone=0, food=7))
    with env.game(save=s) as g:
        g.evaluate("Object.keys(s.bld.p).forEach(i=>{var e=s.bld.p[i];if(e.t!=1&&e.t!=11)e.l=2+(i%9)});save()")
        return raw(g)

def same(a, b, keys=FIELDS):
    def value(d, k):
        v = d.get(k)
        if k == "prog" and v:  # tav.ms to licznik czasu gry, rosnie sam
            v = dict(v, tav={x: y for x, y in v.get("tav", {}).items() if x != "ms"})
        return v
    for k in keys:
        eq(value(a, k), value(b, k), k)

@test
def awaryjna_czyta_nowe_zapisy(env):
    """Nowa -> awaryjna: budynki, poziomy, Schowek i kolejka bez zmian; powrot bez strat"""
    text = full_save(env); cur = json.loads(text)
    with env.game("awaryjna", save=text) as g:
        check(not recovery_screen(g), "ekran ratunkowy")
        eq(raw(g, "stonetown3.przed-8-0"), text, "kopia 8.0")
        g.evaluate("save()"); env.go(g, "awaryjna")
        same(saved(g), cur)
        labels = g.evaluate("[11,12,13].map(i=>el('plot'+i).querySelector('.plvl').textContent)")
        check(labels[1].startswith(str(cur["bld"]["p"]["12"]["l"])), "poziom Schowka: %s" % labels)
        env.go(g, "now")
        same(saved(g), cur)

@test
def awaryjna_przenies_zapas(env):
    """Przycisk zapasu: nic nie ginie w awaryjnej ani po powrocie"""
    text = full_save(env); cur = json.loads(text)
    with env.game("awaryjna", save=text) as g:
        g.locator("#waitBtn").click(); g.clock.run_for(500)
        moved = saved(g)
        for r in ("wood", "stone", "food"):
            eq((moved[r], moved["store"][r], moved["waiting"][r]), (total(cur, r), 0, 0), r)
        check(not g.locator("#waitBtn").is_visible(), "przycisk nie zniknal")
        env.go(g, "awaryjna"); same(saved(g), moved, ("wood", "stone", "food", "store", "waiting"))
        env.go(g, "now")
        back = saved(g)
        for r in ("wood", "stone", "food"):
            eq(total(back, r), total(cur, r), "suma " + r)
        same(back, cur, ("plots", "bld", "gems", "army"))

@test
def awaryjna_nie_burzy_nowych_budynkow(env):
    """Targowiska, Schowka i Koszar nie da sie zburzyc; poziom przezywa zburzenie Kopalni"""
    text = full_save(env); cur = json.loads(text)
    with env.game("awaryjna", save=text) as g:
        for i in (11, 12, 13):
            g.evaluate("i=>openBuild(i)", i)
            check(not g.locator("#demolishBtn").is_visible(), "mozna zburzyc pole %d" % i)
        lvl = cur["bld"]["p"]["7"]["l"]
        g.evaluate("openBuild(7);el('demolishBtn').click()")
        g.evaluate("openBuild(7);el('bld'+BUILD_ORDER.indexOf(6)).click()")
        eq(g.evaluate("[s.plots[7],s.bld.p[7].l]"), [7, lvl], "Kopalnia po odbudowie")

@test
def awaryjna_stare_zapisy_bez_zmian(env):
    """main/v73/v72 -> awaryjna -> nowa: te same dane, bez dopisywania poziomow w awaryjnej"""
    for ver in ("main", "v73", "v72"):
        text = old_save(env, ver); old = json.loads(text)
        with env.game("awaryjna", save=text) as g:
            check(not recovery_screen(g), ver)
            mid = saved(g)
            check("bld" not in mid, ver + ": dopisane poziomy")
            check(not g.locator("#waitBtn").is_visible(), ver + ": zbedny przycisk")
            same(mid, old, tuple(k for k in KEEP if k in old))
            env.go(g, "now")
            same(saved(g), mid, KEEP)

@test
def awaryjna_losowe_krolestwa(env):
    """15 losowych krolestw: godzina gry w awaryjnej i powrot, nic nie ubywa"""
    rnd = random.Random(21)
    for n in range(15):
        plots = [rnd.choice(range(14)) for _ in range(rnd.randint(3, 40))]
        s = state(lvl=rnd.randint(1, 60), plots=plots, wood=rnd.randint(0, 500000),
                  store=dict(wood=rnd.randint(0, 9999), stone=0, food=0), waiting=dict(wood=rnd.randint(0, 999), stone=0, food=0))
        with env.game(save=s) as g:
            text = raw(g)
        cur = json.loads(text)
        with env.game("awaryjna", save=text) as g:
            g.clock.run_for(65000); g.evaluate("save()"); mid = saved(g)
            env.go(g, "now"); back = saved(g)
            for r in ("wood", "stone", "food"):
                check(total(mid, r) >= total(cur, r) and total(back, r) >= total(mid, r), (n, r, plots))
            same(back, mid, ("plots", "bld"))

@test
def awaryjna_import_eksportu(env):
    """Eksport z nowej wersji da sie zaimportowac w awaryjnej"""
    text = full_save(env)
    with env.game(save=text) as g:
        export = g.evaluate("StoneSave.exportText()")
    with env.game("awaryjna", save=state()) as g:
        out = g.evaluate("t=>StoneSave.readImport(t)", export)
        check("data" in out, out.get("error"))
        same(out["data"], json.loads(text))

@test
def awaryjna_gospodarka_jak_main(env):
    """Awaryjna produkuje i liczy ceny tak samo jak main"""
    def measure(ver):
        out = []
        for lvl in (1, 30):
            with env.game(ver, save=state(lvl=lvl, plots=[1, 2, 7, 8, 9, 4, 3], mine=7, mill=5, farm=9)) as g:
                out.append(g.evaluate("""()=>{var a=[s.wood,s.stone,s.food,s.army];tick=0;produceOnline();
                    return [s.wood-a[0],s.stone-a[1],s.food-a[2],s.army-a[3],yieldStone(),yieldWood(),yieldFood(),
                    BUILDINGS.slice(0,10).map(b=>[up(b[2]),up(b[3]),up(b[4])]),BUILD_ORDER]}"""))
        return out
    eq(measure("awaryjna"), measure("main"), "gospodarka")
