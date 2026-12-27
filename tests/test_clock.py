"""Przestawianie zegara telefonu (8.0 punkt 8).
page.clock: run_for = uplyw czasu z otwarta gra; set_system_time = przestawiony zegar ALBO uspienie
(Date.now skacze, performance.now stoi), bo telefon tego nie odroznia."""
import datetime, json
from harness import *
from test_compat import old_save

H = 3600
BASE = dict(plots=[0, 7, 8, 9])
RES = "[s.wood,s.stone,s.food,s.gems]"

def now(g):
    return g.evaluate("Date.now()") / 1000

def clock(g, t):
    g.clock.set_system_time(t); g.clock.run_for(1500)

def close(g):
    g.evaluate("['modal','lvlModal'].forEach(i=>{var e=el(i);if(e)e.style.display='none'})")

def collect(g):
    """Odbiera okienko zbiorow, jesli jest."""
    for _ in range(4):
        if g.evaluate("el('modal').style.display=='flex'"):
            g.evaluate("el('mOk').click()"); g.clock.run_for(300)
    close(g)

def bubbles(g):
    return g.evaluate("document.querySelectorAll('.bubble').length")

def pop(g):
    g.evaluate("document.querySelectorAll('.bubble').forEach(b=>b.click())"); g.clock.run_for(600)

def city(g):
    g.evaluate("el('cityBtn').click()")

def text(g):
    return g.evaluate("el('cityPanel').textContent")

@test
def przod_cofniecie_przod(env):
    """Zegar w przod, cofniety i znowu w przod nie daje drugiej porcji zbiorow ani energii"""
    with env.game(save=state(**BASE)) as g:
        start = now(g)
        clock(g, start + 9 * H); collect(g)
        first = g.evaluate(RES)
        for _ in range(5):
            clock(g, start)
            g.evaluate("s.energy=0")
            clock(g, start + 9 * H)
            eq(g.evaluate("[s.pending.stone,s.pending.wood,s.pending.food]"), [0, 0, 0], "druga porcja")
            check(g.evaluate("s.energy") < 5, "energia z powtorzonego czasu")
        check(all(a >= b for a, b in zip(g.evaluate(RES), first)), "zasoby zmalaly")
        clock(g, start + 11 * H)  # dalej niz kiedykolwiek: liczy sie tylko nowe 2 h
        got = g.evaluate("s.pending.stone")
    with env.game(save=state(**BASE)) as g:
        clock(g, now(g) + 2 * H)
        want = g.evaluate("s.pending.stone")
        # kilkanascie sekund rozegranych po cofnieciu moze zabrac jedna minute
        check(want * 0.98 <= got <= want, "nowe 2 godziny: %s z %s" % (got, want))

@test
def babelki(env):
    """Babelki: przestawianie zegara tam i z powrotem nie daje ich drugi raz; po cofnieciu dalej rosna"""
    with env.game(save=state(**BASE)) as g:
        start = now(g); close(g)
        eq(bubbles(g), 3, "na starcie"); pop(g)
        clock(g, start + 70); eq(bubbles(g), 3, "po 70 s"); pop(g)
        for _ in range(4):
            clock(g, start); eq(bubbles(g), 0, "po cofnieciu")
            clock(g, start + 70); eq(bubbles(g), 0, "ponowne przesuniecie")
        clock(g, start - 30 * 24 * H)
        g.clock.run_for(62000)
        eq(bubbles(g), 3, "cofniety o miesiac: babelki wracaja po minucie gry")

