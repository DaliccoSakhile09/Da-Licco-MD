module.exports = { name: 'del', execute: async ({ sock, from, m, reply, isOwner }) => {
  if (!isOwner) return reply('❌ Owner only');
  const q = m.message.extendedTextMessage?.contextInfo;
  if (!q?.stanzaId) return reply('Reply to a message with .del');
  await sock.sendMessage(from, { delete: { remoteJid: from, id: q.stanzaId, participant: q.participant } });
}};
