const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'antistatus.json');
let settings = {};
try { settings = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}

function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(settings, null, 2));
}
function get(from) {
  return settings[from] || { statusmention: 'off', gstatus: false };
}

function unwrap(message) {
  return message?.ephemeralMessage?.message ||
         message?.viewOnceMessage?.message ||
         message?.viewOnceMessageV2?.message || message || {};
}
function isGroupStatus(m) {
  const msg = unwrap(m.message);
  return m.isGroupStatus === true || m.statusKind === 'group' ||
    !!msg.groupStatusMessageV2 || !!m.message?.groupStatusMessageV2;
}
function isStatusMention(m) {
  const msg = unwrap(m.message);
  return !!msg.groupStatusMentionMessage || !!msg.statusMentionMessage;
}

async function adminInfo(sock, from, sender) {
  const metadata = await sock.groupMetadata(from);
  const botPhone = sock.user.id.split(':')[0] + '@s.whatsapp.net';
  const botLid = sock.user.lid?.split(':')[0] + '@lid';
  const find = (ids) => metadata.participants.find(p =>
    ids.includes(p.id) || ids.includes(p.phoneNumber) || ids.includes(p.lid));
  const bot = find([botPhone, botLid]);
  const user = find([sender]);
  return { botIsAdmin: !!bot?.admin, senderIsAdmin: !!user?.admin };
}

async function handle(sock, m) {
  const from = m.key?.remoteJid;
  const sender = m.key?.participant;
  if (!from?.endsWith('@g.us') || !sender || m.key.fromMe) return false;

  const config = get(from);
  const gstatus = isGroupStatus(m);
  const mention = !gstatus && isStatusMention(m);
  if (!gstatus && !mention) return false;
  if (gstatus && !config.gstatus) return true;
  if (mention && config.statusmention === 'off') return true;

  try {
    const { botIsAdmin, senderIsAdmin } = await adminInfo(sock, from, sender);
    if (!botIsAdmin || senderIsAdmin) return true; // only admins can delete

    if (gstatus) {
      await sock.sendMessage(from, { delete: m.key }, { groupStatus: true });
      await sock.sendMessage(from, {
        text: `⚠️ @${sender.split('@')[0]} group status is not allowed here.`,
        mentions: [sender]
      });
    } else {
      await sock.sendMessage(from, { delete: m.key });
      if (config.statusmention === 'warn') {
        await sock.sendMessage(from, {
          text: `⚠️ @${sender.split('@')[0]} do not mention this group in your status.`,
          mentions: [sender]
        });
      }
      if (config.statusmention === 'kick') {
        await sock.groupParticipantsUpdate(from, [sender], 'remove');
      }
    }
  } catch (e) {
    console.log('antistatus:', e.message);
  }
  return true; // never process status/mention as command
}

module.exports = {
  name: 'antistatus',
  alias: ['delgcstatus', 'delstatus'],
  description: 'Anti status mention and anti group status',
  category: 'group',
  handle,

  async execute({ sock, from, m, reply, body }) {
    if (!from.endsWith('@g.us')) return;
    const args = String(body || '').trim().split(/\s+/).slice(1)
      .map(a => a.toLowerCase());
    const config = get(from);

    if (!args.length) {
      return reply(
        `🛡️ *ANTISTATUS*\n\n` +
        `Status mention: *${config.statusmention}*\n` +
        `Group status: *${config.gstatus ? 'delete + warn' : 'off'}*\n\n` +
        `.antistatus statusmention delete/warn/kick/off\n` +
        `.antistatus gstatus on/off\n` +
        `.antistatus off`
      );
    }

    const turningOn = args[0] !== 'off' &&
      !(args[1] === 'off');
    if (turningOn) {
      const { botIsAdmin } = await adminInfo(sock, from, m.key.participant);
      if (!botIsAdmin) {
        return reply('❌ Make me admin first, only admins can delete group status');
      }
    }

    if (args[0] === 'off') {
      settings[from] = { statusmention: 'off', gstatus: false };
    } else if (['statusmention', 'mention'].includes(args[0])) {
      if (!['delete', 'warn', 'kick', 'off'].includes(args[1])) return;
      settings[from] = { ...config, statusmention: args[1] };
    } else if (['gstatus', 'gcstatus', 'groupstatus'].includes(args[0])) {
      if (!['on', 'off'].includes(args[1])) return;
      settings[from] = { ...config, gstatus: args[1] === 'on' };
    } else return;

    save();
    const c = get(from);
    return reply(
      `✅ *ANTISTATUS UPDATED*\n\n` +
      `Status mention: *${c.statusmention}*\n` +
      `Group status: *${c.gstatus ? 'delete + warn' : 'off'}*`
    );
  }
};
