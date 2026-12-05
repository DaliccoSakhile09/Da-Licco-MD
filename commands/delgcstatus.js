module.exports = { name: 'delgcstatus', execute: async ({ sock, from, m, reply }) => {
  const q = m.message.extendedTextMessage?.contextInfo;
  if (!q?.stanzaId) return reply('Reply to the group status/message you want to delete, then .delgcstatus');
  await sock.sendMessage(from, { delete: { remoteJid: from, fromMe: false, id: q.stanzaId, participant: q.participant } });
  await reply('Group status deleted ✅');
}};
