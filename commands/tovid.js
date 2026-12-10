const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

module.exports = {
  name: 'tovid',
  alias: ['tovideo', 'tomp4'],
  category: 'tools',
  desc: 'Convert sticker to video',
  async execute({ sock, from, m, reply }) {
    try {
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const stickerMsg = quoted?.stickerMessage || m.message?.stickerMessage;

      if (!stickerMsg) return reply('❌ Reply to a sticker with *.tovid*');

      await reply('🔄 Converting sticker to video...');

      const stream = await downloadContentFromMessage(stickerMsg, 'sticker');
      let buffer = Buffer.from([]);
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

      // WhatsApp plays animated webp as video if sent as video with gifPlayback
      await sock.sendMessage(from, { video: buffer, mimetype: 'video/mp4', gifPlayback: true, caption: '✅ Sticker → Video\n> Powered by Da-Licco MD 👑' }, { quoted: m });
    } catch (e) {
      console.log('tovid error:', e.message);
      await reply('❌ Failed: ' + e.message);
    }
  }
};
