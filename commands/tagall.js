module.exports = { name: 'tagall', execute: async ({ sock, from }) => {
  if (!from.endsWith('@g.us')) return;
  const meta = await sock.groupMetadata(from);
  const mentions = meta.participants.map(p => p.id);
  await sock.sendMessage(from, { text: '📢 *TAG ALL*\n' + mentions.map(x => '@' + x.split('@')[0]).join('\n'), mentions });
}};
