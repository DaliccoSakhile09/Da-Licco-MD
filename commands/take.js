module.exports = { name: 'take', execute: async ({ sock, from, m, reply, args, downloadContentFromMessage }) => {
  const pack = args[1] || 'Da Licco'; const author = args[2] || 'Sakhile';
  const q = m.message.extendedTextMessage?.contextInfo?.quotedMessage?.stickerMessage;
  if (!q) return reply('Reply to a sticker with .take Pack Author');
  const s = await downloadContentFromMessage(q, 'sticker'); let b = Buffer.from([]); for await (const c of s) b = Buffer.concat([b,c]);
  await sock.sendMessage(from, { sticker: b, packname: pack, authorname: author }, { quoted: m });
}}; 