@test
def liczniki(env):
    """Karawana, oblezenie, smok, atak, rywal i budowa: cofniety zegar ich nie wydluza"""
    end = ms() + 600000
    s = state(lvl=50, army=500, cd=dict(car=end, siege=end, mag=end), bossHp=0, bossAt=end,
              rivalCd={"x": end}, nextAtk=end, atkRival="x", wip={"5": ms() + 10000}, plots=[0, 7, 0, 0, 0, 8])
    with env.game(save=s) as g:
        close(g)
        clock(g, now(g) - 24 * H)
        check(g.evaluate("s.cd.car-gameNow()") <= 600000, "karawana wydluzona")
        g.clock.run_for(9000)
        eq(g.evaluate("Object.keys(s.wip).length"), 0, "budowa stoi")
        g.clock.run_for(600000); close(g)
        eq(g.evaluate("[s.cd.car,s.cd.siege,s.cd.mag].map(t=>t<=gameNow())"), [True] * 3, "liczniki miasta")
        check(g.evaluate("s.bossHp") > 0, "smok nie wrocil")

@test
def dni_w_przod_i_w_tyl(env):
    """Prezent, klan, smok, zadania: po cofnieciu daty nie ma drugiej nagrody, nowy dzien dziala"""
    with env.game(save=state(lvl=100, clan="A")) as g:
        start = now(g); close(g); city(g)
        def take():
            g.evaluate("""()=>{el('giftBtn').click();[...el('cityPanel').querySelectorAll('button')]
                .filter(b=>/Zbiórka klanu:|Nakarm smoka/.test(b.textContent)).forEach(b=>b.click())}""")
            g.clock.run_for(500); collect(g); city(g)
            return g.evaluate("[s.giftDay,s.clanDay,s.petDay]")
        day1 = take()
        clock(g, start + 24 * H); collect(g); city(g)
        day2 = take()
        check(all(a != b for a, b in zip(day1, day2)), "nowy dzien: %s" % day2)
        qdate = g.evaluate("s.qDate")
        for t in (start - 48 * H, start, start + 24 * H):
            clock(g, t); collect(g); city(g)
            res = g.evaluate(RES)
            eq(take(), day2, "dni po przestawieniu")
            eq((g.evaluate(RES), g.evaluate("s.qDate")), (res, qdate), "druga nagroda")
        clock(g, start + 48 * H); collect(g); city(g)
        check(all(a != b for a, b in zip(day2, take())), "kolejny prawdziwy dzien")

@test
def limit_handlu_i_tawerny(env):
    """Limit 10 handli z XP i 8 diamentow Tawerny nie odnawia sie przez cofniecie daty"""
    with env.game(save=state(lvl=20, plots=[3], tradeDay="Wed Jun 10 2026", trades=10)) as g:
        close(g); start = now(g)
        g.evaluate("var t=tavDay();t.n=8")
        for t in (start - 24 * H, start):
            clock(g, t)
            eq(g.evaluate("[tavDay().n,dayDone(s.tradeDay)]"), [8, True], "limity")
        clock(g, start + 24 * H)
        eq(g.evaluate("[tavDay().n,dayDone(s.tradeDay)]"), [0, False], "nowy dzien")

@test
def restart(env):
    """Cofniety zegar i restart gry: nic nie ginie, nic nie dubluje sie, liczniki ida dalej"""
    with env.game(save=state(**BASE)) as g:
        start = now(g)
        clock(g, start + 9 * H); collect(g); pop(g)
        before = g.evaluate(RES)
        g.clock.set_system_time(start); env.go(g); collect(g)
        eq(g.evaluate(RES), before, "zasoby po restarcie")
        eq(bubbles(g), 0, "babelki od razu")
        g.clock.run_for(62000); eq(bubbles(g), 3, "babelki po minucie")
        g.clock.set_system_time(start + 9 * H); env.go(g)
        eq(g.evaluate("[s.pending.stone,el('modal').style.display=='flex']"), [0, False], "druga porcja po restarcie")

@test
def uspienie(env):
    """Uspienie telefonu i zamkniecie gry licza sie tak jak przed punktem 8"""
    out = []
    for ver in ("poprzednia", "now"):
        with env.game(ver, save=state(**BASE)) as g:
            clock(g, now(g) + 3 * H)
            asleep = g.evaluate("[s.pending.wood,s.pending.stone,s.pending.food,s.energy]")
            collect(g)
            g.clock.set_system_time(now(g) + 5 * H); env.go(g, ver)
            out.append((asleep, g.evaluate("[s.pending.wood,s.pending.stone,s.pending.food]")))
    eq(out[1], out[0], "zbiory")
    check(out[1][0][1] > 0 and out[1][1][1] > 0, "brak zbiorow")

