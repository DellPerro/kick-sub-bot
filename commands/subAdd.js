const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } = require('discord.js');
const { saveConfig } = require('../utils/store');

async function handleSubAdd(interaction) {
  if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({ content: '❌ Tylko administratorzy mogą używać tej komendy.', ephemeral: true });
  }

  const kickChannel   = interaction.options.getString('kanał_kick').toLowerCase().trim();
  const targetChannel = interaction.options.getChannel('kanał_discord');
  const role          = interaction.options.getRole('ranga');

  // configId jednoznacznie identyfikuje dany "panel weryfikacji"
  const configId = `${interaction.guildId}_${kickChannel}`;

  saveConfig(configId, {
    kickChannel,
    roleId:  role.id,
    guildId: interaction.guildId,
  });

  const embed = new EmbedBuilder()
    .setColor(0x53fc18)
    .setTitle(`🟢 Weryfikacja Kick Sub – ${kickChannel}`)
    .setDescription(
      `Kliknij przycisk poniżej, aby nadać sobie rangę subskrypcji **Kick** jeżeli ją posiadasz.\n\n` +
      `Po kliknięciu zostaniesz przekierowany na stronę logowania Kick, która potwierdzi Twój status subskrybenta kanału **${kickChannel}**.`
    )
    .setFooter({ text: 'Weryfikacja przez oficjalne API Kick' })
    .setTimestamp();

  const button = new ButtonBuilder()
    .setCustomId(`kicksub_${configId}`)
    .setLabel('✅ Odbierz rangę Sub')
    .setStyle(ButtonStyle.Success);

  await targetChannel.send({ embeds: [embed], components: [new ActionRowBuilder().addComponents(button)] });
  await interaction.reply({ content: `✅ Panel weryfikacji wysłany na ${targetChannel}.`, ephemeral: true });
}

module.exports = { handleSubAdd };
