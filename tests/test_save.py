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

@known_bug(2)
def kopia_przed_8_0(env):
    """Zapis, ktory ma juz poziomy (etap 7), tez dostaje nietykalna kopie przed 8.0"""
    with env.game(save=state(plots=[0, 7])) as g:
        first = raw(g)
    with env.game(save=first) as g:
        keys = g.evaluate("Object.keys(localStorage)")
        check("stonetown3.przed-8-0" in keys, "brak kopii przed 8.0")
