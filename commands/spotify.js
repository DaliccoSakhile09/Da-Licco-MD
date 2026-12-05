const axios = require('axios');
module.exports = { name: 'spotify', execute: async ({ sock, from, m, reply, args }) => {
  const q = args.slice(1).join(' '); if (!q) return reply('Usage: .spotify <link or name>');
  await reply('⏳ Downloading Spotify...');
  try { const { data } = await axios.get(`https://api.davidcyriltech.my.id/download/spotify?url=${encodeURIComponent(q)}`); await sock.sendMessage(from, { audio: { url: data.result?.download }, mimetype: 'audio/mpeg' }, { quoted: m }); } catch { reply('Failed'); }
}};
