const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

module.exports = {
  name: 'tosticker',
  alias: ['tostick', 's'],
  category: 'tools',
  desc: 'Convert image/video to sticker',
  async execute({ sock, from, m, reply }) {
    try {
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const imgMsg = quoted?.imageMessage || m.message?.imageMessage;
      const vidMsg = quoted?.videoMessage || m.message?.videoMessage;

      if (!imgMsg && !vidMsg) return reply('❌ Send / Reply to an image or short video with *.tosticker*');

      await reply('🔄 Making sticker...');

      if (imgMsg) {
        const stream = await downloadContentFromMessage(imgMsg, 'image');
        let buffer = Buffer.from([]);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
        await sock.sendMessage(from, { sticker: buffer }, { quoted: m });
      } else {
        const stream = await downloadContentFromMessage(vidMsg, 'video');
        let buffer = Buffer.from([]);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
        await sock.sendMessage(from, { sticker: buffer }, { quoted: m });
      }
    } catch (e) {
      console.log('tosticker error:', e.message);
      await reply('❌ Failed: ' + e.message);
    }
  }
};
