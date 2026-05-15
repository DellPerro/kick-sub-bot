require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');
const { handleSubAdd } = require('./commands/subAdd');
const { handleButton } = require('./handlers/buttonHandler');
const { startWebServer } = require('./web/server');

// ── Discord Client ──────────────────────────────────────────────────────────
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

client.once('ready', () => {
  console.log(`✅ Bot Discord uruchomiony jako ${client.user.tag}`);
});

client.on('interactionCreate', async (interaction) => {
  if (interaction.isChatInputCommand() && interaction.commandName === 'sub_add') {
    await handleSubAdd(interaction);
  }
  if (interaction.isButton()) {
    await handleButton(interaction, client);
  }
});

client.login(process.env.DISCORD_TOKEN);

// ── Serwer webowy (obsługa callbacku OAuth Kick) ───────────────────────────
startWebServer(client);
