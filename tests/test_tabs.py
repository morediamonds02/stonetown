"""Dwie karty: prawo zapisu ma ostatnio uruchomiona."""
import json
from harness import *
from test_compat import full_save, same

def settled(env):
    with env.game(save=full_save(env)) as g:
        env.go(g); g.evaluate("save()")
        return raw(g)

def second(env, g, ver="now"):
    n = g.context.new_page()
    n.on("pageerror", lambda e: env.errors.append(str(e)))
    n.clock.install(time=T0)
    env.go(n, ver)
    return n

def blocked(g):
    g.wait_for_timeout(100)
    return g.evaluate("!!document.getElementById('ssStale')")

@test
def starsza_karta_nie_nadpisuje(env):
    """Starsza karta: komunikat od razu, zadne dzialanie ani uplyw czasu nie zmieniaja zapisu"""
    with env.game(save=state(plots=[0, 7], gems=100)) as old:
        new = second(env, old)
        check(blocked(old), "brak komunikatu w starszej karcie")
        check(not blocked(new), "nowa karta zablokowana")
        new.evaluate("s.gems=500;save()")
        # zegar emulatora jest wspolny dla kart, wiec liczymy zapisy wykonane przez starsza
        old.evaluate("""()=>{window.writes=0;var f=Storage.prototype.setItem,r=Storage.prototype.removeItem;
            Storage.prototype.setItem=function(k,v){writes++;return f.call(this,k,v)};
            Storage.prototype.removeItem=function(k){writes++;return r.call(this,k)};}""")
        old.evaluate("s.gems=1;s.wood=0;save()"); old.clock.run_for(130000)
        eq(old.evaluate("writes"), 0, "zapisy starszej karty")
        eq(saved(new)["gems"], 500, "diamenty")
        check(saved(new)["wood"] >= 100000, "drewno ze starszej karty")
        new.evaluate("s.gems=501;save()")
        eq(saved(new)["gems"], 501, "nowsza karta zapisuje dalej")

@test
def blokada_bez_zdarzenia(env):
    """Sam zapis wykrywa przejecie, nawet gdy zdarzenie przegladarki nie dotarlo"""
    with env.game(save=state(gems=100)) as g:
        g.evaluate("localStorage.setItem('stonetown3.owner','inna-karta')")
        before = raw(g)
        eq(g.evaluate("s.gems=999;StoneSave.write(s)"), False, "wynik zapisu")
        eq(raw(g), before, "zapis")
        check(blocked(g), "brak komunikatu")

@test
def odswiezenie_przejmuje_zapis(env):
    """Przycisk odswiezenia wczytuje najnowszy stan i oddaje prawo zapisu"""
    with env.game(save=state(gems=100)) as old:
        new = second(env, old)
        new.evaluate("s.gems=500;save()")
        with old.expect_navigation():
            old.locator("#ssStale button").click()
        old.clock.run_for(1500)
        eq(old.evaluate("s.gems"), 500, "wczytany stan")
        check(not blocked(old), "dalej zablokowana")
        check(blocked(new), "druga karta powinna teraz czekac na odswiezenie")
        old.evaluate("s.gems=600;save()"); new.evaluate("s.gems=1;save()")
        eq(saved(old)["gems"], 600, "diamenty")

@test
def restart_bez_falszywej_blokady(env):
    """Restart, zamkniecie kart i ponowne otwarcie nigdy nie blokuja jedynej karty"""
    with env.game(save=state(gems=100)) as g:
        for n in range(5):
            env.go(g)
            check(not blocked(g), "blokada po restarcie")
            g.evaluate("s.gems+=1;save()")
        eq(saved(g)["gems"], 105, "diamenty")
        other = second(env, g); other.close()  # druga karta otwarta i zamknieta
        env.go(g)
        check(not blocked(g), "blokada po zamknieciu drugiej karty")
        g.evaluate("s.gems=200;save()"); eq(saved(g)["gems"], 200, "diamenty")
        last = second(env, g); g.close()
        check(not blocked(last), "blokada po zamknieciu starszej")
        last.evaluate("s.gems=300;save()"); eq(saved(last)["gems"], 300, "diamenty")

