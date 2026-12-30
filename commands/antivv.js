const fs = require('fs');
const path = require('path');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

const FILE = path.join(__dirname, '..', 'data', 'antivv.json');
let settings = {};
try { settings = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}

function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(settings, null, 2));
}

function viewOnceContent(message) {
  return message?.viewOnceMessage?.message ||
         message?.viewOnceMessageV2?.message ||
         message?.viewOnceMessageV2Extension?.message ||
         message?.ephemeralMessage?.message?.viewOnceMessage?.message ||
         message?.ephemeralMessage?.message?.viewOnceMessageV2?.message ||
         null;
}

async function handle(sock, m) {
  const from = m.key?.remoteJid;
  if (!from || m.key.fromMe || from === 'status@broadcast') return false;

  const mode = settings[from]; // 'on' | 'owner' | undefined
  if (!mode) return false;

  const content = viewOnceContent(m.message);
  if (!content) return false;

  const type = content.imageMessage ? 'image'
             : content.videoMessage ? 'video'
             : content.audioMessage ? 'audio' : null;
  if (!type) return false;

  try {
    const buffer = await downloadMediaMessage(m, 'buffer', {}, {
      logger: console,
      reuploadRequest: sock.updateMediaMessage
    });
    if (!buffer?.length) return true;

    const sender = m.key.participant || from;
    const caption =
      `👁️ *ANTI VIEW ONCE | G4S*\n\n` +
      `From: @${sender.split('@')[0]}` +
      (content[`${type}Message`]?.caption
        ? `\nCaption: ${content[`${type}Message`].caption}` : '');

    const owner = process.env.OWNER_NUMBER
      ? process.env.OWNER_NUMBER.replace(/\D/g, '') + '@s.whatsapp.net'
      : null;
    const target = mode === 'owner' && owner ? owner : from;

    if (type === 'audio') {
      await sock.sendMessage(target, {
        audio: buffer,
        mimetype: content.audioMessage.mimetype || 'audio/ogg; codecs=opus',
        ptt: !!content.audioMessage.ptt
      }, { quoted: mode === 'owner' ? undefined : m });
      if (target !== from || true) {
        await sock.sendMessage(target, { text: caption, mentions: [sender] });
      }
    } else {
      await sock.sendMessage(target, {
        [type]: buffer,
        caption,
        mentions: [sender]
      }, { quoted: mode === 'owner' ? undefined : m });
    }
  } catch (e) {
    console.log('antivv:', e.message);
  }
  return true;
}

module.exports = {
  name: 'antivv',
  alias: ['antiviewonce', 'vv'],
  description: 'Reveal view once image, video and audio',
  category: 'group',
  handle,

  async execute({ from, reply, body }) {
    const arg = String(body || '').trim().split(/\s+/)[1]?.toLowerCase();

    if (!arg) {
      return reply(
        `👁️ *ANTI VIEW ONCE*\n\nStatus: *${settings[from] || 'off'}*\n\n` +
        `.antivv on = reveal in this chat\n` +
        `.antivv owner = send to owner privately\n` +
        `.antivv off`
      );
    }
    if (arg === 'off') delete settings[from];
    else if (['on', 'owner'].includes(arg)) settings[from] = arg;
    else return;

    save();
    return reply(`✅ Anti view once: *${settings[from] || 'off'}*`);
  }
};
