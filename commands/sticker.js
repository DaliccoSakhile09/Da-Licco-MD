module.exports = { name: 'sticker', execute: async ({ sock, from, m, reply, downloadContentFromMessage }) => {
  const img = m.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage || m.message.imageMessage;
  if (!img) return reply('Send/reply image with .sticker');
  const s = await downloadContentFromMessage(img, 'image'); let b = Buffer.from([]); for await (const c of s) b = Buffer.concat([b,c]);
  await sock.sendMessage(from, { sticker: b }, { quoted: m });
}}; 
