module.exports = { name: 'tourl', execute: async ({ sock, from, m, reply, downloadContentFromMessage }) => {
  const img = m.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage || m.message.imageMessage;
  if (!img) return reply('Reply to image with .tourl');
  await reply('Uploading... use .getpp style - catbox upload needs API key, for now send as sticker');
}}; 
