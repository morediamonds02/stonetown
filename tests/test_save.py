import json
from harness import *

RICH = dict(plots=[0, 7, 8, 9, 11, 12, 13], wood=500000, stone=400000, food=300000,
            store=dict(wood=1234, stone=0, food=0), waiting=dict(wood=55, stone=0, food=0))

@test
def eksport_import(env):
    """Eksport i import oddaja ten sam stan"""
    with env.game(save=state(**RICH)) as g:
        text = g.evaluate("StoneSave.exportText()")
        out = g.evaluate("t=>StoneSave.readImport(t)", text)
        check("data" in out, "import odrzucil wlasny eksport: %s" % out.get("error"))
        eq(out["data"], saved(g), "dane po imporcie")

@test
def zly_plik_nic_nie_zmienia(env):
    """Uszkodzone i obce pliki sa odrzucane przy imporcie"""
    bad = ["", "{", '{"app":"inna"}', json.dumps(state(saveVersion=2)), json.dumps(state(wood=-5)),
           json.dumps(state(wood="100")), json.dumps(state(plots=[99]))]
    with env.game(save=state()) as g:
        before = raw(g)
        for t in bad:
            check("error" in g.evaluate("t=>StoneSave.readImport(t)", t), "przyjety zly plik: " + t[:60])
        eq(raw(g), before, "zapis po odrzuconych importach")

@test
def uszkodzony_zapis_nietkniety(env):
    """Uszkodzony zapis: ekran ratunkowy, nic nie jest nadpisane"""
    with env.game(save="{zepsute") as g:
        check(recovery_screen(g), "brak ekranu ratunkowego")
        g.clock.run_for(70000)
        eq(raw(g), "{zepsute", "glowny zapis")
        eq(raw(g, "stonetown3.broken"), "{zepsute", "kopia uszkodzonego")

@test
def kopia_sprzed_poziomow_nietykalna(env):
    """Pierwszy zapis sprzed poziomow budynkow ma kopie, ktorej nic nie nadpisuje"""
    first = json.dumps(state(plots=[0, 7]))
    with env.game(save=first) as g:
        eq(raw(g, "stonetown3.przed-poziomami"), first, "kopia")
        g.evaluate("s.gems+=5;save()"); env.go(g); env.go(g)
        eq(raw(g, "stonetown3.przed-poziomami"), first, "kopia po kolejnych uruchomieniach")

@test
def kopia_przed_8_0(env):
    """Zapis, ktory ma juz poziomy (etap 7), tez dostaje nietykalna kopie przed 8.0"""
    with env.game(save=state(plots=[0, 7])) as g:
        first = raw(g)
    with env.game(save=first) as g:
        keys = g.evaluate("Object.keys(localStorage)")
        check("stonetown3.przed-8-0" in keys, "brak kopii przed 8.0")

FIRST = "stonetown3.przed-8-0"

def leveled(env):
    """Zapis z poziomami budynkow, Schowkiem, Targowiskiem i Koszarami."""
    with env.game(save=state(**RICH)) as g:
        g.evaluate("[1,2,3,5,6].forEach(i=>{if(i!=4&&s.bld.p[i])s.bld.p[i].l=i+3});save()")
        return raw(g)

@test
def kopia_8_0_wierna_i_nietykalna(env):
    """Kopia 8.0 jest identyczna z zapisem i nic jej nie nadpisuje: gra, restart, import, powrot do main"""
    first = leveled(env)
    with env.game(save=first) as g:
        eq(raw(g, FIRST), first, "kopia po pierwszym uruchomieniu")
        g.evaluate("s.gems+=50;s.wood-=1000;save()"); g.clock.run_for(70000); env.go(g); env.go(g)
        eq(raw(g, FIRST), first, "kopia po grze i restartach")
        with g.expect_navigation():
            g.evaluate("""()=>{StoneSave.exportText();var d=JSON.parse(localStorage.getItem('stonetown3'));d.gems=1;
                localStorage.setItem('stonetown3.epoch','x');localStorage.setItem('stonetown3',JSON.stringify(d));location.reload()}""")
        g.clock.run_for(1500)
        eq(raw(g, FIRST), first, "kopia po podmianie zapisu")
        env.go(g, "main"); env.go(g)
        eq(raw(g, FIRST), first, "kopia po odwiedzeniu main")

@test
def kopia_8_0_nowa_gra_i_uszkodzony(env):
    """Uszkodzony zapis nie trafia do kopii 8.0; kopia zostaje po rozpoczeciu od nowa"""
    with env.game(save="{zepsute") as g:
        eq(raw(g, FIRST), None, "kopia z uszkodzonego zapisu")
    first = leveled(env)
    with env.game(save=first) as g:
        g.evaluate("localStorage.setItem('stonetown3','{zepsute')")
        g.evaluate("localStorage.setItem('stonetown3.epoch','x')"); env.go(g)
        check(recovery_screen(g), "brak ekranu ratunkowego")
        g.get_by_text("Zacznij od nowa").click(); g.get_by_role("button", name="✅ Tak").click(); g.clock.run_for(1500); env.go(g)
        eq(raw(g, FIRST), first, "kopia po nowej grze")

@test
def przywrocenie_kopii_8_0(env):
    """Przywrocenie kopii 8.0 oddaje poziomy, Schowek, kolejke i budynki"""
    first = leveled(env); want = json.loads(first)
    with env.game(save=first) as g:
        g.evaluate("s.plots=s.plots.map(()=>0);s.store={wood:0,stone:0,food:0};s.waiting={wood:0,stone:0,food:0};s.wood=5;save()")
        env.go(g)
        g.locator("#bCastle").click(); g.get_by_text("Przywróć kopię").click()
        g.get_by_text("Zapis sprzed 8.0").click()
        with g.expect_navigation():
            g.get_by_role("button", name="✅ Tak").click()
        g.clock.run_for(1500)
        now = saved(g)
        for k in ("plots", "bld", "store", "waiting", "wood", "stone", "food", "gems", "army"):
            eq(now.get(k), want.get(k), k)
        eq(raw(g, FIRST), first, "kopia po przywroceniu")
