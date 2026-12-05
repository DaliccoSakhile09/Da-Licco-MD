const fs = require('fs');
const path = require('path');
const ecoFile = path.join(__dirname, '../economy.json');
module.exports = {
  name: 'balance',
  alias: ['bal', 'coins', 'money'],
  async execute({ m, reply }) {
    const sender = m.key.participant || m.key.remoteJid;
    let eco = {};
    try { eco = JSON.parse(fs.readFileSync(ecoFile)); } catch {}
    const user = eco[sender] || { coins: 1000 };
    return reply(`💰 *YOUR BALANCE*\n\n💵 Coins: R${user.coins}\n👤 @${sender.split('@')[0]}\n\nUse .heist to rob, .daily for free coins`);
  }
};