@test
def strefa_i_czas_letni(env):
    """Zmiana strefy i czasu letniego/zimowego: ani blokady, ani podwojnych nagrod"""
    for at, what in ((datetime.datetime(2026, 3, 29, 1, 50), "letni"), (datetime.datetime(2026, 10, 25, 2, 50), "zimowy")):
        s = state(lastSeen=ms(at), nextAtk=ms(at) + 10**10, **BASE)
        with env.game(save=s, at=at) as g:
            close(g); pop(g)
            g.clock.run_for(20 * 60 * 1000)
            eq((bubbles(g), g.evaluate("Math.abs(gameNow()-Date.now())<2000")), (3, True), what)
    # nowa strefa to nowa karta z ta sama chwila; najpierw na zachod, potem daleko na wschod i z powrotem
    at = datetime.datetime(2026, 6, 10, 23, 30)
    s = state(lastSeen=ms(at), nextAtk=ms(at) + 10**10, giftDay="Wed Jun 10 2026", qDate="Wed Jun 10 2026")
    text_ = json.dumps(s); seen = []
    for tz in ("Europe/London", "Pacific/Kiritimati", "Europe/Warsaw"):
        with env.game(save=text_, at=at, tz=tz) as g:
            seen.append(g.evaluate("[!dayDone(s.giftDay),s.pending.stone]"))
            if tz == "Pacific/Kiritimati":
                g.evaluate("el('giftBtn').click()"); g.clock.run_for(500)
            g.evaluate("save()"); text_ = raw(g)
    eq(seen, [[False, 0], [True, 0], [False, 0]], "prezent i zbiory")

@test
def przywrocenie_i_import(env):
    """Import po cofnieciu zegara nie cofa czasu gry, wiec nie odnawia zbiorow"""
    with env.game(save=state(**BASE)) as g:
        start = now(g)
        clock(g, start + 9 * H); collect(g)
        export = g.evaluate("StoneSave.exportText()")
        g.clock.set_system_time(start); env.go(g)
        data = json.loads(export)["state"]; data["lastSeen"] = ms()
        g.evaluate("el('bCastle').click()")
        g.get_by_role("button", name="⬆️ Importuj zapis").click()
        g.get_by_role("button", name="📋 Wklej tekst").click()
        g.locator("#ssText").fill(json.dumps(data))
        g.get_by_role("button", name="Wczytaj").click()
        g.get_by_role("button", name="✅ Tak").click(); g.wait_for_load_state(); g.clock.run_for(1500)
        check(saved(g)["lastSeen"] >= (start + 9 * H) * 1000, "czas gry cofniety")
        clock(g, start + 9 * H)
        eq(g.evaluate("s.pending.stone"), 0, "zbiory po imporcie")

@test
def starsze_zapisy_i_powrot(env):
    """v72, v73, main, awaryjna: po zmianie zegara nic nie ginie, a starsza wersja czyta zapis"""
    for ver in ("v72", "v73", "main", "awaryjna"):
        text_ = old_save(env, ver); old = json.loads(text_)
        with env.game(save=text_) as g:
            check(not recovery_screen(g), ver)
            start = now(g); collect(g)
            clock(g, start - 24 * H); collect(g)
            new = saved(g)
            for k in ("wood", "stone", "food", "gems", "army"):
                check(new[k] >= old[k], "%s: ubylo %s" % (ver, k))
            eq((new["plots"], new["owned"], new["saveVersion"]), (old["plots"], old["owned"], 1), ver)
            env.go(g, ver)
            check(not recovery_screen(g), ver + ": powrot")
            eq(saved(g)["owned"], old["owned"], ver + ": pola po powrocie")
