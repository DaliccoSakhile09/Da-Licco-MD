module.exports = { name: 'getpp', execute: async ({ sock, from, m, reply }) => {
  const target = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || m.message.extendedTextMessage?.contextInfo?.participant || from;
  try { const pp = await sock.profilePictureUrl(target, 'image'); await sock.sendMessage(from, { image: { url: pp } }, { quoted: m }); } catch { reply('No profile pic'); }
}}; 
