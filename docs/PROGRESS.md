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
- ✅ **Front pod nowy backend**: token w nagłówku, wylogowanie przy wygasłej sesji / blokadzie (z powrotem na stronę), przetłumaczone komunikaty konfliktu (409) i braku uprawnień (403), lista odświeżana po zalogowaniu i wylogowaniu, panel „Użytkownicy” na `GET/PATCH /users` (rola, blokada 7/30 dni, odblokowanie; na starym API dalej działa lista z rezerwacji). Atrapa (tryb mock) zachowuje się jak nowe API.
- ✅ **Sprawdzone end-to-end** z lokalnym nowym backendem (baza w pamięci z kopią danych z API): logowanie, rezerwacja, zmiana roli, blokada, wygasła sesja.
- ✅ Sprawdzone w przeglądarce (tryb mock): desktop i mobile, motywy, język, logowanie, zmiana statusu, nowa rezerwacja. Konsola bez błędów.

## 2. W trakcie

- 🔄 **Czeka na wspólne wdrożenie** front + back (patrz 2a). Oba repo mają zmiany tylko lokalnie, nic nie jest wypchnięte.

### 2a. Wdrożenie razem – lista kroków

Branche: front `feature/ui-redesign-b`, back `fix/secrets-and-db-connection` (repo `reservation-api`). Oba zawierają cały `main` – merge to przesunięcie (fast-forward), bez konfliktów.
Nowy backend wymaga tokena przy zapisie, więc **stary front po wdrożeniu nowego backendu nie zapisze rezerwacji** – oba wdrażamy w tym samym oknie.

**Działa bez ustawień:** sekret tokenów (do czasu ustawienia `JWT_SECRET` używany jest dotychczasowy, więc nikt nie musi logować się ponownie), CORS, listy adminów/moderatorów, wersja Node (`engines` 24.x w obu repo), katalog builda frontu (`dist/res-app`, jak dotąd).

**Jedyny warunek:** backend musi znać adres bazy. Kod nie ma go już w sobie, więc albo
- a) w Vercel (projekt API → Settings → Environment Variables) jest `MONGODB_URI` z dotychczasowym adresem – bez zmiany hasła, albo
- b) adres wraca tymczasowo do kodu (zgoda właściciela – i tak jest w historii gita).

Bez tego API odpowie 503 „Database unavailable”.

Kolejność: merge back → wdrożenie API → `GET /health` i `GET /reservations` → merge front → wdrożenie frontu → logowanie, rezerwacja, panel „Użytkownicy”.

**Później (zalecane, nie blokuje):** nowe hasło bazy w Atlas + `MONGODB_URI`, losowy `JWT_SECRET` (wszyscy zalogują się ponownie). Zapomniane hasło do konta w aplikacji: `npm run set-password -- <e-mail>` w repo API (z `MONGODB_URI` w `.env`).

**Dane w bazie:** bez migracji. Kształt dokumentów się nie zmienia, istniejące hasła działają (`bcryptjs` czyta te same hashe), stare konta i rezerwacje są obsługiwane (testy na dokumentach w starym kształcie, 11/11).

## 3. Następne kroki (kolejność wykonania)

1. ⏳ Wspólne wdrożenie (2a).
2. ⏳ B4: rezerwacja wielu sal / tygodni jednym żądaniem (z transakcją – wszystko albo nic).
3. ⏳ Reset hasła e-mailem (wymaga wyboru dostawcy poczty).
4. ⏳ Testy jednostkowe frontu (Vitest) dla konfliktów, powtarzania, dat, tłumaczeń.
5. ⏳ Dostępność: klawiatura w grafiku, kontrasty jasnego motywu dla wszystkich akcentów.
6. ✅ Widok miesiąca w grafiku – domyślny (przełącznik Miesiąc / Dzień, `?view=day` dla dnia).
7. ✅ Ładowanie po miesiącach: grafik pobiera tylko oglądany miesiąc (tydzień – 1 lub 2 miesiące), lista „Nadchodzące/7/30 dni” od bieżącego miesiąca, „Minione/Wszystkie” i panel „Użytkownicy” całość. Pobrane miesiące nie są pobierane drugi raz; po zmianie odświeżany jest tylko pobrany zakres. API: indeks na `date`.
8. ✅ Rok w nagłówkach dni na liście.
9. ✅ Lista stronicowana na serwerze: po 50 rekordów, kolejne dociągane przy przewijaniu (lub przyciskiem „Pokaż więcej”). Filtry, szukanie (bez względu na polskie znaki) i sortowanie robi API: `GET /reservations?limit=&offset=&order=&place=&type=&status=&mine=&q=` zwraca też `total` i `hasMore`.
10. ✅ Kontrakt OpenAPI w API (`openapi.yaml`, `/docs`, `/openapi.json`); testy API sprawdzają każdą odpowiedź z kontraktem. Typy frontu generowane z kontraktu (`npm run api:types`).
11. ✅ Struktura frontu: `core` / `shared` / `features` / `pages` z aliasami importów; UI w Atomic Design (`shared/ui/atoms|molecules|organisms`).
12. ✅ PWA: instalacja, start bez sieci, ostatnie rezerwacje offline, pasek „brak połączenia”, aktualizacja przy następnym przejściu.
13. ✅ Telefon: grafik zawsze w widoku miesiąca, dotknięty dzień pokazuje listę rezerwacji pod kalendarzem; widok dnia z godzinami na tablecie i desktopie.
14. ✅ Signal Store (`@ngrx/signals`) zamiast klasycznego NgRx: `AuthStore` i `ReservationsStore`; usunięte akcje, reducery, efekty, selektory oraz `@ngrx/store`, `@ngrx/effects`, `@ngrx/store-devtools`. Sesja odtwarzana przy tworzeniu store, przeładowanie danych po zmianie użytkownika przez `effect`.
15. ✅ Telefon: safe area u góry i na dole (iPhone), przycisk „Zarezerwuj” jako plus w nagłówku zamiast w dolnym pasku, wybór miesiąca i roku w kalendarzu.
16. ✅ PWA: paski „brak internetu” i „słabe połączenie”, okienko „Nowa wersja – Przeładuj”, strona `/install` z instrukcją dla iPhone, Androida i komputera.

