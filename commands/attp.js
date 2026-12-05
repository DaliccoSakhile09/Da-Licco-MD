module.exports = { name: 'attp', execute: async ({ sock, from, m, reply, args }) => {
  const t = args.slice(1).join(' '); if (!t) return reply('Usage: .attp Hi');
  await sock.sendMessage(from, { sticker: { url: `https://api.davidcyriltech.my.id/tools/attp?text=${encodeURIComponent(t)}` } }, { quoted: m });
}};
