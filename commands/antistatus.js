// commands/antistatus.js - ALL ANTISTATUS HERE, NOT IN INDEX
const fs = require('fs');

const warnsMap = new Map();

function loadSettings() {
  try {
    const s = JSON.parse(fs.readFileSync('./settings.json'));
    if (s.antistatus === undefined) s.antistatus = false;
    if (!s.antistatusAction) s.antistatusAction = 'warn';
    return s;
  } catch {
    return { antistatus: false, antistatusAction: 'warn' };
  }
}

function saveSettings(settings) {
  try { fs.writeFileSync('./settings.json', JSON.stringify(settings, null, 2)); } catch {}
}

module.exports = {
  name: 'antistatus',
  alias: ['antistat', 'as'],

  // ===== 1. TOGGLE - .antistatus on / warn / kick / off =====
  async execute({ reply, isOwner, args }) {
    if (!isOwner) return reply('❌ Owner only 👑');

    const settings = loadSettings();
    const val = args[1]?.toLowerCase();

    if (val === 'on' || val === 'warn') {
      settings.antistatus = true;
      settings.antistatusAction = 'warn';
      saveSettings(settings);
      return reply('✅ Antistatus ON - WARN MODE 📱\n1st status = Delete + Warn\n2nd status = Delete + Kick\nBot must be admin.');
    }
    if (val === 'kick') {
      settings.antistatus = true;
      settings.antistatusAction = 'kick';
      saveSettings(settings);
      return reply('✅ Antistatus ON - KICK MODE 📱\n1st status = Delete + Kick instantly!\nBot must be admin.');
    }
    if (val === 'off') {
      settings.antistatus = false;
      saveSettings(settings);
      return reply('❌ Antistatus OFF');
    }
    return reply(`📱 Antistatus: ${settings.antistatus ? 'ON ✅ (' + settings.antistatusAction + ')' : 'OFF ❌'}\n.antistatus on / warn / kick / off`);
  },

  // ===== 2. CHECK - RUNS ON EVERY GROUP MESSAGE, SAME AS ANTILINK =====
  // This is called from index, but ALL logic lives here in commands/
  async check({ sock, from, m, sender, isGroup, isOwner, body, reply, PREFIX }) {
    if (!isGroup || isOwner) return false;
    if (body && body.startsWith(PREFIX)) return false;

    const settings = loadSettings();
    if (!settings.antistatus) return false;

    // Group status = viewOnce image/video, or status participant
    const isGroupStatus = m.message?.imageMessage?.viewOnce || m.message?.videoMessage?.viewOnce || m.key.participant?.includes('status');
    if (!isGroupStatus) return false;

    // Bot MUST be admin - just like antilink
    let botIsAdmin = false;
    try {
      const meta = await sock.groupMetadata(from);
      const bp = meta.participants.find(p => p.id === sock.user.id);
      botIsAdmin = bp?.admin === 'admin' || bp?.admin === 'superadmin';
    } catch {}

    if (!botIsAdmin) {
      await reply('⚠️ Antistatus is ON but I am NOT admin, so I cannot delete status. Make me admin bro 👑');
      return true;
    }

    // Delete status
    await sock.sendMessage(from, { delete: m.key }).catch(() => {});

    const warnKey = `${from}-${sender}-status`;
    const warns = (warnsMap.get(warnKey) || 0) + 1;
    warnsMap.set(warnKey, warns);

    if (settings.antistatusAction === 'kick' || warns >= 2) {
      warnsMap.delete(warnKey);
      await sock.sendMessage(from, { text: `🚨 @${sender.split('@')[0]} posted status ${warns}x - KICKED! 📱\n\nNo status in this group.`, mentions: [sender] }).catch(() => {});
      await sock.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {});
    } else {
      await sock.sendMessage(from, { text: `⚠️ *ANTISTATUS WARNING 1/2* ⚠️\n\n@${sender.split('@')[0]} Don't post status here!\nNext status = KICK 📱\n\n📍 Richards Bay x G4S`, mentions: [sender] }).catch(() => {});
    }
    return true;
  }
};
