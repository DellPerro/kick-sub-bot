require('dotenv').config();

const { Client, GatewayIntentBits } = require('discord.js');
const { handleSubAdd } = require('./commands/subAdd');
const { handleButton } = require('./handlers/buttonHandler');
const { startWebServer } = require('./web/server');

// 🔐 Sprawdzenie ENV (ważne na Render!)
const requiredEnv = [
  'DISCORD_TOKEN',
  'KICK_CLIENT_ID',
  'KICK_CLIENT_SECRET',
  'KICK_REDIRECT_URI',
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`❌ Brakuje zmiennej ENV: ${key}`);
  }
}

// ── Discord Client ─────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

client.once('ready', () => {
  console.log(`✅ Bot Discord uruchomiony jako ${client.user.tag}`);
});

// ── INTERAKCJE ────────────────────────────────────────────
client.on('interactionCreate', async (interaction) => {
  try {
    // slash command
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'sub_add') {
        await handleSubAdd(interaction);
      }
    }

    // button
    if (interaction.isButton()) {
      await handleButton(interaction, client);
    }

  } catch (err) {
    console.error('❌ Interaction error:', err);

    if (interaction.replied || interaction.deferred) {
      interaction.followUp({ content: '❌ Wystąpił błąd', ephemeral: true });
    } else {
      interaction.reply({ content: '❌ Wystąpił błąd', ephemeral: true });
    }
  }
});

// ── START ─────────────────────────────────────────────────
(async () => {
  try {
    await client.login(process.env.DISCORD_TOKEN);

    // 🔥 START WEB SERVER (OAuth Kick)
    startWebServer(client);

    console.log('🌐 Web server + OAuth gotowy');

  } catch (err) {
    console.error('❌ Błąd startu:', err);
  }
})();
