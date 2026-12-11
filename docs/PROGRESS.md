# ChurchApp – postęp prac (redesign „B”)

Branch: `feature/ui-redesign-b` · ostatnia aktualizacja: 11.12.2026 · wersja aplikacji: 1.0.0

Cel etapu: nowy front w stylu „B · Ciemny grafik sal” (projekt na canvasie), motyw jasny/ciemny, wybór koloru akcentu, język PL/EN, najnowszy Angular, porządki w kodzie.
**Zasada:** front dostosowuje się do obecnego backendu (`reservation-api`), bez zmian w kontrakcie API.

Legenda: ✅ zrobione · 🔄 w trakcie · ⏳ następne · 💡 pomysł

---

## 1. Zrobione

- ✅ Przegląd projektu i projekt UI (3 kierunki, wybrany B).
- ✅ Utworzony branch `feature/ui-redesign-b`.
- ✅ Usunięte nieużywane zależności: `@fullcalendar/*`, `bcryptjs`, `@ngrx/router-store`.
- ✅ **Angular 18 → 22.3, NgRx 18 → 22, TypeScript 6.** Zamiast czterech kroków `ng update` – czysta instalacja 22,
  bo cały kod UI i tak został napisany od nowa na nowych API (sygnały, `@if/@for`, `inject()`, `input()`).
  Builder `@angular/build`, aplikacja **zoneless** (bez `zone.js`).
- ✅ **Usunięte Angular Material, CDK, animations, karma/jasmine** (w repo nie było testów).
  Bundle startowy: ~1,7 MB → **385 kB** (≈104 kB po kompresji).
- ✅ Środowiska: `fileReplacements` działają (wcześniej zawsze ładował się `environment.ts`), poprawione `production`/`apiUrl`,
  nowe konfiguracje `mock` i `localhost`, skrypty `start:mock`, `start:localhost`, `build:mock`.
- ✅ **Tryb danych testowych** – interceptor odpowiada na te same endpointy co backend (`login`, `register`, `reservations` GET/POST/PATCH/DELETE),
  6 użytkowników i ~25 rezerwacji względem dzisiejszej daty, dane w `localStorage`, reset z menu ustawień. Konta opisane w README.
- ✅ **Motyw** jasny / ciemny / systemowy + 5 kolorów akcentu (osobne odcienie dla jasnego i ciemnego, żeby trzymać kontrast);
  zapamiętywane, bez „mignięcia” złego motywu przy starcie.
- ✅ **Język PL / EN** przełączany w locie, z polskimi formami liczby mnogiej (1 rezerwacja / 2 rezerwacje / 5 rezerwacji);
  tytuł karty też się tłumaczy. Nazwy sal z API tłumaczone tylko do wyświetlania.
- ✅ Nagłówek z nawigacją (desktop) i dolne menu z przyciskiem „+” (mobile), menu ustawień, toasty, okno potwierdzenia.
- ✅ **Grafik**: dzień sale × godziny, pasek tygodnia z kropkami dni z rezerwacjami, typy w kolorach, oczekujące w paski,
  nakładające się rezerwacje obok siebie, auto-przewinięcie do pierwszej rezerwacji, stan w adresie (`?day=&id=`).
- ✅ **Panel szczegółów** (z boku / od dołu na telefonie): zatwierdź / cofnij, zmiana typu, edycja (data, godziny, sala, opis – z kontrolą konfliktu), usuwanie z potwierdzeniem.
  Uprawnienia jak w starej aplikacji.
- ✅ **Kreator rezerwacji** 3 kroki, podpowiedzi czasu trwania, stan sal (wolna/zajęta z listą kolizji), kilka sal naraz, powtarzanie co tydzień (admin), podsumowanie na bieżąco.
- ✅ **Lista** z wyszukiwaniem (bez polskich znaków też działa), zakresami dat, filtrami i „tylko moje”.
- ✅ **Logowanie / rejestracja** w nowym stylu, walidacja, pokaż/ukryj hasło, powrót na stronę, z której przyszedł użytkownik.
- ✅ **Użytkownicy (admin)**: lista z rezerwacji, statystyki, najbliższe terminy; akcje na kontach widoczne, ale wyłączone (patrz B1).
- ✅ Poprawki przy okazji: efekt błędu edycji wysyłał akcję „add failure”, reducer logowania gubił błąd, logger importował złe środowisko.
- ✅ **Sprawdzone z prawdziwym API** (`reservation-api-gamma.vercel.app`): 395 rezerwacji, format zgodny z modelem (sale, typy, statusy, godziny, koniec `00:00` = północ). Grafik i lista działają na tych danych.
- ✅ Dopasowanie do API: komunikaty błędów czytane z pola `error` (tak odpowiada API), atrapa zwraca błędy w tym samym formacie; pobieranie listy ponawia próbę po błędzie 5xx (zimny start na Vercelu).
- ✅ Sprawdzone w przeglądarce (tryb mock): desktop i mobile, motywy, język, logowanie, zmiana statusu, nowa rezerwacja. Konsola bez błędów.

