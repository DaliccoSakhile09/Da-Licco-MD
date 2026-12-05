module.exports = { name: 'block', execute: async ({ sock, m, reply, isOwner }) => {
  if (!isOwner) return reply('❌ Owner only');
  const target = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || m.message.extendedTextMessage?.contextInfo?.participant || m.key.remoteJid;
  await sock.updateBlockStatus(target, 'block'); await reply('Blocked ✅');
}};
