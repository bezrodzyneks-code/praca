# ⚔️ Królestwo Cieni — backend

Serwer API + WebSocket (Node.js, Express, PostgreSQL) dla Twojej gry. Gra jest już w `public/index.html`,
więc serwer wystawia ją pod tym samym adresem — nic nie trzeba konfigurować po stronie klienta.

## Szybki start

```bash
# 1. Konfiguracja — ustaw własne hasło do bazy w .env (to samo w DATABASE_URL i POSTGRES_PASSWORD)
cp .env.example .env

# 2. Baza (Docker) — schemat i dane startowe załadują się same; port tylko na 127.0.0.1
docker compose up -d

# 3. Serwer
npm install
npm start
```

Otwórz **http://localhost:8080**, wybierz zakładkę *Online*, załóż konto i graj.
W polu adresu serwera wpisz `http://localhost:8080`.

### Bez Dockera
```bash
createdb krolestwo
psql -d krolestwo -f db/01_schema.sql
psql -d krolestwo -f db/02_seed.sql
psql -d krolestwo -f db/03_migration.sql
psql -d krolestwo -f db/04_admin.sql
psql -d krolestwo -f db/05_content.sql
psql -d krolestwo -f db/06_world.sql
```
i ustaw `DATABASE_URL` w `.env`.

## Co jest zaimplementowane

| Funkcja | Endpoint |
|---|---|
| Rejestracja (bcrypt, koszt 12) | `POST /api/register` |
| Logowanie / wylogowanie | `POST /api/login`, `POST /api/logout` |
| Sesje (w bazie tylko SHA-256 tokenu, ważne 30 dni) | nagłówek `Authorization: Bearer …` |
| Profil + zmiana hasła | `GET/POST /api/me` |
| Lista światów + liczba graczy online | `GET /api/realms` |
| Postacie (lista, tworzenie, wczytanie, usunięcie) | `/api/characters…` |
| Zapis gry (JSON + statystyki w kolumnach + bestiariusz) | `POST /api/characters/:id/save` |
| Ranking | `GET /api/ranking?realm=cienie` |
| Multiplayer: pozycje, czat (`/g`, `/w nick`), lista graczy, wspólne walki | WebSocket `/ws` |

Limity: logowanie 15 prób/min, rejestracja 10/min na IP, ogólnie 1200 zapytań/min na IP, zmiana hasła 10/15 min, tworzenie postaci 20/min na konto; maks. 10 aktywnych sesji na konto, 10 połączeń WebSocket na IP; Origin WebSocket sprawdzany względem `CORS_ORIGIN`; czat max 1 wiadomość na 0,7 s.

## Walka po stronie serwera (Etap E)

Gra jest akcją w czasie rzeczywistym liczoną w przeglądarce, więc serwer nie symuluje każdej klatki. Zamiast tego
(`src/combat.js`) zna wszystkie punkty odradzania potworów i sam liczy ich HP, weryfikuje zgłoszenia obrażeń
(potwór istnieje na mapie gracza, gracz jest w pobliżu, potwór nie czeka na odrodzenie, obrażenia mieszczą się
w limicie wynikającym z ataku postaci i tempa walki), zalicza zabójstwo dopiero po zbiciu HP do zera i **sam przyznaje
EXP, złoto i zabójstwa**. Zapis postaci (`saveGuard`) akceptuje przyrost tych wartości tylko do wysokości przyznanych nagród.

- `COMBAT_GUARD=monitor` (domyślnie): serwer weryfikuje i loguje (źródło „combat” w panelu logów), nagrody liczy jeszcze klient.
  Pograj chwilę i sprawdź logi — uczciwa gra nie powinna generować ostrzeżeń.
- `COMBAT_GUARD=enforce`: nagrody przychodzą tylko od serwera (wymaga `SAVE_GUARD=enforce`). Kredyty trzymane są w pamięci procesu —
  po restarcie serwera niezapisane jeszcze nagrody przepadają.
