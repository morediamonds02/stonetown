"""Zadania dzienne: odnawianie po zmianie dnia bez restartu."""
import datetime, json
from harness import *
from test_compat import old_save

TODAY, NEXT = "Wed Jun 10 2026", "Thu Jun 11 2026"
RES = "[s.wood,s.stone,s.food]"
DONE = dict(qDate=TODAY, qStone=30, qTiles=1, qArmy=5)  # wszystkie trzy spelnione

def quests(g):
    return g.evaluate("[s.qDate,s.qStone,s.qTiles,s.qArmy,s.qDone]")

def midnight(g, hours=13):
    g.clock.fast_forward(hours * 3600 * 1000); g.clock.run_for(2000)

def jump(g, seconds):
    g.clock.set_system_time(g.evaluate("Date.now()") / 1000 + seconds); g.clock.run_for(2000)

def plain(**kw):
    """Bez budynkow i przy poziomie 100: surowce zmieniaja sie tylko przez nagrody."""
    d = dict(lvl=100, qDate=TODAY, qStone=0, qTiles=0, qArmy=0, qDone=[0, 0, 0])
    d.update(kw)
    return state(**d)

@test
def odnawia_po_polnocy(env):
    """Po polnocy zadania odnawiaja sie bez restartu, a ekran to pokazuje"""
    with env.game(save=plain(qStone=12, qDone=[1, 1, 1])) as g:
        midnight(g)
        eq(quests(g), [NEXT, 0, 0, 0, [0, 0, 0]], "zadania")
        eq(saved(g)["qDate"], NEXT, "zapis")
        check("0/30" in g.evaluate("el('q1').textContent"), "przycisk")

@test
def ten_sam_dzien_bez_resetu(env):
    """W ciagu tego samego dnia nic sie nie zeruje, takze po restarcie o 23:59"""
    with env.game(save=plain(qStone=12, qArmy=2, qDone=[0, 1, 0])) as g:
        want = [TODAY, 12, 0, 2, [0, 1, 0]]
        g.clock.fast_forward((11 * 3600 + 59 * 60) * 1000); g.clock.run_for(2000)
        eq(quests(g), want, "przed polnoca")
        env.go(g); eq(quests(g), want, "po restarcie")

@test
def nieodebrane_przyznane_raz(env):
    """Spelnione i nieodebrane nagrody przychodza o polnocy dokladnie raz"""
    with env.game(save=plain(**DONE)) as g:
        a = g.evaluate(RES); midnight(g)
        z = g.evaluate(RES)
        eq([z[i] - a[i] for i in range(3)], [30, 30, 50], "nagrody")
        eq(quests(g), [NEXT, 0, 0, 0, [0, 0, 0]], "nowy dzien")
        g.clock.run_for(60000); env.go(g); env.go(g)
        g.evaluate("[1,2,3].forEach(i=>el('q'+i).click())")
        eq(g.evaluate(RES), z, "bez drugiej wyplaty")

@test
def odebrane_bez_dodatkowej_nagrody(env):
    """Nagrody odebrane przed polnoca zostaja i nie wracaja drugi raz"""
    with env.game(save=plain(**DONE)) as g:
        a = g.evaluate(RES)
        g.evaluate("[1,2,3,1,2,3].forEach(i=>el('q'+i).click())")
        z = g.evaluate(RES)
        eq([z[i] - a[i] for i in range(3)], [30, 30, 50], "odbior reczny")
        midnight(g)
        eq(g.evaluate(RES), z, "po polnocy")

@test
def xp_jak_przy_recznym_odbiorze(env):
    """Automatyczne przyznanie daje tyle samo XP i surowcow co klikniecie"""
    def run(click):
        with env.game(save=plain(lvl=10, **DONE)) as g:
            if click:
                g.evaluate("[1,2,3].forEach(i=>el('q'+i).click())"); g.clock.run_for(1000)
            midnight(g)
            return g.evaluate("[s.lvl,s.xp,s.wood,s.stone,s.food,s.gems]")
    eq(run(False), run(True), "stan")

