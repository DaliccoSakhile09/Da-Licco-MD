async function openViewOnce(sock, from, m, reply, downloadContentFromMessage, mode) {
  try {
    const ctx = m.message?.extendedTextMessage?.contextInfo || m.message?.imageMessage?.contextInfo || m.message?.videoMessage?.contextInfo;
    const quoted = ctx?.quotedMessage;
    if (!quoted) return false;

    let inner = null;
    let type = null;

    if (quoted.viewOnceMessageV2?.message) inner = quoted.viewOnceMessageV2.message;
    else if (quoted.viewOnceMessage?.message) inner = quoted.viewOnceMessage.message;
    else if (quoted.viewOnceMessageV2Extension?.message) inner = quoted.viewOnceMessageV2Extension.message;
    else if (quoted.imageMessage?.viewOnce) inner = quoted;
    else if (quoted.videoMessage?.viewOnce) inner = quoted;

    if (!inner) return false;
    if (inner.imageMessage) type = 'image';
    else if (inner.videoMessage) type = 'video';
    else return false;

    const stream = await downloadContentFromMessage(inner[type + 'Message'], type);
    let buffer = Buffer.from([]);
    for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

    if (mode === 'vv2') {
      // Send as document - full quality
      if (type === 'image') {
        await sock.sendMessage(from, { document: buffer, mimetype: 'image/jpeg', fileName: 'viewonce.jpg' }, { quoted: m });
      } else {
        await sock.sendMessage(from, { document: buffer, mimetype: 'video/mp4', fileName: 'viewonce.mp4' }, { quoted: m });
      }
    } else {
      // Normal vv / auto - send as normal media
      if (type === 'image') {
        await sock.sendMessage(from, { image: buffer, caption: '✅ View Once opened by Da-licco MD' }, { quoted: m });
      } else {
        await sock.sendMessage(from, { video: buffer, caption: '✅ View Once opened by Da-licco MD' }, { quoted: m });
      }
    }
    return true;
  } catch (e) {
    console.log('VV error:', e.message);
    await reply('❌ Failed to open View Once: ' + e.message).catch(()=>{});
    return true;
  }
}

module.exports = {
  name: 'vv',
  alias: ['vv2', 'viewonce', 'rvo'],
  openViewOnce,
  async execute({ sock, from, m, reply, downloadContentFromMessage, command }) {
    const done = await openViewOnce(sock, from, m, reply, downloadContentFromMessage, command);
    if (!done) return reply('❌ Reply to a View Once photo/video with .vv');
  }
};
