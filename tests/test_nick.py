"""Nick, klan i nazwy z zapisu sa zawsze zwyklym tekstem."""
import json
from harness import *

# krotkie, zeby limit dlugosci ich nie obcial: chroni musi samo wyswietlanie
NICKS = ['<b id=zle>a</b>', '<img src=x id=q>', '<svg onload=X=1>', '"\'><i id=zle>', '<!--', '&lt;b&gt;',
         'Zażółć gęślą', 'Kot<3 & "Pies"', "O'Neil", 'Król 👑 🧝‍♂️']
RIVAL = '<img src=x onerror=X=1>'

def injected(g):
    """Ile elementow z tekstu gracza powstalo na stronie i czy wykonal sie skrypt."""
    g.wait_for_timeout(100)
    return g.evaluate("""[window.X===undefined,
        document.querySelectorAll('#zle,#q,[onload],[onerror],.rankRow img,.rankRow svg,.rankRow i,#sheet img,#sheet i').length]""")

def clean_page(g, what):
    eq(injected(g), [True, 0], what)

def quiet(g):
    g.evaluate("['modal','lvlModal'].forEach(i=>{var e=el(i);if(e)e.style.display='none'})")

@test
def ranking_i_profil(env):
    """Ranking, przycisk profilu i mapa pokazuja nick doslownie (poziom 10 i Legenda)"""
    for lvl in (10, 100):
        for nick in NICKS:
            with env.game(save=state(lvl=lvl, nick=nick)) as g:
                quiet(g)
                g.evaluate("el('bCastle').click()")
                rows = g.evaluate("[...document.querySelectorAll('.rankRow span')].map(e=>e.textContent)")
                check(any(nick + (" 👑" if lvl == 100 else " 🏰") in r for r in rows), "ranking %r: %s" % (nick, rows))
                check(("👑 " + nick + " · ") in g.evaluate("el('nickBtn').textContent"), "profil %r" % nick)
                g.evaluate("""window.T=[];var f=CanvasRenderingContext2D.prototype.fillText;
                    CanvasRenderingContext2D.prototype.fillText=function(t){T.push(String(t));return f.apply(this,arguments)};
                    el('bWorld').click()""")
                g.clock.run_for(1000)
                check(any(t.startswith(nick + " · Pola") for t in g.evaluate("T")), "mapa %r" % nick)
                clean_page(g, "%r poziom %d" % (nick, lvl))
                eq(saved(g)["nick"], nick, "zapisany nick")

@test
def napastnik_i_zemsta(env):
    """Nazwa napastnika z zapisu: alarm, obrona muru, licznik ataku i zemsta bez HTML"""
    for name in (RIVAL, '<b id=zle>x</b>', 'Łódź & "Syn"'):
        with env.game(save=state(lvl=10, atkRival=name, revenge=name, revengeDef=50, atkPower=5)) as g:
            quiet(g)
            g.evaluate("el('bCastle').click()")
            for box in ("atkInfo", "revengeBtn"):
                check(name in g.evaluate("i=>el(i).textContent", box), box + " " + name)
            g.evaluate("enemyAttack()")
            check(name in g.evaluate("el('sheet').textContent"), "alarm " + name)
            clean_page(g, "alarm " + name)
            g.get_by_text("Bronię muru").click(); g.clock.run_for(500)
            eq(g.evaluate("el('wTitle').textContent"), "Obrona przed " + name, "tytul bitwy")
            clean_page(g, "bitwa " + name)

@test
def klan(env):
    """Nazwa klanu (z zapisu i wpisana) jest zwyklym tekstem"""
    for name in ('<img src=x id=q>', '<b id=zle>Orły</b>', 'Żbiki "1"'):
        with env.game(save=state(lvl=100, clan=name)) as g:
            quiet(g); g.evaluate("el('cityBtn').click()")
            check(("Klan: " + name) in g.evaluate("el('cityPanel').textContent"), "panel " + name)
            clean_page(g, name)
            g.once("dialog", lambda d: d.accept("<i id=zle>Nowy\u202e"))
            g.get_by_text("Zmień nazwę klanu").click()
            eq(saved(g)["clan"], "<i id=zle>Nowy", "wpisany klan")
            clean_page(g, "po zmianie " + name)

