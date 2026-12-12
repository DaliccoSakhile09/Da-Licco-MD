const fs = require('fs');
const path = require('path');

const OWNER = "27786436908"; // Your owner number - ALWAYS sudo
const MAX_SUDO = 5; // Owner + 4 = 5 total

function loadSudo() {
  let list = [];
  try { list = JSON.parse(fs.readFileSync(path.join(__dirname, '../sudo.json'), 'utf8')); } catch { list = []; }
  if (!Array.isArray(list)) list = [];
  // KING RULE: Owner ALWAYS on sudo, always first
  if (!list.includes(OWNER)) list.unshift(OWNER);
  else {
    // Move owner to front
    list = [OWNER, ...list.filter(n => n !== OWNER)];
  }
  // Enforce max
  list = list.slice(0, MAX_SUDO);
  return list;
}

function saveSudo(list) {
  try { fs.writeFileSync(path.join(__dirname, '../sudo.json'), JSON.stringify(list, null, 2)); } catch {}
}

module.exports = {
  name: 'sudo',
  alias: ['listsudo', 'delsudo', 'addsudo'],
  category: 'owner',
  desc: 'Sudo - use bot even in private mode. Max 5, owner always sudo',
  async execute({ reply, args, command, isOwner, m }) {
    let list = loadSudo();
    saveSudo(list); // Always ensure owner is saved

    const getNum = () => {
      const target = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      if (target) return target.split('@')[0].replace(/[^0-9]/g, '');
      const raw = args[1] === 'add' || args[1] === 'del' || args[1] === 'delete' || args[1] === 'remove' ? args[2] : args[1];
      if (raw) return String(raw).replace(/[^0-9]/g, '');
      return null;
    };

    // ===== LISTSUDO - anyone can see list, but only owner manages =====
    if (command === 'listsudo' || args[0]?.toLowerCase() === 'listsudo') {
      const txt = list.map((n, i) => `${i+1}. +${n}${n === OWNER ? ' 👑 OWNER - ALWAYS SUDO' : ''}`).join('\n');
      return reply(`👑 *SUDO LIST | G4S*\n\n${txt}\n\nTotal: ${list.length}/${MAX_SUDO}\nSudo users can use bot even in PRIVATE mode.\nOwner can never be removed.\n\nTry .help for more info.`);
    }

    // ===== DELSUDO - .delsudo @user =====
    if (command === 'delsudo') {
      if (!isOwner) return reply('❌ Only owner can manage sudo 👑');
      const num = getNum();
      if (!num) return reply('👑 Usage: `.delsudo @user`\n\nTry .help for more info.');
      // KING RULE: Owner can NEVER be deleted
      if (num === OWNER || num.endsWith(OWNER.slice(-9))) {
        return reply(`❌ Cannot delete Owner number! 👑\n\nOwner +${OWNER} is ALWAYS sudo. Attempt blocked.\n\nTry .help for more info.`);
      }
      if (!list.includes(num)) return reply(`❌ +${num} is not sudo.`);
      list = list.filter(n => n !== num);
      // Re-ensure owner
      if (!list.includes(OWNER)) list.unshift(OWNER);
      saveSudo(list);
      return reply(`✅ Removed sudo: +${num}\n\nTotal: ${list.length}/${MAX_SUDO}\n\nTry .help for more info.`);
    }

    // ===== SUDO MAIN - .sudo add / del / list =====
    const sub = args[1]?.toLowerCase();

    if (!sub || sub === 'list') {
      const txt = list.map((n, i) => `${i+1}. +${n}${n === OWNER ? ' 👑 OWNER - ALWAYS SUDO' : ''}`).join('\n');
      return reply(`👑 *SUDO LIST | G4S*\n\n${txt}\n\nTotal: ${list.length}/${MAX_SUDO}\n\nUsage:\n.sudo add @user - Add sudo\n.sudo del @user - Remove sudo\n.listsudo - List sudo\n.delsudo @user - Remove sudo\n\nSudo users can use bot even in PRIVATE mode.\n\nTry .help for more info.`);
    }

    if (!isOwner) return reply('❌ Only owner can manage sudo 👑');

    if (sub === 'add' || command === 'addsudo') {
      const num = getNum();
      if (!num) return reply('👑 Usage: `.sudo add @user`\n\nTry .help for more info.');
      if (list.includes(num)) return reply(`✅ +${num} already sudo.\n\nTotal: ${list.length}/${MAX_SUDO}`);
      // KING RULE: Max 5
      if (list.length >= MAX_SUDO) {
        return reply(`❌ Sudo FULL! Max ${MAX_SUDO} only.\n\nCurrent list:\n${list.map((n, i) => `${i+1}. +${n}`).join('\n')}\n\nRemove one first: \`.delsudo @user\`\n\nTry .help for more info.`);
      }
      list.push(num);
      saveSudo(list);
      return reply(`✅ Added sudo: +${num}\n\nThey can now use bot even in PRIVATE mode.\n\nTotal: ${list.length}/${MAX_SUDO}\n\nTry .help for more info.`);
    }

    if (sub === 'del' || sub === 'delete' || sub === 'remove') {
      const num = getNum();
      if (!num) return reply('👑 Usage: `.sudo del @user`\n\nTry .help for more info.');
      // KING RULE: Owner can NEVER be deleted - even if you try
      if (num === OWNER || num.endsWith(OWNER.slice(-9))) {
        return reply(`❌ Cannot delete Owner number! 👑\n\nOwner +${OWNER} is ALWAYS sudo. Attempt blocked.\n\nTry .help for more info.`);
      }
      if (!list.includes(num)) return reply(`❌ +${num} is not sudo.`);
      list = list.filter(n => n !== num);
      if (!list.includes(OWNER)) list.unshift(OWNER);
      saveSudo(list);
      return reply(`✅ Removed sudo: +${num}\n\nTotal: ${list.length}/${MAX_SUDO}\n\nTry .help for more info.`);
    }

    return reply('👑 Usage: `.sudo add @user` / `.sudo del @user` / `.sudo list` / `.listsudo` / `.delsudo @user`\n\nTry .help for more info.');
  }
};
