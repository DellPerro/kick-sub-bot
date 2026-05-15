require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const commands = [
  new SlashCommandBuilder()
    .setName('sub_add')
    .setDescription('Wysyła wiadomość do weryfikacji subskrypcji Kick')
    .addStringOption((o) =>
      o.setName('kanał_kick').setDescription('Nazwa kanału Kick (np. daskicosin)').setRequired(true)
    )
    .addChannelOption((o) =>
      o.setName('kanał_discord').setDescription('Kanał Discord na którym pojawi się przycisk').setRequired(true)
    )
    .addRoleOption((o) =>
      o.setName('ranga').setDescription('Ranga do nadania po weryfikacji suba').setRequired(true)
    )
    .toJSON(),
];

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log('⏳ Rejestruję komendy slash...');
    await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commands });
    console.log('✅ Komendy slash zarejestrowane!');
  } catch (err) {
    console.error('❌ Błąd rejestracji:', err);
  }
})();
