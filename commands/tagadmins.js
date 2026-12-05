module.exports = { name: 'tagadmins', execute: async ({ sock, from }) => {
  const meta = await sock.groupMetadata(from);
  const admins = meta.participants.filter(p => p.admin).map(p => p.id);
  await sock.sendMessage(from, { text: '👑 *ADMINS*\n' + admins.map(x => '@' + x.split('@')[0]).join('\n'), mentions: admins });
}}; 
