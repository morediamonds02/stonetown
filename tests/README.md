# Testy Stone Town

    python3 tests/run.py            # wszystkie, ok. 1 minuty
    python3 tests/run.py offline    # tylko testy z "offline" w nazwie

Wymagania: Python 3.12+, git (pelna historia i galezie kopia-v72, kopia-v73, etap-8-0-awaryjna), `playwright` z Chromium.

- Testy uzywaja wylacznie sztucznych zapisow i emulatora telefonu. Nie zastepuja testu na prawdziwym Androidzie.
- "ZNANY n" to opisany blad, ktory naprawi punkt n planu 8.0. Po naprawie zamien `@known_bug(n)` na `@test`.
- `golden_economy.json` to wzorzec produkcji i cen. Nadpisuje sie go tylko po zatwierdzonej zmianie gospodarki:
  `python3 tests/run.py --zapisz-wzorzec`.
