const { buildKickOAuthUrl } = require('../utils/kickOAuth');
const { savePending } = require('../utils/store');
const crypto = require('crypto');

async function handleButton(interaction, client) {
  if (!interaction.customId.startsWith('kicksub_')) return;

  const configId = interaction.customId.replace('kicksub_', '');

  // Wygeneruj unikalny state — łączy użytkownika z weryfikacją
  const state = crypto.randomBytes(16).toString('hex');

  // Zapisz oczekujące żądanie (state → discordUserId + configId)
  savePending(state, {
    discordUserId: interaction.user.id,
    configId,
    guildId: interaction.guildId,
    expiresAt: Date.now() + 10 * 60 * 1000, // 10 minut
  });

  const oauthUrl = buildKickOAuthUrl(state);

  await interaction.reply({
    content:
      `### 🔐 Zaloguj się przez Kick, aby zweryfikować subskrypcję\n\n` +
      `[➡️ Kliknij tutaj, aby zalogować się przez Kick](${oauthUrl})\n\n` +
      `> Link wygasa za **10 minut**. Nie udostępniaj go nikomu.`,
    ephemeral: true,
  });
}

module.exports = { handleButton };