@test
def klik_tuz_po_polnocy(env):
    """Klikniecie w nagrode zanim zegar odswiezy zadania nie wyplaca jej dwa razy"""
    with env.game(save=plain(**DONE)) as g:
        a = g.evaluate(RES)
        g.clock.set_system_time(datetime.datetime(2026, 6, 11, 0, 0, 1).astimezone())
        g.evaluate("el('q3').click();el('q3').click()")
        z = g.evaluate(RES)
        eq([z[i] - a[i] for i in range(3)], [30, 30, 50], "nagrody")

@test
def cofanie_zegara(env):
    """Cofniecie daty i powrot nie daja drugich zadan ani drugiej nagrody"""
    with env.game(save=plain(**DONE)) as g:
        midnight(g)
        g.evaluate("s.qArmy=5;el('q3').click()")
        want, res = quests(g), g.evaluate(RES)
        for shift in (-86400, 86400, -3 * 86400, 3 * 86400):
            jump(g, shift)
            g.evaluate("el('q3').click()")
            eq((quests(g), g.evaluate(RES)), (want, res), "po przesunieciu o %d" % shift)

@test
def strefy_czasowe(env):
    """Strefa dalej na wschod = nowy dzien; powrot na zachod nie resetuje"""
    text = json.dumps(plain(qStone=5, qDone=[0, 1, 0]))
    with env.game(save=text, tz="America/Los_Angeles") as g:
        eq(quests(g), [TODAY, 5, 0, 0, [0, 1, 0]], "Los Angeles, ten sam dzien")
    with env.game(save=text, tz="Pacific/Kiritimati") as g:
        eq(quests(g), [NEXT, 0, 0, 0, [0, 0, 0]], "Kiritimati, juz jutro")
        forward = raw(g)
    with env.game(save=forward, tz="America/Los_Angeles") as g:
        eq(g.evaluate("s.qDate"), NEXT, "powrot na zachod")

@test
def koniec_miesiaca_i_roku(env):
    """Granice miesiaca i roku"""
    for before, after in (("Sun May 31 2026", TODAY), ("Wed Dec 31 2025", TODAY), ("Tue Sep 09 2025", TODAY)):
        with env.game(save=plain(qDate=before, qDone=[1, 1, 1])) as g:
            eq(quests(g), [after, 0, 0, 0, [0, 0, 0]], before)

@test
def uspienie_telefonu(env):
    """Po uspieniu przez noc: nowe zadania, a zbiory z nieobecnosci nie przepadaja"""
    with env.game(save=plain(plots=[0, 7], qDone=[1, 1, 1], lastSeen=ms())) as g:
        jump(g, 14 * 3600)
        g.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        eq(quests(g), [NEXT, 0, 0, 0, [0, 0, 0]], "zadania")
        check(g.evaluate("s.pending.stone") > 0, "brak zbiorow offline")

@test
def starsze_zapisy(env):
    """v72, v73 i main z wczorajszymi zadaniami: nowe zadania, zasoby bez strat; powrot do main dziala"""
    for ver in ("v72", "v73", "main"):
        old = json.loads(old_save(env, ver))
        old.update(qDate="Tue Jun 09 2026", qStone=30, qDone=[0, 1, 0], qArmy=0, qTiles=0)
        with env.game(save=old) as g:
            check(not recovery_screen(g), ver)
            now = saved(g)
            eq((now["qDate"], now["qDone"]), (TODAY, [0, 0, 0]), ver)
            check(all(now[r] >= old[r] for r in ("wood", "stone", "food", "gems")), ver + ": ubylo zasobow")
            text = raw(g)
        with env.game("main", save=text) as g:
            check(not recovery_screen(g), ver + " -> main")
            eq(g.evaluate("s.qDate"), TODAY, ver + " data w main")

@test
def zapis_bez_daty(env):
    """Zapis bez daty zadan: zaczyna nowy dzien bez wyplacania czegokolwiek"""
    d = plain(**DONE); del d["qDate"]
    with env.game(save=d) as g:
        eq(g.evaluate(RES), [d["wood"], d["stone"], d["food"]], "surowce")
        eq(quests(g), [TODAY, 0, 0, 0, [0, 0, 0]], "zadania")
