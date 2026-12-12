// commands/save.js - Status Saver
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

module.exports = {
  name: 'save',
  alias: ['savestatus', 'sv', 'ss'],
  category: 'tools',
  desc: 'Save status - reply to a status to save it',
  async execute({ sock, from, m, reply }) {
    try {
      // Must reply to a status / image / video
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const quotedParticipant = m.message?.extendedTextMessage?.contextInfo?.participant;
      const quotedId = m.message?.extendedTextMessage?.contextInfo?.stanzaId;

      const imgMsg = quoted?.imageMessage;
      const vidMsg = quoted?.videoMessage;
      const textMsg = quoted?.conversation || quoted?.extendedTextMessage?.text;
      const stickerMsg = quoted?.stickerMessage;

      if (!imgMsg && !vidMsg && !textMsg && !stickerMsg) {
        return reply(
`❌ *STATUS SAVER*

How to use:
1. Find a status you want to save
2. Reply to that status
3. Type \`.save\`

Bot will save it and send it back to you.

You can save:
📸 Image status
🎥 Video status
📝 Text status
🎨 Sticker status`
        );
      }

      const senderName = quotedParticipant ? `@${quotedParticipant.split('@')[0]}` : 'Someone';
      await reply('💾 Saving status...');

      // 1. IMAGE STATUS
      if (imgMsg) {
        const stream = await downloadContentFromMessage(imgMsg, 'image');
        let buf = Buffer.from([]);
        for await (const c of stream) buf = Buffer.concat([buf, c]);
        const cap = imgMsg.caption || '';
        await sock.sendMessage(from, {
          image: buf,
          caption: `💾 *SAVED STATUS*\n\n👤 From: ${senderName}\n📝 Caption: ${cap || 'No caption'}\n\n> Saved by DA-LICCO MD x G4S 👑`
        }, { quoted: m });
        return;
      }

      // 2. VIDEO STATUS
      if (vidMsg) {
        const stream = await downloadContentFromMessage(vidMsg, 'video');
        let buf = Buffer.from([]);
        for await (const c of stream) buf = Buffer.concat([buf, c]);
        const cap = vidMsg.caption || '';
        await sock.sendMessage(from, {
          video: buf,
          caption: `💾 *SAVED STATUS*\n\n👤 From: ${senderName}\n📝 Caption: ${cap || 'No caption'}\n\n> Saved by DA-LICCO MD x G4S 👑`
        }, { quoted: m });
        return;
      }

      // 3. TEXT STATUS
      if (textMsg) {
        await sock.sendMessage(from, {
          text: `💾 *SAVED STATUS*\n\n👤 From: ${senderName}\n\n📝 Text:\n${textMsg}\n\n> Saved by DA-LICCO MD x G4S 👑`
        }, { quoted: m });
        return;
      }

      // 4. STICKER STATUS
      if (stickerMsg) {
        const stream = await downloadContentFromMessage(stickerMsg, 'sticker');
        let buf = Buffer.from([]);
        for await (const c of stream) buf = Buffer.concat([buf, c]);
        await sock.sendMessage(from, { sticker: buf }, { quoted: m });
        await reply(`💾 *SAVED STATUS*\n\n👤 From: ${senderName}\nSticker saved 👑`);
        return;
      }

    } catch (e) {
      console.log('save error:', e.message);
      await reply('❌ Failed to save status: ' + e.message + '\n\nMake sure you replied to a status, and status is not expired.');
    }
  }
};
