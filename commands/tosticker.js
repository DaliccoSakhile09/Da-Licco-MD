const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

let sharp = null;
try { sharp = require('sharp'); } catch {}

module.exports = {
  name: 'tosticker',
  alias: ['tostick', 's'],
  category: 'tools',
  desc: 'Convert image/video to sticker',
  async execute({ sock, from, m, reply, command }) {
    try {
      // ✅ SHIFT: If someone types .tosticker, tell them to use alias .s instead
      if (command === 'tosticker') {
        return reply('🔄 Shifted bro!\n\nDon\'t use `.tosticker`\nUse `.s` instead\n\nExample:\nReply to image → type `.s`\n\nFaster, same sticker 👑');
      }

      // ✅ Only .s / .tostick will actually make sticker from here
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const imgMsg = quoted?.imageMessage || m.message?.imageMessage;
      const vidMsg = quoted?.videoMessage || m.message?.videoMessage;

      if (!imgMsg && !vidMsg) return reply('❌ Send / Reply to an image or short video with *.s*');

      await reply('🔄 Making sticker...');

      if (imgMsg) {
        const stream = await downloadContentFromMessage(imgMsg, 'image');
        let buffer = Buffer.from([]);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

        let stickerBuffer = buffer;
        if (sharp) {
          try {
            stickerBuffer = await sharp(buffer)
              .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
              .webp({ quality: 80 })
              .toBuffer();
          } catch (e) {
            console.log('Sharp image convert failed:', e.message);
          }
        }

        await sock.sendMessage(from, { sticker: stickerBuffer }, { quoted: m });
      } else {
        const stream = await downloadContentFromMessage(vidMsg, 'video');
        let buffer = Buffer.from([]);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

        let stickerBuffer = buffer;
        let converted = false;
        try {
          const { Sticker } = require('wa-sticker-formatter');
          const sticker = new Sticker(buffer, { pack: 'G4S', author: 'Da Licco', type: 'full', quality: 70 });
          stickerBuffer = await sticker.toBuffer();
          converted = true;
        } catch (e) {
          console.log('wa-sticker-formatter not installed:', e.message);
        }

        if (!converted) {
          await reply('⚠️ For video stickers, install: `npm install wa-sticker-formatter`\nTrying to send anyway...');
        }

        await sock.sendMessage(from, { sticker: stickerBuffer }, { quoted: m });
      }
    } catch (e) {
      console.log('tosticker error:', e.message);
      await reply('❌ Failed: ' + e.message);
    }
  }
};
