const fs = require('fs');
const path = require('path');
const ecoFile = path.join(__dirname, '../economy.json');
const dailyFile = path.join(__dirname, '../daily.json');
function load(f, d){ try{ return JSON.parse(fs.readFileSync(f)); }catch{ return d; } }
function save(f, d){ fs.writeFileSync(f, JSON.stringify(d, null, 2)); }
module.exports = {
  name: 'daily',
  async execute({ m, reply }) {
    const sender = m.key.participant || m.key.remoteJid;
    const eco = load(ecoFile, {});
    const daily = load(dailyFile, {});
    const now = Date.now();
    const last = daily[sender] || 0;
    if (now - last < 24*60*60*1000) return reply("❌ You already claimed today! Come back tomorrow.");
    if (!eco[sender]) eco[sender] = { coins: 1000 };
    const amount = 1000;
    eco[sender].coins += amount;
    daily[sender] = now;
    save(ecoFile, eco); save(dailyFile, daily);
    return reply(`🎁 *DAILY REWARD!*\n\n+ R${amount} coins!\n💼 Balance: R${eco[sender].coins}`);
  }
};
