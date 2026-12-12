// commands/tovid.js - FIXED: Sticker (WebP) -> Real MP4 Video
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

module.exports = {
  name: 'tovid',
  alias: ['tovideo', 'tov'],
  category: 'tools',
  desc: 'Convert sticker to video',
  async execute({ sock, from, m, reply, command }) {
    try {
      // ✅ SHIFT like tosticker: if they type .tovid, tell them to use .tov
      if (command === 'tovid') {
        return reply('🔄 Shifted bro!\n\nDon\'t use `.tovid`\nUse `.tov` instead\n\nExample:\nReply to sticker → type `.tov`\n\nFaster, same video 👑');
      }

      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const stickerMsg = quoted?.stickerMessage || m.message?.stickerMessage;

      if (!stickerMsg) return reply('❌ Reply to a sticker with `.tov`\n\nExample:\n1. Reply to sticker\n2. Type `.tov`');

      await reply('🔄 Making video...');

      const stream = await downloadContentFromMessage(stickerMsg, 'sticker');
      let buffer = Buffer.from([]);
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

      // Save temp files
      const tmpIn = path.join(__dirname, `../tmp_${Date.now()}.webp`);
      const tmpOut = path.join(__dirname, `../tmp_${Date.now()}.mp4`);
      fs.writeFileSync(tmpIn, buffer);

      // ✅ FIX: WebP -> MP4 with ffmpeg, or WhatsApp shows blank
      const convert = () => new Promise((resolve, reject) => {
        exec(`ffmpeg -y -i "${tmpIn}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${tmpOut}"`, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      try {
        await convert();
        const videoBuffer = fs.readFileSync(tmpOut);
        await sock.sendMessage(from, { video: videoBuffer, mimetype: 'video/mp4', caption: '🎬 *TOVID | G4S*\n> Da Licco 👑' }, { quoted: m });
      } catch (e) {
        console.log('ffmpeg failed:', e.message);
        // Fallback: send as video anyway, but warn
        await reply('⚠️ ffmpeg not installed on server, video may be blank.\nRun: `apt install ffmpeg` or `npm install ffmpeg-static`');
        await sock.sendMessage(from, { video: buffer, mimetype: 'video/mp4' }, { quoted: m }).catch(()=>{});
      } finally {
        try { fs.unlinkSync(tmpIn); } catch {}
        try { fs.unlinkSync(tmpOut); } catch {}
      }

    } catch (e) {
      console.log('tovid error:', e.message);
      await reply('❌ Failed: ' + e.message);
    }
  }
};
