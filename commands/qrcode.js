module.exports = { name: 'qrcode', execute: async ({ sock, from, m, reply, args }) => {
  const t = args.slice(1).join(' '); if (!t) return reply('Usage: .qrcode hello');
  await sock.sendMessage(from, { image: { url: `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(t)}` }, caption: t }, { quoted: m });
}};
