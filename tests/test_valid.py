import copy, json, random
from harness import *
from test_compat import full_save, old_save, same, total

FIXCOPY = "stonetown3.przed-naprawa"

def good(env):
    d = json.loads(full_save(env))
    d["prog"].update(claimed=["q01", "a-bud-1", "cos-nowego"], recz=1234)
    d["qDone"] = [1, 0, 1]
    with env.game(save=d) as g:  # najpierw nagrody XP za te dane, zeby zapis byl ustalony
        env.go(g); g.evaluate("save()")
        return json.loads(raw(g))

def rejected(env, saves):
    with env.game(save=state()) as g:
        before = raw(g)
        out = [name for name, d in saves if "error" not in g.evaluate("t=>StoneSave.readImport(t)", json.dumps(d))]
        eq(raw(g), before, "zapis po imporcie")
        eq(out, [], "przyjete bledne pliki")

def broken(d):
    """(nazwa, zapis z jednym bledem)"""
    plot = "12"
    cases = [("store tekst", ("store", "wood"), "500"), ("store minus", ("store", "wood"), -1),
             ("store lista", ("store",), [1]), ("waiting tekst", ("waiting", "food"), "7"),
             ("waiting obiekt", ("waiting", "food"), {}), ("poziom tekst", ("bld", "p", plot, "l"), "6"),
             ("poziom ulamek", ("bld", "p", plot, "l"), 2.5), ("poziom zero", ("bld", "p", plot, "l"), 0),
             ("bld.v tekst", ("bld", "v"), "1"), ("keep tekst", ("bld", "keep"), {"7-2": "4"}),
             ("claimed obiekt", ("prog", "claimed"), {}), ("claimed liczby", ("prog", "claimed"), [1]),
             ("recz tekst", ("prog", "recz"), "10"), ("tav.n tekst", ("prog", "tav", "n"), "8"),
             ("best tekst", ("best", "up"), "18"), ("budynek tekst", ("plots", 1), "1"),
             ("surowiec tekst", ("wood",), "5"), ("surowiec minus", ("gems",), -3),
             ("pending tekst", ("pending", "food"), "1"), ("qDone tekst", ("qDone",), ["1", 0, 0])]
    for name, path, value in cases:
        x = copy.deepcopy(d); node = x
        for k in path[:-1]:
            node = node[k]
        node[path[-1]] = value
        yield name, x

@test
def import_odrzuca_zle_typy(env):
    """Import: 20 rodzajow blednych danych jest odrzucanych, obecny zapis zostaje"""
    rejected(env, broken(good(env)))

@test
def import_przyjmuje_poprawne(env):
    """Import: eksporty z v72, v73, main, awaryjnej i nowej sa przyjmowane"""
    exports = []
    for ver in ("main", "v73", "awaryjna"):
        with env.game(ver, save=old_save(env, ver)) as g:
            exports.append((ver, g.evaluate("StoneSave.exportText()")))
    text72 = old_save(env, "v72")
    exports.append(("v72", text72))
    text = json.dumps(good(env))
    for ver in ("now", "awaryjna"):
        with env.game(ver, save=text) as g:
            exports.append((ver + " pelny", g.evaluate("StoneSave.exportText()")))
    with env.game("awaryjna", save=text) as g:
        g.evaluate("el('lvlModal').style.display='none';el('modal').style.display='none';el('waitBtn').click()")
        exports.append(("po przeniesieniu zapasu", g.evaluate("StoneSave.exportText()")))
    with env.game(save=state()) as g:
        for name, t in exports:
            out = g.evaluate("t=>StoneSave.readImport(t)", t)
            check("data" in out, "%s odrzucony: %s" % (name, out.get("error")))

