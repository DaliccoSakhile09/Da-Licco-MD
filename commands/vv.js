module.exports = {
  name: 'vv',
  alias: ['vv2', 'viewonce', 'vo'],
  async execute({ sock, from, m, reply, downloadContentFromMessage }) {
    try {
      const ctx = m.message?.extendedTextMessage?.contextInfo;
      const quoted = ctx?.quotedMessage;
      if (!quoted) return reply('👀 Reply to a View Once photo/video with .vv');

      // Check ALL view-once types
      const vo = quoted.viewOnceMessageV2 || quoted.viewOnceMessage || quoted.viewOnceMessageV2Extension || quoted.viewOnceMessageV2Extension?.message;
      const inner = vo?.message || vo;

      const imgMsg = inner?.imageMessage || quoted.imageMessage;
      const vidMsg = inner?.videoMessage || quoted.videoMessage;
      const audioMsg = inner?.audioMessage || quoted.audioMessage;

      if (!imgMsg && !vidMsg && !audioMsg) {
        return reply('❌ That is not a View Once message.\nReply to a View Once photo/video with .vv');
      }

      await reply('👀 Opening View Once...');

      if (imgMsg) {
        const stream = await downloadContentFromMessage(imgMsg, 'image');
        let buf = Buffer.from([]);
        for await (const c of stream) buf = Buffer.concat([buf, c]);
        await sock.sendMessage(from, { image: buf, caption: '👀 *View Once Opened*\n> Powered by Da Licco 👑' }, { quoted: m });
      }

      if (vidMsg) {
        const stream = await downloadContentFromMessage(vidMsg, 'video');
        let buf = Buffer.from([]);
        for await (const c of stream) buf = Buffer.concat([buf, c]);
        await sock.sendMessage(from, { video: buf, caption: '👀 *View Once Opened*\n> Powered by Da Licco 👑' }, { quoted: m });
      }

      if (audioMsg) {
        const stream = await downloadContentFromMessage(audioMsg, 'audio');
        let buf = Buffer.from([]);
        for await (const c of stream) buf = Buffer.concat([buf, c]);
        await sock.sendMessage(from, { audio: buf, mimetype: 'audio/mp4', ptt: true }, { quoted: m });
      }

    } catch (e) {
      console.log('VV error:', e.message);
      await reply('❌ VV failed: ' + e.message + '\nTry again - make sure you REPLIED to the View Once message.');
    }
  }
};
