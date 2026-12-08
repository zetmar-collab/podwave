# Podwave

Polska aplikacja PWA do podcastów na komputer i telefon. Bez konta i kluczy API.

## Funkcje

- Wyszukiwanie w katalogu Apple Podcasts (Polska i świat), kategorie i dodawanie publicznych RSS/Atom.
- Biblioteka lokalna, odświeżanie wszystkich kanałów w trzech równoległych kolejkach, zachowanie danych przy błędzie wydawcy.
- OPML 2.0: import folderów, pomijanie duplikatów, walidacja XML, eksport polskich nazw i adresów z parametrami.
- Odtwarzacz, przewijanie, prędkość 0,75–2×, postęp i historia do 50 odcinków, systemowe sterowanie mediami.
- Instalacja PWA, układ mobilny, obsługa klawiaturą i lokalne przeglądanie biblioteki offline.

## Uruchamianie

Wymagany Node.js 22. `npm ci`, następnie `npx netlify-cli dev`. Sam `npm run dev` uruchamia interfejs bez serwerowej obsługi wyszukiwania i RSS. `npm test` uruchamia testy OPML, RSS/Atom i walidacji sieci. `npm run build` tworzy `dist` oraz manifest zasobów offline. Publikacja na Netlify używa `netlify.toml`; funkcje znajdują się poza katalogiem publicznym.

## Architektura i dane

Przeglądarka → funkcje Netlify `search` / `feed` → Apple Podcasts / RSS wydawcy.
Przeglądarka → bezpośrednio plik audio wydawcy (brak pośredniczenia w strumieniu).
Biblioteka: `localStorage` `podwave.library.v1`, lista `{feedUrl,title,author,image,description,episodes,updatedAt}`.
Postęp: `podwave.progress`, do 50 wpisów `{position,at,episode,podcast}`.
Service worker zapisuje interfejs i jego wersjonowane zasoby. Nie zapisuje audio ani odpowiedzi API.

## Ograniczenia

Biblioteka nie synchronizuje się automatycznie. OPML przenosi subskrypcje, bez historii i audio. Czyszczenie danych przeglądarki usuwa bibliotekę; wykonuj eksport OPML. Dane lokalne mogą być inne w PWA i w przeglądarce na iOS. Audio, wyszukiwanie i odświeżanie wymagają internetu. RSS: limit 3 MB, maksymalnie 200 odcinków na kanał; OPML: 2 MB i 300 kanałów na import. Niektóre kanały lub pliki audio mogą być zablokowane przez wydawcę. Publiczne kanały HTTP są obsługiwane, lecz pliki audio HTTP mogą być zablokowane przez przeglądarkę HTTPS.

## Bezpieczeństwo

Żądania RSS dopuszczają tylko HTTP(S), standardowe porty i publiczne adresy IP. Weryfikacja DNS jest związana z faktycznym połączeniem i ponawiana na każdym przekierowaniu. Limity rozmiaru, czasu i przekierowań. XML z DTD/ENTITY odrzucany. Tekst od wydawców renderowany jako tekst, bez wykonywania HTML. Brak kont, sekretów i śledzenia użytkowników. Zewnętrzni wydawcy i Apple otrzymują żądania konieczne do pobierania danych.

## Instalacja

Otwórz opublikowany adres HTTPS. Chrome/Edge: ikona instalacji lub menu → zainstaluj aplikację. Android/Chrome: menu → Dodaj do ekranu głównego → Zainstaluj. iOS/Safari: Udostępnij → Do ekranu początkowego. Przycisk instalacji w aplikacji podaje instrukcje, jeśli przeglądarka nie udostępnia automatycznego okna.

## GitHub Pages

Adres: https://zetmar-collab.github.io/podwave/

Workflow `.github/workflows/pages.yml` testuje, buduje i publikuje aplikację po zmianie gałęzi `main`. W ustawieniach Pages źródłem jest GitHub Actions. Interfejs, manifest i service worker działają zarówno w podkatalogu Pages, jak i w głównym katalogu Netlify.

Na GitHub Pages żądania API trafiają do https://podwave-marek.netlify.app. Funkcje Netlify dopuszczają odczyt odpowiedzi z `https://zetmar-collab.github.io`, bez ciasteczek i kont. Netlify nadal musi działać, aby wyszukiwanie i odświeżanie były dostępne.

Dane przeglądarki są osobne dla adresu GitHub Pages i Netlify. Przed przejściem wyeksportuj bibliotekę do OPML i zaimportuj ją pod nowym adresem. Historia odtwarzania nie jest przenoszona.