@test
def poprawny_zapis_bez_naprawy(env):
    """Poprawny zapis nie jest naprawiany ani zmieniany"""
    text = json.dumps(good(env))
    with env.game(save=text) as g:
        eq(raw(g, FIXCOPY), None, "zbedna kopia naprawy")
        same(saved(g), json.loads(text))
    for ver in ("main", "v73", "v72"):
        with env.game(save=old_save(env, ver)) as g:
            eq(raw(g, FIXCOPY), None, ver)

@test
def tekst_z_liczba_nie_traci_wartosci(env):
    """Wczytanie: liczby zapisane tekstem zostaja liczbami, zasoby i poziomy bez strat"""
    want = good(env); x = copy.deepcopy(want)
    for r in ("wood", "stone", "food"):
        x["store"][r] = str(x["store"][r]); x["waiting"][r] = str(x["waiting"][r])
    for e in x["bld"]["p"].values():
        e.update(l=str(e["l"]), n=str(e["n"]), t=str(e["t"]))
    x["bld"]["v"] = "1"
    x["plots"] = [str(t) for t in x["plots"]]
    x.update(gems=str(x["gems"]), army=str(x["army"]), lvl=str(x["lvl"]))
    x["prog"]["recz"] = "1234"; x["qDone"] = ["1", "0", "1"]
    text = json.dumps(x)
    with env.game(save=text) as g:
        eq(raw(g, FIXCOPY), text, "kopia oryginalu")
        now = saved(g)
        same(now, want, ("plots", "bld", "store", "waiting", "gems", "army", "lvl", "wood", "stone", "food"))
        eq((now["prog"]["recz"], now["qDone"], now["prog"]["claimed"]),
           (1234, [1, 0, 1], want["prog"]["claimed"]), "zadania i osiagniecia")

@test
def smieci_nie_zatrzymuja_gry(env):
    """Wczytanie: nieczytelne wartosci nie psuja gry i nie ruszaja pozostalych zasobow"""
    d = good(env)
    for name, x in broken(d):
        if name in ("surowiec tekst",):
            continue
        text = json.dumps(x)
        with env.game(save=text) as g:
            check(not recovery_screen(g), name)
            g.clock.run_for(65000); g.evaluate("save()")
            now = saved(g)
            for r in ("wood", "stone", "food"):
                field = {"store tekst": "store", "store minus": "store", "store lista": "store",
                         "waiting tekst": "waiting", "waiting obiekt": "waiting"}.get(name)
                if not field:
                    check(total(now, r) >= total(d, r), "%s: ubylo %s %s -> %s" % (name, r, total(d, r), total(now, r)))
                else:
                    check(now[r] >= d[r], "%s: ubylo %s w magazynie" % (name, r))
            check(all(isinstance(now[r], (int, float)) for r in ("wood", "stone", "food", "gems")), name)

@test
def losowe_smieci(env):
    """60 losowo uszkodzonych zapisow: gra zawsze startuje, surowce w magazynie nie maleja"""
    d = good(env); rnd = random.Random(3)
    junk = ["abc", "", "12", None, [], {}, -1, 2.5, True, "1e3", [1, 2]]
    paths = [("store",), ("waiting",), ("store", "wood"), ("bld",), ("bld", "p"), ("bld", "keep"), ("bld", "p", "7"),
             ("bld", "p", "7", "l"), ("prog",), ("prog", "tav"), ("prog", "claimed"), ("qDone",), ("best",),
             ("pending",), ("wip",), ("bubbleAt",), ("gems",), ("army",), ("lvl",), ("energy",), ("qArmy",)]
    for n in range(60):
        x = copy.deepcopy(d)
        path, value = rnd.choice(paths), rnd.choice(junk)
        node = x
        for k in path[:-1]:
            node = node[k]
        node[path[-1]] = value
        with env.game(save=x) as g:
            check(not recovery_screen(g), (path, value))
            g.clock.run_for(2000); g.evaluate("save()")
            now = saved(g)
            check(all(now[r] >= d[r] for r in ("wood", "stone", "food")), (path, value, [now[r] for r in ("wood", "stone", "food")]))
