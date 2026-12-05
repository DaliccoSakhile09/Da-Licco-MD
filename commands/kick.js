module.exports = { name: 'kick', execute: async ({ sock, from, m, reply }) => {
  if (!from.endsWith('@g.us')) return reply('Group only');
  let target = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || m.message.extendedTextMessage?.contextInfo?.participant;
  if (!target) return reply('Reply / tag someone to kick');
  await sock.groupParticipantsUpdate(from, [target], 'remove');
  await reply('Kicked ✅');
}};