## 2. W trakcie

- (nic – etap zamknięty, czeka na przegląd)

## 3. Następne kroki (kolejność wykonania)

1. ⏳ **Backend – najpierw S1 i S2** (zmiana hasła bazy, sekrety w zmiennych Vercel), potem B11 i S3/S4 – osobny branch w `reservation-api`, kontrakt API bez zmian.
2. ⏳ Logowanie, rejestracja i zapis na prawdziwym API – do sprawdzenia przez kogoś z kontem.
3. ⏳ Testy jednostkowe (Vitest – domyślny w Angular 22) dla: konfliktów, powtarzania, dat, tłumaczeń.
4. ⏳ Dostępność: przejście klawiaturą po grafiku (strzałki), kontrasty w jasnym motywie dla wszystkich akcentów.
5. ⏳ Widok tygodnia w grafiku (przełącznik dzień / tydzień).
6. ⏳ Gdy będzie B2: interceptor dokładający `Authorization: Bearer` do żądań.

## 4. Zadania do backendu

Rzeczy, których front potrzebuje, a obecne API ich nie daje. Do zrobienia przy podmianie backendu.

| # | Zadanie | Dlaczego |
|---|---------|----------|
| B1 | Endpointy użytkowników: `GET /users`, `PATCH /users/:id` (rola), `DELETE /users/:id`, reset hasła, blokada na N dni | Panel admina buduje listę z rezerwacji; osoby bez rezerwacji są niewidoczne, akcje są wyłączone |
| B2 | Weryfikacja tokena po stronie API (nagłówek `Authorization: Bearer …`) i sprawdzanie ról przy PATCH/DELETE | Dziś każdy, kto zna endpoint, może zmieniać i usuwać rezerwacje; front ukrywa przyciski, ale to nie zabezpieczenie |
| B3 | Sprawdzanie konfliktów terminów na serwerze (ta sama sala, nakładające się godziny) | Dziś konflikt sprawdza tylko front – dwie osoby naraz mogą zarezerwować to samo |
| B4 | Tworzenie rezerwacji cyklicznych / wielu sal jednym żądaniem (`POST /reservations/batch` albo pole `repeat`) | Dziś front wysyła osobne żądanie na każdy tydzień i każdą salę; częściowy błąd zostawia część rezerwacji |
| B5 | Filtrowanie po dacie po stronie API (`GET /reservations?from=&to=`) | Dziś pobierane są wszystkie rezerwacje naraz i filtrowane w przeglądarce |
| B6 | Lista sal z API (nazwa, pojemność, opis) zamiast stałej listy w kodzie | Sale są „zaszyte” w enumie na froncie |
| B7 | Stałe kody wartości (np. `BIG_CHAPEL` zamiast „Duża kaplica”) | Łatwiejsze tłumaczenia i zmiany nazw |
| B8 | Zwracanie utworzonej / zmienionej rezerwacji w odpowiedzi POST/PATCH (dziś tylko `message`) | Front musi po każdej zmianie pobierać całą listę od nowa |
| B9 | Ujednolicony format błędów `{ message, code }` z kodami HTTP (401, 403, 404, 409) | Front pokazuje komunikat z `message`, a kod pozwoliłby go przetłumaczyć |
| B11 | Rozgrzewanie funkcji / połączenia z bazą – pierwsze `GET /reservations` po przerwie zwraca 500 `FUNCTION_INVOCATION_FAILED` | Front ponawia próbę, ale zapis (POST/PATCH/DELETE) nie może być ponawiany automatycznie |
| B12 | CORS: przepuszczane są tylko `http://localhost:4200` i dwie domeny produkcyjne – lista w `server.js`, warto przenieść do zmiennej środowiskowej | Inny port lub domena podglądu nie dostanie danych |
| B10 | Odpowiedź `GET /reservations` z danymi kontaktowymi tylko dla zalogowanych | Dziś e-maile rezerwujących widzi każdy, także bez logowania |

### 4a. Przegląd kodu `reservation-api` (11.12.2026)

Repo: `reservation-api` (Express 4 + Mongoose 8, hosting Vercel). Kod przeczytany, **nic nie zmienione**.

**Pilne – bezpieczeństwo**

