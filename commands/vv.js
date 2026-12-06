// vv.js - works with auto-save in index.js
module.exports = {
  name: 'vv',
  alias: ['vv2', 'viewonce', 'vo'],
  async execute({ sock, from, m, reply }) {
    try {
      const ctx = m.message?.extendedTextMessage?.contextInfo;
      const quoted = ctx?.quotedMessage;
      const stanzaId = ctx?.stanzaId; // ID of original View Once

      if (!quoted || !stanzaId) return reply('👀 Reply to a View Once photo/video with .vv');

      // Get from cache saved in index.js
      const saved = global.viewOnceCache?.get(stanzaId);
      if (!saved) {
        return reply('❌ I did not save this one.\n\nWhy: This View Once was sent BEFORE I added auto-save, or you already opened it before bot saw it.\n\nSend a NEW View Once now and try again - do NOT open it first.');
      }

      if (saved.type === 'image') {
        await sock.sendMessage(from, { image: saved.buffer, caption: '👀 *View Once Opened*\n> Powered by Da Licco 👑' }, { quoted: m });
      } else if (saved.type === 'video') {
        await sock.sendMessage(from, { video: saved.buffer, caption: '👀 *View Once Opened*\n> Powered by Da Licco 👑' }, { quoted: m });
      } else if (saved.type === 'audio') {
        await sock.sendMessage(from, { audio: saved.buffer, mimetype: 'audio/mp4', ptt: true }, { quoted: m });
      }
    } catch (e) {
      console.log('VV error:', e.message);
      await reply('❌ VV failed: ' + e.message);
    }
  }
};
