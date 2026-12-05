const axios = require('axios');
module.exports = { name: 'song', execute: async ({ sock, from, m, reply, args }) => {
  const q = args.slice(1).join(' '); if (!q) return reply('Usage: .song Asake - Why Love');
  await reply('⏳ Downloading song...');
  try { const { data } = await axios.get(`https://api.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(q)}`); const url = data.result?.download || data.url; if (!url) return reply('Not found, try .play name'); await sock.sendMessage(from, { audio: { url }, mimetype: 'audio/mpeg' }, { quoted: m }); } catch { reply('Failed, try .play ' + q); }
}};