@test
def wpisywanie_nicku(env):
    """Okno zmiany nicku: limit 16 znakow, bez niewidocznych znakow, emoji nie sa przecinane"""
    cases = [("  Zażółć  ", "Zażółć"), ("<script>X=1</script>", "<script>X=1</scr"), ("A\u202eB\x00C\nD\ud800", "ABCD"),
             ("1234567890123456789", "1234567890123456"), ("123456789012345👑👑", "123456789012345👑"),
             ("🧝‍♂️ Elf", "🧝‍♂️ Elf"), ("   ", "StoneKing"), ("\u202e\x01", "StoneKing")]
    for typed, want in cases:
        with env.game(save=state()) as g:
            quiet(g)
            g.evaluate("t=>{window.prompt=()=>t;el('nickBtn').click()}", typed)
            eq(saved(g)["nick"], want, "wpisane %r" % typed)
            clean_page(g, repr(typed))

@test
def zapisany_nick_bez_zmian(env):
    """Istniejacy nick (takze za dlugi lub dziwny) zostaje w zapisie; na ekranie jest skrocony"""
    for nick, shown in (("Bardzo Długi Nick Gracza 123", "Bardzo Długi Nic"), ("A\u202eB", "AB"), ("Kot<3", "Kot<3")):
        with env.game(save=state(nick=nick)) as g:
            quiet(g)
            env.go(g); g.evaluate("save()")
            eq(saved(g)["nick"], nick, "zapis")
            check(("👑 " + shown + " · ") in g.evaluate("el('nickBtn').textContent"), "ekran %r" % nick)

@test
def eksport_import_nicku(env):
    """Eksport i import zachowuja nick; okno potwierdzenia pokazuje go jako tekst"""
    for nick in NICKS:
        with env.game(save=state(nick=nick)) as g:
            text = g.evaluate("StoneSave.exportText()")
            eq(g.evaluate("t=>StoneSave.readImport(t).data.nick", text), nick, "import %r" % nick)
    with env.game(save=state()) as g:
        quiet(g); g.evaluate("el('bCastle').click()")
        g.get_by_role("button", name="⬆️ Importuj zapis").click()
        g.get_by_role("button", name="📋 Wklej tekst").click()
        g.locator("#ssText").fill(json.dumps(state(nick=NICKS[1])))
        g.get_by_role("button", name="Wczytaj").click()
        check(NICKS[1] in g.evaluate("el('ssBox').textContent"), "potwierdzenie")
        clean_page(g, "potwierdzenie importu")

@test
def zaproszenie(env):
    """Zaproszenie: nick w tekscie i linku; nazwa z linku ?ref pokazana jako tekst i skrocona"""
    with env.game(save=state(nick='<b>Ż & "x"\ud800')) as g:
        quiet(g)
        g.evaluate("navigator.share=d=>{window.SH=d;return Promise.resolve()};window.Telegram=undefined")
        g.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Zaproś')).click()")
        d = g.evaluate("window.SH")
        check(d and '<b>Ż & "x"' in d["text"] and "ref=%3Cb%3E%C5%BB" in (d["text"] + str(d.get("url"))), d)
    with env.game() as g:
        g.evaluate("localStorage.clear()")
        g.goto(env.url + "now/index.html?ref=%3Cimg%20src%3Dx%20id%3Dq%3E" + "A" * 300); g.clock.run_for(1500)
        msg = g.evaluate("el('msg').textContent")
        check("<img src=x id=q>" in msg and "AAAA" not in msg, msg)
        clean_page(g, "ref")