| # | Problem | Gdzie | Co zrobić |
|---|---------|-------|-----------|
| S1 | Adres bazy MongoDB **z loginem i hasłem** jest wpisany w kod i jest w historii gita (od commita „MongoDB”) | `config/database.js` | Zmienić hasło użytkownika bazy w MongoDB Atlas, adres przenieść do zmiennej `MONGODB_URI` w ustawieniach Vercel. Samo usunięcie z kodu nie wystarczy – stare hasło zostaje w historii |
| S2 | Sekret JWT to stały napis z przykładu w kodzie | `routes/login.js`, `middleware/authenticateToken.js` | Losowy sekret w zmiennej `JWT_SECRET`; bez tego każdy może podrobić token |
| S3 | Middleware sprawdzający token istnieje, ale jest wyłączony – `/reservations` (POST/PATCH/DELETE) są otwarte dla wszystkich | `server.js` | = B2: włączyć dla zapisu, sprawdzać rolę i właściciela |
| S4 | Serwer przyjmuje całe body: przy POST klient sam podaje `user` i `status` (można dodać rezerwację jako ktoś inny i od razu „Approved”), przy PATCH można nadpisać `user`, `createdAt` | `routes/reservations.js` | Brać użytkownika z tokena, status liczyć na serwerze, przepuszczać tylko dozwolone pola |

**Błędy**

- B13 Rejestracja wylicza rolę (admin/moderator z listy e-maili), ale **nie zapisuje jej** – każde nowe konto dostaje `user`. Role nadawane są ręcznie skryptem `config/hint.js`.
- B11 (wyjaśnione) Przy błędzie połączenia z bazą serwer robi `process.exit(1)` – na Vercelu kończy się to `FUNCTION_INVOCATION_FAILED` (500) przy zimnym starcie. Do poprawy: jedno zapamiętane połączenie, bez `process.exit`, czekanie na połączenie przed obsługą żądania; usunąć przestarzałe opcje `useNewUrlParser`/`useUnifiedTopology`.
- B14 `updatedAt` nie zmienia się przy PATCH (hook `pre('save')` nie działa dla `findByIdAndUpdate`) – wystarczy `timestamps: true` w schemacie.
- B15 Logowanie nie sprawdza `status` ani `lockUntil` użytkownika (pola już są w modelu – przydadzą się do blokady z B1). Token wygasa po 1 h, a front o tym nie wie – po włączeniu S3 trzeba obsłużyć 401 (wylogowanie).

**Zgodność z frontem (sprawdzone)**

- Kody błędów: zły login i istniejący e-mail → **400** `{ error }` (nie 401/409); atrapa we froncie zwraca teraz to samo.
- `PATCH` zwraca już zmienioną rezerwację (B8 – brakuje tylko w `POST`); `GET` zwraca też pole `__v` (nieużywane).
- CORS (B12): dozwolone są `localhost:4200` i dwie domeny produkcyjne na Vercelu – lista w `server.js`.
- Model użytkownika ma już pola `phone`, `contactEmail`, `status`, `lockUntil`, `resetPasswordToken` – B1 nie wymaga zmian w bazie, tylko tras.

## 5. Pomysły na później

- 💡 Powiadomienia e-mail o zatwierdzeniu / odrzuceniu rezerwacji.
- 💡 Status „Odrzucona” z powodem.
- 💡 Eksport do kalendarza (iCal) i drukowalny plan dnia.
- 💡 Język ukraiński (UA) – struktura tłumaczeń jest na to gotowa (wystarczy plik `translations.ua.ts`).
- 💡 PWA (instalacja na telefonie, podgląd offline).
- 💡 Szablony rezerwacji („Próba chóru, czwartek 18–20, Duża kaplica”) do wyboru jednym kliknięciem.
- 💡 Przeciąganie rezerwacji w grafiku, by zmienić godzinę (dla moderatorów).

## 6. Uwagi z przeglądu kodu

- Trasa `/reservation` miała wyłączony guard – podgląd bez logowania zostaje celowo, ale tworzenie rezerwacji wymaga logowania. Stary adres przekierowuje na `/schedule`.
- W kodzie leżały stałe z hasłami kont testowych (`users-config.ts`) – usunięte z frontu.
- `environment.ts` miał `production: true` przy nazwie `development`, a `environment.localhost.ts` używał klucza `apiBaseUrl` zamiast `apiUrl`.
- Token z logowania nie był nigdzie wysyłany (brak interceptora) – bez zmian, bo API go nie sprawdza (B2).
- Plik `_redirects` nie trafiał do buildu produkcyjnego (był tylko w konfiguracji testów) – poprawione.
