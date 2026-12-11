# Booking system

**English version**: zobacz [README.md](README.md)

## Opis

ChurchApp to aplikacja do rezerwacji sal parafialnych. Grafik może przeglądać każdy; zalogowani użytkownicy
rezerwują sale, a administratorzy i moderatorzy zatwierdzają, edytują i usuwają rezerwacje.

## Funkcje

- **Grafik** – widok dnia: wszystkie sale × godziny, nawigacja tygodniowa, panel szczegółów (na telefonie od dołu).
  Kliknięcie wolnego pola otwiera rezerwację dla tej sali i godziny.
- **Kreator rezerwacji** – termin → sale → szczegóły, sprawdzanie konfliktów na bieżąco, kilka sal naraz,
  powtarzanie co tydzień (administrator).
- **Lista** – wyszukiwanie, zakresy dat, filtry: sala, typ, status, „tylko moje”, grupowanie po dniach.
- **Użytkownicy (admin)** – osoby zbudowane z rezerwacji; akcje na kontach czekają na API.
- **Ustawienia** – motyw jasny / ciemny / systemowy, pięć kolorów akcentu, polski / angielski. Zapamiętywane w przeglądarce.
- **Responsywność** – nawigacja w nagłówku na desktopie, dolne menu na telefonie.

## Technologie

Angular 22 (standalone, sygnały, zoneless), NgRx 22, RxJS, TypeScript 6, SCSS ze zmiennymi CSS (bez biblioteki UI).

## Uruchomienie

Wymagany Node.js 22+.

```bash
npm install
npm start               # build deweloperski, API na Vercelu
npm run start:mock      # bez backendu – dane testowe w localStorage
npm run start:localhost # API pod http://localhost:3000
npm run build           # build produkcyjny do dist/res-app
```

## Dane testowe (tryb mock)

`npm run start:mock` zastępuje API atrapą w przeglądarce, która odpowiada na te same endpointy
(`login`, `register`, `reservations`). Dane generowane są względem dzisiejszej daty i trzymane w `localStorage`;
„Ustawienia → Dane testowe · reset” przywraca stan początkowy.

| Konto | Rola |
|-------|------|
| admin@test.local | admin |
| moderator@test.local | moderator |
| user@test.local | user |

Wszystkie konta testowe mają hasło `test1234`.

## Struktura

Opis katalogów: zobacz [README.md](README.md#structure).

Postęp prac i zadania dla backendu: [docs/PROGRESS.md](docs/PROGRESS.md).