- Dane potworów i map serwer czyta z `src/worlddata.json`. Po zmianie potworów lub map w `public/index.html` uruchom `npm run extract-world`.
- **Wieża Prób (`src/tower.js`, `/api/tower/*`)**: w trybie online całą instancję liczy serwer — losuje przeciwników, rozstrzyga tury
  (atak / umiejętność / mikstura / ucieczka) na statystykach z ostatniego zapisu postaci, ogranicza mikstury do tych z zapisu,
  przyznaje EXP/złoto (kredyty dla saveGuard) i losuje drop (klient tylko dolosowuje afiksy). Przebieg trafia do tabel
  `instance_runs`, `combats`, `combat_turns` i `character_instance_clears` (wiersz instancji „tower” serwer dodaje sam).
  Offline gra liczy wieżę lokalnie jak dawniej.
- **Sklep i inwentarz (`src/shop.js`, `/api/shop/*`)**: zakup, sprzedaż i wyrzucenie przedmiotu rozlicza serwer. Zakup sprawdza ofertę NPC
  i stać-nie-stać, sprzedaż zabiera przedmiot z ostatniego zapisu i sama liczy cenę, wyrzucenie oddaje przedmiot „do podniesienia”.
  W trybie `enforce` **przedmioty i złoto pojawiają się w zapisie tylko z tych źródeł**: drop z potworów losuje serwer (wiadomość `reward`),
  tak samo drop z wieży; skrzynie i questy dają przedmioty wynikające z danych świata (`worlddata.json`) po jednorazowym otwarciu/ukończeniu.
  Przedmiot bez pochodzenia jest usuwany z zapisu (wpis „przedmiot bez pochodzenia” w logach), a złoto ponad kredyty i wydatki jest obcinane.
- Czego to jeszcze NIE obejmuje: ruch/AI potworów i obrażenia gracza w świecie liczy klient; afiksy i poziom ulepszenia (kowal) losuje klient
  (ograniczone zakresami w `saveGuard`); kredyty i wydatki trzymane są w pamięci procesu, więc po restarcie serwera niezapisane jeszcze
  zakupy/nagrody przepadają (klient zapisuje grę zaraz po każdej transakcji). Warunki ukończenia questów i otwarcia skrzyń (np. odległość) nie są weryfikowane — to jednorazowe nagrody.

## Trudność i nowa zawartość (Etap H)

- **Potwory są ok. 3× wytrzymalsze i ok. 3× groźniejsze** niż wcześniej (mnożniki HP i ataku zależą od poziomu potwora — stała `BAL` w `public/index.html`
  i lustro w `src/combat.js`; zmieniaj w obu miejscach). Bossowie bija o 20%, elity o 10% słabiej niż zwykłe potwory tego samego poziomu.
