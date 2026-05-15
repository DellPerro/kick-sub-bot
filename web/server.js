const express = require('express');
const { exchangeCodeForToken, getKickUser, checkUserSubscription } = require('../utils/kickOAuth');
const { getPending, deletePending, getConfig } = require('../utils/store');

function startWebServer(discordClient) {
  const app = express();

  // ── Strona callbacku OAuth ─────────────────────────────────────────────
  app.get('/auth/kick/callback', async (req, res) => {
    const { code, state, error } = req.query;

    // Błąd po stronie Kick (np. użytkownik kliknął "Anuluj")
    if (error) {
      return res.send(renderPage('❌ Anulowano', 'Zamknąłeś okno logowania lub odmówiłeś dostępu. Wróć na Discord i spróbuj ponownie.', false));
    }

    if (!code || !state) {
      return res.status(400).send(renderPage('❌ Błąd', 'Nieprawidłowe żądanie — brak kodu lub stanu.', false));
    }

    // Sprawdź state → znajdź oczekujące żądanie
    const pending = getPending(state);
    if (!pending) {
      return res.status(400).send(renderPage('❌ Link wygasł', 'Ten link weryfikacyjny wygasł (ważność 10 minut) lub został już użyty. Wróć na Discord i kliknij przycisk ponownie.', false));
    }

    const { discordUserId, configId, guildId, codeVerifier } = pending;
    const config = getConfig(configId);

    if (!config) {
      return res.status(400).send(renderPage('❌ Błąd konfiguracji', 'Nie znaleziono konfiguracji dla tego panelu. Skontaktuj się z administratorem serwera.', false));
    }

    try {
      // 1. Wymień kod na token (przekaż codeVerifier dla PKCE)
      const tokenData = await exchangeCodeForToken(code, codeVerifier);
      const accessToken = tokenData.access_token;

      // 2. Pobierz dane użytkownika Kick
      const kickUser = await getKickUser(accessToken);
      const kickUsername = kickUser?.username || kickUser?.name || 'nieznany';

      // 3. Sprawdź subskrypcję
      const isSub = await checkUserSubscription(accessToken, config.kickChannel);

      // Usuń pending niezależnie od wyniku (jeden State = jedno użycie)
      deletePending(state);

      if (!isSub) {
        return res.send(renderPage(
          '❌ Brak subskrypcji',
          `Nie znaleziono aktywnej subskrypcji konta <b>${escHtml(kickUsername)}</b> na kanale <b>${escHtml(config.kickChannel)}</b>.<br><br>Upewnij się, że zalogowałeś się na właściwe konto Kick i masz aktywne sub. Wróć na Discord i spróbuj ponownie.`,
          false
        ));
      }

      // 4. Nadaj rangę Discord
      const guild = await discordClient.guilds.fetch(guildId);
      const member = await guild.members.fetch(discordUserId);

      if (member.roles.cache.has(config.roleId)) {
        return res.send(renderPage(
          '✅ Już masz rangę!',
          `Konto Kick <b>${escHtml(kickUsername)}</b> zostało zweryfikowane, ale ranga <b>&lt;@&amp;${config.roleId}&gt;</b> była już przypisana do Twojego konta Discord. Możesz zamknąć tę stronę.`,
          true
        ));
      }

      await member.roles.add(config.roleId);
      console.log(`✅ Ranga nadana: Discord=${discordUserId} Kick=${kickUsername} Kanał=${config.kickChannel}`);

      return res.send(renderPage(
        '✅ Weryfikacja zakończona!',
        `Subskrypcja konta <b>${escHtml(kickUsername)}</b> na kanale <b>${escHtml(config.kickChannel)}</b> została potwierdzona.<br><br>Ranga zostaje nadana na Twoim koncie Discord. Możesz zamknąć tę stronę. 🎉`,
        true
      ));

    } catch (err) {
      console.error('❌ Błąd weryfikacji OAuth:', err);
      deletePending(state);
      return res.status(500).send(renderPage(
        '❌ Błąd serwera',
        'Wystąpił nieoczekiwany błąd podczas weryfikacji. Spróbuj ponownie za chwilę lub skontaktuj się z administratorem.',
        false
      ));
    }
  });

  // Healthcheck
  app.get('/health', (_, res) => res.json({ status: 'ok' }));

  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`🌐 Serwer webowy uruchomiony na porcie ${port}`);
    console.log(`   Callback URL: ${process.env.KICK_REDIRECT_URI}`);
  });
}

// ── Helpers ────────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderPage(title, message, success) {
  const color = success ? '#53fc18' : '#ff4444';
  const bg    = success ? '#0d1f0d' : '#1f0d0d';
  return `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escHtml(title)} – Kick Sub Bot</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #0f0f0f;
      color: #e0e0e0;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 20px;
    }
    .card {
      background: ${bg};
      border: 2px solid ${color};
      border-radius: 16px;
      padding: 40px;
      max-width: 480px;
      width: 100%;
      text-align: center;
      box-shadow: 0 0 40px ${color}33;
    }
    .icon { font-size: 64px; margin-bottom: 16px; }
    h1 { color: ${color}; font-size: 1.6rem; margin-bottom: 16px; }
    p { line-height: 1.6; color: #ccc; font-size: 0.95rem; }
    .kick-logo {
      display: inline-block;
      background: #53fc18;
      color: #000;
      font-weight: 900;
      font-size: 0.8rem;
      padding: 2px 8px;
      border-radius: 4px;
      margin-bottom: 24px;
      letter-spacing: 1px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="kick-logo">KICK</div>
    <div class="icon">${success ? '🟢' : '🔴'}</div>
    <h1>${escHtml(title)}</h1>
    <p>${message}</p>
  </div>
</body>
</html>`;
}

module.exports = { startWebServer };
