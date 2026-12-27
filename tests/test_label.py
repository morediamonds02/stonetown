"""Numer wersji i podpis wlasnego zamku."""
import json
from harness import *
from test_compat import old_save

OWNED = ["7,7", "6,7", "10,3"]  # stolica, pole, zdobyty zamek
HOOK = """(()=>{window.T=[];var P=CanvasRenderingContext2D.prototype;if(!P.orig){P.orig=P.fillText;
    P.fillText=function(t){T.push(String(t));return this.orig.apply(this,arguments)}}})()"""

def open_map(g):
    g.evaluate("['modal','lvlModal'].forEach(i=>{var e=el(i);if(e)e.style.display='none'})")
    g.evaluate("el('bWorld').click()"); g.clock.run_for(500)

def tap(g, x, y):
    """Prawdziwe dotkniecie pola na mapie (najpierw przesuwa je na srodek)."""
    p = g.evaluate("""a=>{var p=center(a[0],a[1]),r=el('cv').getBoundingClientRect();
        offX+=r.width/2-p[0];offY+=r.height*0.45-p[1];drawWorld();p=center(a[0],a[1]);return [r.left+p[0],r.top+p[1]]}""", [x, y])
    g.mouse.click(*p)
    return g.evaluate("el('tileInfo').textContent")

def captions(g):
    g.evaluate(HOOK); g.evaluate("drawWorld()")
    t = g.evaluate("T")
    return [t.count("TWÓJ ZAMEK"), t.count("TWÓJ")]

@test
def numer_wersji(env):
    """Okno energii pokazuje wersje 8.0, format zapisu zostaje 1"""
    with env.game(save=state()) as g:
        text = g.evaluate("el('infoPop').textContent")
        check("Wersja 8.0" in text and "73" not in text.split("Wersja")[1], text)
        eq((saved(g)["saveVersion"], g.evaluate("StoneSave.version")), (1, 1), "format")

@test
def podpisy_zamkow(env):
    """Stolica, zamek zdobyty i obcy maja rozne podpisy; ogladanie mapy nie zmienia zapisu"""
    with env.game(save=state(owned=OWNED, nick="<b>Żółć")) as g:
        open_map(g)
        before = raw(g)
        home, got, foe = tap(g, 7, 7), tap(g, 10, 3), tap(g, 3, 11)
        check(home.startswith("🏰 Twój zamek (<b>Żółć)") and "bcy" not in home, home)
        check("Twój zdobyty zamek" in got and "bcy" not in got, got)
        check(foe.startswith("Obcy zamek") and "Twój zamek" not in foe, foe)
        eq(captions(g), [1, 1], "napisy na mapie")
        eq(raw(g), before, "zapis")

@test
def zdobycie_zamku(env):
    """Atak na obcy zamek daje to samo co w main, a potem zamek jest podpisany jako Twoj"""
    out = []
    for ver in ("main", "now"):
        with env.game(ver, save=state(army=100)) as g:
            open_map(g)
            if ver == "now":
                eq(captions(g), [1, 0], "przed")
            tap(g, 3, 11)
            g.evaluate("el('captureBtn').click()")
            out.append(g.evaluate("[s.army,s.stone,s.wood,s.food,s.gems,s.owned,s.qTiles]"))
            if ver == "now":
                g.evaluate("['modal','lvlModal'].forEach(i=>{var e=el(i);if(e)e.style.display='none'})")
                check("Twój zdobyty zamek" in tap(g, 3, 11), "podpis po zdobyciu: " + g.evaluate("el('tileInfo').textContent"))
                eq(captions(g), [1, 1], "po")
    eq(out[1], out[0], "wynik ataku")

@test
def podpisy_starsze_zapisy(env):
    """Zapisy v72, v73, main i awaryjnej: dobry podpis, te same pola i powrot bez ekranu ratunkowego"""
    for ver in ("v72", "v73", "main", "awaryjna"):
        text = old_save(env, ver); old = json.loads(text)
        with env.game(save=text) as g:
            open_map(g)
            before = raw(g)
            check("Twój zamek" in tap(g, 7, 7), ver)
            eq(raw(g), before, ver + ": zapis po obejrzeniu mapy")
            g.evaluate("save()"); new = saved(g)
            eq((new["owned"], new["saveVersion"]), (old["owned"], 1), ver)
            env.go(g, ver)
            check(not recovery_screen(g), ver + ": powrot")
            eq(saved(g)["owned"], old["owned"], ver + ": pola po powrocie")