- **Pancerz działa procentowo** (maks. 60% redukcji, zależnie od poziomu potwora), a nie jako stałe odjęcie od obrażeń.
- **Różnica poziomów:** potwór silniejszy o 3+ poziomy zadaje graczowi do +100% obrażeń, a gracz zadaje mu do −65% (komunikat „Zbyt silny przeciwnik!").
  EXP za potwory dużo słabsze od postaci spada nawet do 10%, za silniejsze rośnie do +50% (serwer liczy to w `settleKill` z poziomu zapisanego w bazie).
- **Śmierć** zabiera 10% złota (jak dotąd) oraz 25% EXP z bieżącego poziomu (poziomu nie traci się).
- **Nowe afiksy elit:** *Cierniowy* (odbija część obrażeń w gracza) i *Mroźny* (jego ataki zwalniają).
- **Nowe lokacje:** Wydmy Skorpionów (18–22, od Ruin), Lodowa Cytadela (28–32, od Mroźnych Szczytów), Wulkaniczne Kuźnie (38–42, od Ziem Demonów) —
  każda z bossem, elitą, skrzyniami, NPC i questem. Po zmianie potworów/map w kliencie uruchom `npm run extract-world`,
  a na istniejącej bazie wczytaj `db/05_content.sql` (nowe potwory muszą być w tabeli `monsters`, żeby Wieża Prób mogła je zapisać w historii).

## Rozbudowa świata (Etap I)

- **20 nowych lokacji** (łącznie 38 map): 5 miast (Port Mgieł, Oaza Karawan, Strażnica Kamienna, Warownia Lodu, Ostoja Żaru) i 15 map z potworami
  na poziomach 2–50 (m.in. Łąki Świtu, Wybrzeże Rozbitków, Wrak Galeonu, Kurhany, Wyżyny Wichrów, Tundra, Lodowiec, Popielne Pola, Iglica Burz, Pustkowia Zapomnienia).
  Każda mapa ma potwory, elitę, część bossa, skrzynie i questy. Nowe miasta mają kowala, alchemika, karczmarza, kupca i zleceniodawcę.
- **Teleportacja:** w każdym mieście (także w Rynku) stoi *Mistrz Portali*. Przenosi do dowolnego **już odwiedzonego** miasta; cena zależy od różnicy poziomów
  (min. 20 zł). Miasta to strefy bezpieczne bez potworów.
- **Generator:** lokacje opisuje tabela w `scripts/gen-maps.js` (nazwy, poziomy, potwory, połączenia). `node scripts/gen-maps.js` wpisuje wygenerowany kod
  między znaczniki `BEGIN GEN … / END GEN …` w `public/index.html` (nie edytuj tych bloków ręcznie) i tworzy `db/06_world.sql`;
  potem uruchom `npm run extract-world`. Na istniejącej bazie wczytaj `db/06_world.sql`.
- Maksymalna nagroda za pojedynczy quest (`QUEST_MAX` w `gamedata.js`) jest liczona automatycznie z questów w grze; quest na Tytana Pustkowi daje najwięcej.

## Gildie i klan (Etap J)

- **Mistrz Gildii** stoi w każdym mieście. Są 4 gildie (jedna naraz): *Bractwo Stali* (+3% obrażeń na rangę), *Krąg Arkanum* (+2% krytyka),
  *Cienie Nocy* (−3% otrzymywanych obrażeń), *Liga Kupców* (−3% cen i +4% złota z potworów, tylko offline). Rangi (Nowicjusz → Arcymistrz) zależą od reputacji
  zbieranej za zabójstwa, zlecenia gildii i darowizny; reputacja każdej gildii jest pamiętana osobno.
- **Zlecenia gildii:** powtarzalne zadania „pokonaj N potworów” dobrane do poziomu postaci (reputacja, offline także złoto).
- **Klan:** własny klan gracza (nazwa + tag widoczny przy imieniu), poziom 1–10 od darowizn złota, do +10% obrażeń zadawanych i −10% otrzymywanych.
- Stan gildii i klanu leży w `world.guild` / `world.clan` zapisu; `saveGuard` ogranicza zakresy. **Klany wieloosobowe** (wspólna lista członków, czat klanu)
  wymagałyby tabel i API na serwerze — obecny klan jest lokalny dla postaci.

## Grafika (Etap K)

- **Potwory mają warianty kolorystyczne** zależne od strefy (lodowe są błękitne, z wydm piaskowe, z kuźni rozżarzone, z krypt blade, z bagien oliwkowe). Każdy z 104 potworów ma też własny odcień i rozmiar (83 różne palety), więc nie wyglądają już jak ten sam sprite.
- **Kroki zostawiają ślad zależny od podłoża:** śnieg, piasek, błoto, popiół, ziemia, trawa.
- **Nowe miasta** dostały dekoracje Rynku (stragany, latarnie lub kosze z ogniem, sztandary). **Wygenerowane mapy** mają dekoracje dobrane do klimatu (ogniska, czaszki, obeliski, sztandary), a łąki wysoką trawę.
- Mistrzowie Portali i Gildii stoją przy straganach, nie na ich środku.

## Ekwipunek klasowy (Etap L)

- **Broń, zbroje, hełmy i buty są teraz osobne dla każdej klasy** i zakłada je tylko ta klasa (przy próbie innej pojawia się komunikat). Wojownik: miecze, kolczugi i płyty, hełmy, okute buty. Mag: laski i kostury, szaty, kapelusze i diademy, sandały (dają trochę ataku). Łotr: sztylety, skórzane kurtki, kaptury i maski, miękkie buty. Biżuteria, płaszcze, mikstury i torby są wspólne.
- 18 nowych przedmiotów, każdy w trzech rzadkościach tam, gdzie to ma sens. Mają własne ikony, a hełm, broń i szata zmieniają też wygląd postaci.
- **Sklepy offline** pokazują ekwipunek Twojej klasy, **drop z potworów** też jest dobierany do klasy. Przedmiot z klasą innej klasy z **skrzyni, nagrody za zadanie albo instancji** zamienia się na odpowiednik tej samej rzadkości dla Twojej klasy.
- **Stare zapisy:** założone przedmioty innej klasy wracają do torby przy wczytaniu (statystyki są cofane).
- Serwer: `gamedata.js` zna nowe przedmioty, a drop online jest dobierany do klasy zabójcy. `db/07_classgear.sql` dodaje je do bazy (po `02_seed.sql`).
- **Sklepy online:** serwer rozszerza ofertę NPC tak samo jak klient (odpowiedniki tej samej rzadkości dla pozostałych klas), a zakup przedmiotu innej klasy kończy się błędem. Klasa postaci pochodzi z bazy, nie od klienta.
- **Zapis (`saveGuard`):** założony przedmiot innej klasy wraca do torby (brak miejsca = przepada), a zmiana trafia do logu korekt z powodem „przedmiot klasy …”.

## Ikony przedmiotów (Etap M)

- Ikony są rysowane w 64 px z gradientami, konturami i cieniem, a nie w 40 px jak wcześniej. Każda klasa ma własne kształty: miecze, laski z kryształem lub kulą, sztylety, płyty i kolczugi, szaty, skórznie, kapelusze, kaptury i hełmy, a do tego buty, sandały, płaszcze, amulety, pierścienie, mikstury i torby.
- **Rzadkość widać w kształcie:** zwykłe są proste, rzadkie mają ozdoby i kamień, epickie świecące runy, skrzydlate jelce, orby i iskry. Kolor kamienia zależy od przedmiotu, więc dwa przedmioty tej samej rzadkości różnią się barwą akcentu.
- Te same ikony są w ekwipunku, sklepie, skrzyniach i na ziemi w świecie gry.

## Etapy N–S: balans, wysokie poziomy, rzemiosło, nowe systemy

- **Krzywa EXP (N):** bez zastoju po 15 poziomie; w bazie `db/08_balance.sql` (istniejące bazy: uruchom ten plik), potwory twardsze na wysokich poziomach.
- **Ekwipunek wysokich poziomów (O):** tiery 4–7, wymagania poziomu, komplety z premiami (2 i 4 części), legendarne drop z bossów od 40 poziomu; `db/09_highgear.sql`.
- **Rzemiosło (P):** kowal rozbija przedmioty na złom/esencję/kryształy, wytwarza i przekuwa afiksy. Tylko tryb offline. Materiały w `hero.ext.mats`.
- **Specjalizacje (Q):** od 10 poziomu wybór jednej z dwóch ścieżek klasy (zmiana za złoto), klawisz K.
- **Zadania dzienne, osiągnięcia, nagrody bestiariusza (R):** klawisz O / menu; nagrody tylko offline.
- **Towarzysze i wierzchowce (S):** Stajenny w miastach; klawisz V dosiada/zsiada; towarzysze walczą tylko offline.
- **Dźwięk:** efekty i muzyka generowane w przeglądarce (WebAudio), głośność w Ustawieniach.
- Nowe dane postaci trafiają do `hero.ext` (walidowane w `saveGuard.js`).

## Struktura kodu klienta (Etap U)

Klient to `public/index.html` (HTML i style) oraz 21 plików `public/js/NN-nazwa.js`, ładowanych zwykłymi `<script src>` w tej kolejności (zachowują wspólny zakres globalny jak wcześniej). Gra nadal działa po otwarciu samego `index.html` z dysku, ale folder `js/` musi leżeć obok. Narzędzia (`check-gamedata`, `extract-world`, `gen-maps`) czytają całość przez `scripts/lib/client.js`. Etap V: dźwięk, towarzysze/wierzchowce, rzemiosło i postęp (dzienne, osiągnięcia) mają własne pliki (`audio.js`, `companions.js`, `crafting.js`, `progress.js`). Dźwięk i towarzysze/wierzchowce/stajenny są już klasami (`AudioEngine`, `CompanionSystem`, `MountSystem`, `Stable`), a rzemiosło (`Crafting`) i postęp (`Progress`: zadania dzienne, osiągnięcia, nagrody bestiariusza) też. Etap X: statystyki bohatera (atak, obrona, krytyk, mnożniki z gildii/kompletów/specjalizacji, pasywy) to klasa `HeroStats` w `hero.js`. Etap Y: torby i ekwipunek (zakładanie, zdejmowanie, mikstury, sortowanie, wyrzucanie) to klasa `Inventory` w `inventory.js`. Etap Z: afiksy, statystyki przedmiotów, ceny i kowal (ulepszanie) to klasa `Loot` w `17-loot.js`. Etap AA: walka to klasa `Combat` (`combat.js`: obrażenia, ataki, pociski, śmierć), a AI potworów w trybie akcji to klasa `MonsterAI` (`monster-ai.js`). Etap AB: umiejętności (nauka, reset, specjalizacje, użycie) to klasa `Skills` (`skills.js`), a ikony, pasek i księga umiejętności to klasa `SkillUI` (`skill-ui.js`). W `16-action-combat.js` zostały tabele danych (`SKILL_DEFS`, `SKILL_FN`, potwory), obsługa wejścia i rysowanie pocisków/efektów. Etap AI: niezawodność zapisu offline — gra zapisuje się też przy zamknięciu lub ukryciu karty (poza autozapisem co 15 s), a przy błędzie zapisu (pamięć przeglądarki pełna lub zablokowana) pokazuje jednorazowe ostrzeżenie z radą, by zrobić kopię. Dodana ikona strony (wbudowana w index.html, bez dodatkowego pliku).

Etap AH: kopia zapisu — klasa `Backup` (`backup.js`). W Ustawieniach (offline) są dwa wiersze: „Zapisz do pliku” (JSON z bohaterem i stanem świata) i „Wczytaj kopię z pliku” (sprawdza format i dane bohatera, pyta o potwierdzenie, nadpisuje zapis bieżącego konta i odświeża stronę). Zapis offline leży tylko w przeglądarce, więc warto robić kopię przed czyszczeniem danych przeglądarki.

Etap AG: Otchłań — klasa `Rift` (`rift.js`), nieskończona instancja offline (czwarty przycisk w oknie Twierdzy Cieni). Po pokonaniu bossa piętra schodzisz niżej: przeciwnicy rosną ok. 30% + składnik kwadratowy na piętro, nagrody 25% na piętro. Za piętro: złoto, złom (a co 3. piętro esencja, co 10. kryształ) i leczenie 25% HP. Porażka lub wycofanie kończy bieg. Rekord i liczba biegów w `S.hero.ext.rift`. Online przycisk pokazuje komunikat (serwer liczy tylko zwykłe instancje).

Etap AE: ramka samouczka na telefonie przesuwa się pod minimapę (nie zasłania przycisków); sprawdzone, że wszystkie okna mieszczą się w widoku 375×812.

Etap AF: Chwała — klasa `Paragon` (`paragon.js`), cel po 50. poziomie (offline; serwer ogranicza poziom do 50). Każdy poziom ponad 50 daje punkt, wydawany w oknie osiągnięć [O] na stałe bonusy: Siła (+1% obrażeń), Odporność (−1% obrażeń otrzymywanych), Precyzja (+0,5% krytyka), Fortuna (+2% złota), po maks. 25 rang. Dane w `S.hero.ext.par`.

Etap AD: samouczek — klasa `Tutorial` (`tutorial.js`) pokazuje nowemu graczowi krótkie podpowiedzi (ruch i atak, ekwipunek, mikstura, questy, zadania dzienne, specjalizacja, towarzysze), każdą raz, gdy stan gry na to wskazuje. Zapamiętane w `S.hero.ext.tut`, można wyłączyć przyciskiem w ramce. Treść podpowiedzi to tablica `TUT_HINTS` w tym pliku.

Etap AC: wejście (klawiatura, mysz, dotyk, skróty) to klasa `Input` (`input.js`), rysowanie świata to klasa `Renderer` (`renderer.js`), a sieć (logowanie, postacie, zapis, WebSocket, wspólne walki, czat) to klasa `Network` w `20-online.js`. Przy okazji poprawiłem kolizje klawiszy: wierzchowiec to **V** (M zostaje mapą świata), osiągnięcia to **O** (J zostaje atakiem). Testy regresji w przeglądarce: `scripts/browser-tests/hero-snapshot.js`, `inventory-snapshot.js`, `loot-snapshot.js`, `combat-snapshot.js` i `render-snapshot.js` (hash obrazu kilku scen). Uruchamiaj je na świeżo załadowanej stronie z bohaterem (instrukcja w plikach). Kolejne moduły przejdą na klasy etapami.

## Ważne ograniczenia

- **Klient jest autorytatywny.** Gra liczy walkę i EXP w przeglądarce, a serwer zapisuje to, co dostanie
  (z walidacją zakresów, ale bez weryfikacji, czy wynik jest uczciwy). Żeby zablokować oszustów,
  trzeba przenieść walkę i dropy na serwer — tabele `combats`, `combat_turns` i `monster_drops` są na to gotowe.
- Klasa **Łotr** z gry jest w bazie zapisana jako **Łucznik** (kod `archer`); serwer tłumaczy nazwy w obie strony.
- Cała baza jest w schemacie `kc`.
- W produkcji: postaw serwer za HTTPS (np. nginx/Caddy — WebSocket przejdzie jako `wss://`), ustaw `CORS_ORIGIN` oraz `TRUST_PROXY=1` (inaczej limity widzą tylko adres proxy).

## Gra z innego urządzenia w tej samej sieci (LAN)

1. Uruchom serwer — w konsoli zobaczysz linię `Inne urządzenia (Wi-Fi): http://192.168.x.x:8080`.
2. Windows: otwórz port w zaporze (PowerShell **jako administrator**):
   `netsh advfirewall firewall add rule name="Krolestwo Cieni" dir=in action=allow protocol=TCP localport=8080 profile=private`
   Sieć Wi-Fi musi być ustawiona jako **Prywatna** (Ustawienia → Sieć → Wi-Fi → właściwości).
3. Na telefonie / drugim komputerze (ten sam Wi-Fi) wpisz w przeglądarce ten adres IP z konsoli.

## Panel administratora

Pełny panel zarządzania (konta, postacie, potwory, przedmioty, instancje, ekonomia, eventy, aktualizacje, logi, raporty, ustawienia) pod `/admin/`. Instrukcja uruchomienia i opis funkcji: **[ADMIN.md](ADMIN.md)**.
