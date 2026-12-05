module.exports = { name: 'tts', execute: async ({ sock, from, m, reply, args }) => {
  const t = args.slice(1).join(' '); if (!t) return reply('Usage: .tts Hello');
  await sock.sendMessage(from, { audio: { url: `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q=${encodeURIComponent(t)}` }, mimetype: 'audio/mpeg', ptt: true }, { quoted: m });
}};
