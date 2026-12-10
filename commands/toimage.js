const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

module.exports = {
  name: 'toimage',
  alias: ['toimg'],
  category: 'tools',
  desc: 'Convert sticker to image',
  async execute({ sock, from, m, reply }) {
    try {
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const stickerMsg = quoted?.stickerMessage || m.message?.stickerMessage;

      if (!stickerMsg) return reply('❌ Reply to a sticker with *.toimage*');

      await reply('🔄 Converting sticker to image...');

      const stream = await downloadContentFromMessage(stickerMsg, 'sticker');
      let buffer = Buffer.from([]);
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

      await sock.sendMessage(from, { image: buffer, caption: '✅ Sticker → Image\n> Powered by Da-Licco MD 👑' }, { quoted: m });
    } catch (e) {
      console.log('toimage error:', e.message);
      await reply('❌ Failed: ' + e.message);
    }
  }
};
