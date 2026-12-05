module.exports = { name: 'vv', execute: async ({ sock, from, m, reply, downloadContentFromMessage, isOwner }) => {
  if (!isOwner) return reply('❌ Owner only');
  try {
    const ctx = m.message.extendedTextMessage?.contextInfo;
    let q = ctx?.quotedMessage;

    if (!q) return reply('❌ Reply to a View Once photo/video with .vv\n\nNOTE: You must reply DIRECTLY to the View Once message itself, not to a normal message.');

    // WhatsApp hides View Once in different wrappers - check ALL of them
    // 1. ephemeralMessage wrapper
    if (q.ephemeralMessage) q = q.ephemeralMessage.message;
    // 2. viewOnce wrappers
    let inner = q.viewOnceMessage?.message || q.viewOnceMessageV2?.message || q.viewOnceMessageV2Extension?.message || q;

    // 3. If inner still has ephemeral inside
    if (inner?.ephemeralMessage) inner = inner.ephemeralMessage.message;

    // 4. If inner has documentWithCaption etc
    const imgMsg = inner?.imageMessage || inner?.documentWithCaptionMessage?.message?.imageMessage;
    const vidMsg = inner?.videoMessage || inner?.documentWithCaptionMessage?.message?.videoMessage;
    const audMsg = inner?.audioMessage;

    if (!imgMsg && !vidMsg && !audMsg) {
      console.log('VV DEBUG - quoted keys:', Object.keys(q), 'inner keys:', inner ? Object.keys(inner) : 'no inner');
      return reply('❌ This is not a View Once. I found: ' + Object.keys(inner || {}).join(', ') + '\n\nTry: Open the View Once yourself first, then reply to it with .vv');
    }

    await reply('👀 Opening View Once...');

    if (imgMsg) {
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.from([]);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      await sock.sendMessage(from, { image: buf, caption: '👀 View Once opened - Da Licco 👑' }, { quoted: m });
      return;
    }
    if (vidMsg) {
      const stream = await downloadContentFromMessage(vidMsg, 'video');
      let buf = Buffer.from([]);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      await sock.sendMessage(from, { video: buf, caption: '👀 View Once opened - Da Licco 👑' }, { quoted: m });
      return;
    }
    if (audMsg) {
      const stream = await downloadContentFromMessage(audMsg, 'audio');
      let buf = Buffer.from([]);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      await sock.sendMessage(from, { audio: buf, mimetype: 'audio/mpeg', ptt: true }, { quoted: m });
      return;
    }
  } catch (e) {
    console.log('VV ERROR:', e);
    await reply('❌ VV failed: ' + e.message);
  }
}};
