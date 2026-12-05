module.exports = { name: 'delstatus', execute: async ({ sock, m, reply, isOwner }) => {
  if (!isOwner) return reply('❌ Owner only');
  const key = m.message.extendedTextMessage?.contextInfo?.stanzaId ? { remoteJid: 'status@broadcast', id: m.message.extendedTextMessage.contextInfo.stanzaId, participant: m.message.extendedTextMessage.contextInfo.participant } : m.key;
  await sock.sendMessage('status@broadcast', { delete: key }).catch(()=>{});
  await reply('Status deleted ✅');
}};