@test
def pojedyncza_karta_dlugo(env):
    """Jedna karta: godzina gry, klikanie, mapa i schowanie karty nie daja blokady"""
    with env.game(save=state(plots=[0, 7, 8, 9])) as g:
        g.clock.run_for(3600000)
        g.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        g.evaluate("el('bWorld').click()"); g.clock.run_for(1000)
        check(not blocked(g), "falszywa blokada")
        eq(g.evaluate("s.gems+=1;StoneSave.write(s)"), True, "zapis")

@test
def nowa_gra_dwie_karty(env):
    """Bez wczesniejszego zapisu tez wygrywa nowsza karta"""
    with env.game() as old:
        new = second(env, old)
        check(blocked(old) and not blocked(new), "zla karta zablokowana")
        new.evaluate("s.gems=77;save()"); old.evaluate("s.gems=1;save()")
        eq(saved(new)["gems"], 77, "diamenty")

@test
def eksport_i_import_dwie_karty(env):
    """Eksport daje najnowszy stan; starsza karta nie moze zaimportowac ani przywrocic kopii"""
    text = settled(env)
    with env.game(save=text) as old:
        old.evaluate("el('lvlModal').style.display='none';el('modal').style.display='none';el('bCastle').click()")
        old.get_by_role("button", name="⬆️ Importuj zapis").click()  # okno otwarte przed druga karta
        new = second(env, old)
        new.evaluate("s.gems=500;save()")
        check(blocked(old) and not old.evaluate("!!document.getElementById('ssBox')"), "okno importu zostalo")
        out = json.loads(new.evaluate("StoneSave.exportText()"))
        eq(out["state"]["gems"], 500, "eksport w nowej karcie")
        eq(out["state"]["bld"], json.loads(text)["bld"], "poziomy w eksporcie")
        before = raw(new)
        old.evaluate("el('ssStale').remove()")  # nawet po obejsciu okna
        for name in ("⬇️ Eksportuj zapis", "⬆️ Importuj zapis", "↩️ Przywróć kopię"):
            old.evaluate("n=>[...el('panel').querySelectorAll('button')].find(b=>b.textContent==n).click()", name)
            check(not old.evaluate("!!document.getElementById('ssBox')"), name + " dziala w starszej karcie")
        eq(raw(new), before, "zapis")

@test
def import_w_nowszej_karcie(env):
    """Import w nowszej karcie zostaje; starsza nie przejmuje z powrotem sama"""
    with env.game(save=state(gems=100)) as old:
        new = second(env, old)
        new.evaluate("el('modal').style.display='none';el('lvlModal').style.display='none';el('bCastle').click()")
        new.get_by_role("button", name="⬆️ Importuj zapis").click()
        new.get_by_role("button", name="📋 Wklej tekst").click()
        new.locator("#ssText").fill(json.dumps(state(gems=4321)))
        new.get_by_role("button", name="Wczytaj").click()
        with new.expect_navigation():
            new.get_by_role("button", name="✅ Tak").click()
        new.clock.run_for(1500)
        old.clock.run_for(70000); old.evaluate("save()")
        eq(saved(new)["gems"], 4321, "diamenty po imporcie")
        check(blocked(old) and not blocked(new), "zla karta zablokowana")
        new.evaluate("s.gems+=1;save()"); eq(saved(new)["gems"], 4322, "dalszy zapis")

@test
def stara_wersja_w_drugiej_karcie(env):
    """Gdy starsza wersja gry zmieni zapis obok, nowa karta go nie nadpisuje"""
    with env.game(save=state(gems=100)) as g:
        other = second(env, g, "main")
        other.evaluate("s.gems=900;save()")
        g.evaluate("s.gems=1;save()")
        eq(saved(g)["gems"], 900, "diamenty")
        check(blocked(g), "brak komunikatu")
