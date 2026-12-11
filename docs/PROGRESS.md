# ChurchApp – postęp prac (redesign „B”)

Branch: `feature/ui-redesign-b` · ostatnia aktualizacja: 11.12.2026

Cel etapu: nowy front w stylu „B · Ciemny grafik sal” (projekt na canvasie), motyw jasny/ciemny, wybór koloru akcentu, język PL/EN, najnowszy Angular, porządki w kodzie.
**Zasada:** front dostosowuje się do obecnego backendu (`reservation-api`), bez zmian w kontrakcie API.

Legenda: ✅ zrobione · 🔄 w trakcie · ⏳ następne · 💡 pomysł

---

## 1. Zrobione

- ✅ Przegląd projektu i projekt UI (3 kierunki, wybrany B).
- ✅ Utworzony branch `feature/ui-redesign-b`.
- ✅ Usunięte nieużywane zależności: `@fullcalendar/*`, `bcryptjs`, `@ngrx/router-store`.

## 2. W trakcie

- 🔄 Upgrade Angulara 18 → 22 krok po kroku (`ng update`), osobny commit na każdą wersję główną.

## 3. Następne kroki (kolejność wykonania)

1. ⏳ Angular 19 → 20 → 21 → 22, NgRx do tej samej wersji, przejście na builder `@angular/build`.
2. ⏳ Porządki w konfiguracji: poprawne `fileReplacements` dla środowisk (dziś zawsze używany jest `environment.ts`), konfiguracja `mock`.
3. ⏳ Tryb danych testowych (mock): interceptor HTTP odpowiadający na te same endpointy co backend, dane w `localStorage`.
4. ⏳ Motyw: jasny / ciemny / systemowy + kolor akcentu (zapamiętywane w przeglądarce).
5. ⏳ Język PL / EN (przełączany w locie, zapamiętywany).
6. ⏳ Nowy UI: nagłówek + nawigacja (desktop) i dolne menu (mobile).
7. ⏳ Grafik sal (dzień: sale × godziny) + panel szczegółów rezerwacji.
8. ⏳ Nowa rezerwacja – kreator w 3 krokach (termin → sale → szczegóły) ze sprawdzaniem konfliktów.
9. ⏳ Lista rezerwacji z filtrami (sala, typ, status, zakres dat, wyszukiwanie).
10. ⏳ Logowanie / rejestracja w nowym stylu.
11. ⏳ Panel admina (w granicach tego, co daje obecny backend).
12. ⏳ Usunięcie Angular Material (własne komponenty, mniejszy bundle).
13. ⏳ Build produkcyjny + sprawdzenie w przeglądarce (desktop i mobile).

## 4. Zadania do backendu

Rzeczy, których front potrzebuje, a obecne API ich nie daje. Do zrobienia przy podmianie backendu.

| # | Zadanie | Dlaczego |
|---|---------|----------|
| B1 | Endpointy użytkowników: `GET /users`, `PATCH /users/:id` (rola), `DELETE /users/:id`, reset hasła, blokada na N dni | Panel admina ma dziś tylko szkielet – brak danych o użytkownikach |
| B2 | Weryfikacja tokena po stronie API (nagłówek `Authorization: Bearer …`) i sprawdzanie ról przy PATCH/DELETE | Dziś każdy, kto zna endpoint, może zmieniać i usuwać rezerwacje |
| B3 | Sprawdzanie konfliktów terminów na serwerze (ta sama sala, nakładające się godziny) | Dziś konflikt sprawdza tylko front – dwie osoby naraz mogą zarezerwować to samo |
| B4 | Tworzenie rezerwacji cyklicznych jednym żądaniem (np. `POST /reservations/batch` albo pole `repeat`) | Dziś front wysyła osobne żądanie na każdy tydzień i każdą salę |
| B5 | Filtrowanie po dacie po stronie API (`GET /reservations?from=&to=`) | Dziś pobierane są wszystkie rezerwacje naraz |
| B6 | Lista sal z API (nazwa, pojemność, opis) zamiast stałej listy w kodzie | Sale są „zaszyte” w enumie na froncie |
| B7 | Stałe kody wartości (np. `BIG_CHAPEL` zamiast „Duża kaplica”) | Łatwiejsze tłumaczenia i zmiany nazw |

## 5. Pomysły na później

- 💡 Powiadomienia e-mail o zatwierdzeniu / odrzuceniu rezerwacji.
- 💡 Status „Odrzucona” z powodem.
- 💡 Widok tygodnia w grafiku.
- 💡 Eksport do kalendarza (iCal) i drukowalny plan dnia.
- 💡 Język ukraiński (UA) – struktura tłumaczeń jest na to gotowa.
- 💡 PWA (instalacja na telefonie, działanie offline w trybie podglądu).
- 💡 Testy jednostkowe dla logiki konfliktów i powtarzania rezerwacji.

## 6. Uwagi z przeglądu kodu

- Trasa `/reservation` miała wyłączony guard – podgląd bez logowania zostaje celowo, ale tworzenie rezerwacji wymaga logowania.
- W kodzie leżały stałe z hasłami kont testowych (`users-config.ts`) – usunięte z frontu.
- `environment.ts` miał `production: true` przy nazwie `development`.
