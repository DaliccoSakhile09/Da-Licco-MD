const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

module.exports = {
  name: 'vv',
  alias: ['vv2', 'viewonce'],
  category: 'owner',
  desc: 'Recover ViewOnce message',
  async execute({ sock, from, m, reply }) {
    try {
      const quotedId = m.message?.extendedTextMessage?.contextInfo?.stanzaId;
      const quotedParticipant = m.message?.extendedTextMessage?.contextInfo?.participant;

      // Make sure cache exists
      if (!global.viewOnceCache) global.viewOnceCache = new Map();

      // Try 4 ways to find it
      let data = null;
      if (quotedId) data = global.viewOnceCache.get(quotedId);
      if (!data && quotedId) data = global.viewOnceCache.get(from + '_' + quotedId);
      if (!data && quotedId && quotedParticipant) data = global.viewOnceCache.get(quotedParticipant + '_' + quotedId);
      // Fallback: last VV in this chat
      if (!data) data = global.viewOnceCache.get('last_' + from);

      // Last try: try to download from quotedMessage itself
      if (!data) {
        const quotedMsg = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const vo2 = quotedMsg?.viewOnceMessageV2?.message || quotedMsg?.viewOnceMessage?.message || quotedMsg?.viewOnceMessageV2Extension?.message;
        if (vo2) {
          const img2 = vo2.imageMessage; const vid2 = vo2.videoMessage; const aud2 = vo2.audioMessage;
          const type2 = img2 ? 'image' : vid2 ? 'video' : aud2 ? 'audio' : null;
          const obj2 = img2 || vid2 || aud2;
          if (type2 && obj2) {
            const stream = await downloadContentFromMessage(obj2, type2);
            let buf = Buffer.from([]); for await (const c of stream) buf = Buffer.concat([buf, c]);
            data = { type: type2, buffer: buf };
          }
        }
      }

      if (!data) {
        return reply('❌ No ViewOnce found.\n\n1. Bot must have been ONLINE when the ViewOnce was sent\n2. You must REPLY directly to that ViewOnce with .vv\n3. If bot restarted, the VV is gone (cache cleared)');
      }

      if (data.type === 'image') await sock.sendMessage(from, { image: data.buffer, caption: '👀 ViewOnce recovered' }, { quoted: m });
      else if (data.type === 'video') await sock.sendMessage(from, { video: data.buffer, caption: '👀 ViewOnce recovered' }, { quoted: m });
      else if (data.type === 'audio') await sock.sendMessage(from, { audio: data.buffer, mimetype: 'audio/mp4', ptt: true }, { quoted: m });
      else return reply('❌ Unknown VV type: ' + data.type);

    } catch (e) {
      console.log('VV failed:', e.message);
      await reply('VV failed: ' + e.message);
    }
  }
}; 
