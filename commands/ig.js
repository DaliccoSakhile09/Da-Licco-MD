const axios = require('axios');
module.exports = { name: 'Instagram', execute: async ({ sock, from, m, reply, args }) => {
  const url = args[1]; if (!url) return reply('Usage: .ig <link>');
  await reply('⏳ Downloading Instagram...');
  try { const { data } = await axios.get(`https://api.davidcyriltech.my.id/download/tiktok?url=${encodeURIComponent(url)}`); const v = data.result?.video || data.video; await sock.sendMessage(from, { video: { url: v }, caption: '> Powered by Da Licco 👑' }, { quoted: m }); } catch { reply('Failed, link may be private'); }
}};