## 4. Zadania do backendu

Status: ✅ zrobione na branchu `fix/secrets-and-db-connection` (lokalnie, testy 9/9) · ⏳ do zrobienia · 👤 wymaga Twojego działania.

| # | Zadanie | Status |
|---|---------|--------|
| S1 | Adres bazy z hasłem w kodzie i w historii gita | ✅ kod czyta `MONGODB_URI` · 👤 **zmienić hasło w Atlas** i ustawić zmienną w Vercel |
| S2 | Sekret JWT w kodzie | ✅ `JWT_SECRET` ze zmiennej (do czasu ustawienia – stary sekret, żeby nic nie przestało działać) · 👤 ustawić w Vercel |
| S3 / B2 | Zapis bez logowania | ✅ token wymagany przy POST/PATCH/DELETE; rola i blokada czytane z bazy przy każdym żądaniu |
| S4 | Klient sam podawał autora i status | ✅ autor z tokena, status liczony na serwerze (admin → zatwierdzona), przepuszczane tylko dozwolone pola |
| B1 | Użytkownicy | ✅ `GET /users`, `PATCH /users/:id` (rola, blokada na N dni / odblokowanie), skrypt `set-password` · ⏳ reset hasła e-mailem · usuwanie kont celowo pominięte (dane) |
| B3 | Konflikty na serwerze | ✅ 409 przy nakładających się godzinach w tej samej sali (też przy edycji) |
| B4 | Wiele sal / tygodni jednym żądaniem | ⏳ |
| B5 | `?from=&to=` | ✅ używane przez front (ładowanie po miesiącach) |
| B6, B7 | Sale z API, stałe kody wartości | ⏳ (wymagałoby migracji danych – świadomie odłożone) |
| B8 | Rezerwacja w odpowiedzi POST/PATCH | ✅ |
| B9 | Format błędów | ✅ zawsze `{ error }` + kody 400/401/403/404/409/503 |
| B10 | E-maile tylko dla zalogowanych | ✅ |
| B11 | 500 przy zimnym starcie | ✅ jedno połączenie, bez `process.exit`, 503 gdy baza niedostępna |
| B12 | CORS | ✅ lista w `CORS_ORIGINS` (domyślnie jak dotąd) |
| B13 | Rola przy rejestracji nie była zapisywana | ✅ |
| B14 | `updatedAt` przy PATCH | ✅ `timestamps` w schemacie |
| B15 | Blokada przy logowaniu, wygasły token | ✅ backend: 403 dla zablokowanych, token 8 h · front: wylogowanie z komunikatem i powrotem na stronę |

Zmiana zachowania do akceptacji: gdy **właściciel** przesunie zatwierdzoną rezerwację (data, godziny, sala), wraca ona do „Oczekuje” – zatwierdzenie dotyczyło konkretnego terminu. Admin i moderator przesuwają bez zmiany statusu.

### 4a. Przegląd kodu `reservation-api` (11.12.2026)

Wnioski z przeglądu są w tabeli powyżej. Dokumentacja endpointów i zmiennych: `README.md` w repo API.
Lokalnie: `npm run dev` (z plikiem `.env`), `npm test` (baza w pamięci – pierwsze uruchomienie pobiera ok. 600 MB binarki MongoDB do cache).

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
