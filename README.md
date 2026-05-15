# 🟢 Kick Sub Bot v2 – Discord

Bot weryfikuje subskrypcje Kick przez **oficjalny OAuth 2.1 Kick API** — tak samo jak kick.bot.
Cloudflare nie jest problemem, bo użytkownik loguje się sam przez stronę Kick.

---

## 🔄 Jak działa weryfikacja?

1. Admin używa `/sub_add` → bot wysyła embed z zielonym przyciskiem
2. Użytkownik klika **✅ Odbierz rangę Sub**
3. Bot odsyła mu (prywatnie) link do **oficjalnej strony logowania Kick**
4. Użytkownik loguje się swoim kontem Kick (zgoda na scope `user:read channel:read`)
5. Kick przekierowuje do serwera bota z kodem OAuth
6. Bot wymienia kod na token i **przez API Kick sprawdza subskrypcję**
7. Jeśli sub potwierdzone → ranga nadana automatycznie

---

## 📁 Struktura

```
kick-sub-bot/
├── index.js              ← Start bota
├── register.js           ← Rejestracja komend slash
├── package.json
├── .env                  ← Twoje sekrety
├── .env.example
├── commands/
│   └── subAdd.js         ← /sub_add
├── handlers/
│   └── buttonHandler.js  ← Kliknięcie przycisku → link OAuth
├── utils/
│   ├── kickOAuth.js      ← OAuth 2.1 + sprawdzanie suba
│   └── store.js          ← Przechowywanie konfiguracji
├── web/
│   └── server.js         ← Serwer Express (callback OAuth)
└── data/
    └── configs.json      ← Auto-generowany
```

---

## ⚙️ Instalacja krok po kroku

### 1. Node.js 18+
Pobierz z https://nodejs.org

### 2. Utwórz aplikację Discord
1. https://discord.com/developers/applications → **New Application**
2. Zakładka **Bot** → **Reset Token** → skopiuj token
3. **Privileged Gateway Intents** → włącz **Server Members Intent**
4. **OAuth2 → URL Generator**:
   - Scopes: `bot`, `applications.commands`
   - Permissions: `Manage Roles`, `Send Messages`
5. Zaproś bota na serwer

### 3. Utwórz aplikację Kick
1. https://dev.kick.com → **Create App**
2. Uzupełnij nazwę, opis
3. **Redirect URI** wpisz dokładnie:
   - lokalnie: `http://localhost:3000/auth/kick/callback`
   - produkcja: `https://twojadomena.com/auth/kick/callback`
4. Skopiuj **Client ID** i **Client Secret**
5. Scope: `user:read`, `channel:read`

### 4. Konfiguracja .env
```bash
cp .env.example .env
```
Wypełnij wszystkie pola w `.env`.

### 5. Instalacja i start
```bash
npm install
node register.js   # raz — rejestracja komend
node index.js      # uruchomienie bota
```

---

## 🌐 Dostępność serwera webowego

Bot **musi być dostępny z zewnątrz** pod adresem z `KICK_REDIRECT_URI`.

**Opcja A – Lokalny tunel (do testów):**
```bash
# Bezpłatny tunel ngrok
npx ngrok http 3000
# Skopiuj URL np. https://abc123.ngrok-free.app
# Ustaw KICK_REDIRECT_URI=https://abc123.ngrok-free.app/auth/kick/callback
# I dodaj ten URL w ustawieniach aplikacji Kick
```

**Opcja B – VPS/serwer (produkcja):**
```bash
# Na serwerze z domeną i SSL
# Nginx proxy na port 3000, certbot dla SSL
# KICK_REDIRECT_URI=https://twojadomena.com/auth/kick/callback
```

**Opcja C – PM2 jako usługa (Linux):**
```bash
npm install -g pm2
pm2 start index.js --name kick-sub-bot
pm2 save && pm2 startup
```

---

## 🚀 Użycie na serwerze Discord

```
/sub_add kanał_kick:daskicosin kanał_discord:#weryfikacja ranga:@KickSub
```

---

## ⚠️ Wymagania dla bota Discord

- Rola bota musi być **wyżej** niż ranga którą nadaje (ustawienia serwera → Role)
- Bot musi mieć uprawnienia **Manage Roles** i **Send Messages** na kanale

---

## ❓ FAQ

**Dlaczego nie można sprawdzić suba bez logowania?**
Kick blokuje zapytania serwerowe przez Cloudflare. Jedyna pewna metoda to OAuth — identycznie jak działa kick.bot i inne zaufane boty Kick.

**Czy Kick może zablokować tę metodę?**
Nie — to oficjalne, zatwierdzone API Kick. OAuth 2.1 jest stabilne.
