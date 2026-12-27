#!/usr/bin/env python3
"""python3 tests/run.py [fragment nazwy]. Kod wyjscia 0 = brak nieoczekiwanych wynikow."""
import importlib, os, sys, time, traceback
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import harness

def main():
    for name in ("test_start", "test_save", "test_compat", "test_economy", "test_valid", "test_tabs", "test_daily", "test_nick", "test_label", "test_known"):
        importlib.import_module(name)
    only = sys.argv[1] if len(sys.argv) > 1 else ""
    bad = passed = known = 0
    t0 = time.time()
    with harness.sync_playwright() as pw:
        env = harness.Env(pw)
        if only == "--zapisz-wzorzec":  # tylko po swiadomej, zatwierdzonej zmianie gospodarki
            import json, test_economy
            with open(test_economy.GOLDEN, "w", encoding="utf-8") as f:
                json.dump(test_economy.measure(env), f, ensure_ascii=False, indent=0, sort_keys=True)
            return 0
        for fn, point in harness.TESTS:
            if only not in fn.__name__:
                continue
            env.errors.clear()
            try:
                fn(env)
                check_err = env.errors[:3]
                if check_err:
                    raise AssertionError("bledy w konsoli: %s" % check_err)
                error = None
            except AssertionError as e:
                error = str(e)[:200]
            except Exception:
                error = "AWARIA TESTU: " + traceback.format_exc(limit=3)
            crashed = error is not None and error.startswith("AWARIA")
            if point is None and error is None:
                passed += 1; print("OK      ", fn.__doc__)
            elif point is not None and error is not None and not crashed:
                known += 1; print("ZNANY %d " % point, fn.__doc__, "->", error.replace("\n", " ")[:120])
            elif point is not None and error is None:
                bad += 1; print("NAPRAWIONE, przenies do zwyklych testow:", fn.__doc__)
            else:
                bad += 1; print("BLAD    ", fn.__doc__, "->", error)
        env.browser.close()
    print("\nzaliczone: %d, znane braki: %d, nieoczekiwane: %d, czas: %d s" % (passed, known, bad, time.time() - t0))
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
