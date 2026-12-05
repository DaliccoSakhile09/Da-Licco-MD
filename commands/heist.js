const fs = require('fs');
const path = require('path');
const ecoFile = path.join(__dirname, '../economy.json');
const coolFile = path.join(__dirname, '../heist-cooldown.json');

function load(f, def){ try{ return JSON.parse(fs.readFileSync(f)); }catch{ return def; } }
function save(f, d){ fs.writeFileSync(f, JSON.stringify(d, null, 2)); }

module.exports = {
  name: 'heist',
  alias: ['rob', 'steal'],
  async execute({ from, m, reply }) {
    const sender = m.key.participant || m.key.remoteJid;
    const eco = load(ecoFile, {});
    const cool = load(coolFile, {});

    if (!eco[sender]) eco[sender] = { coins: 1000, bank: 0 };

    // Cooldown 5 mins
    const now = Date.now();
    const last = cool[sender] || 0;
    const wait = 5 * 60 * 1000;
    if (now - last < wait) {
      const left = Math.ceil((wait - (now - last)) / 60000);
      return reply(`⏳ You just did a heist! Wait ${left} min(s) before you rob again. Police are watching 👀`);
    }

    cool[sender] = now;
    save(coolFile, cool);

    const success = Math.random() < 0.45; // 45% chance
    const places = ['KFC Stanger', 'FNB Bank', 'Spar', 'Casino', 'Shoprite', 'Da Licco\'s House'];
    const place = places[Math.floor(Math.random() * places.length)];

    if (success) {
      const won = Math.floor(Math.random() * 4500) + 500;
      eco[sender].coins += won;
      save(ecoFile, eco);
      const msgs = [
        `🎭 *HEIST SUCCESS!* 🎭\n\nYou robbed ${place} and escaped in a taxi! 🚕💨\n\n💰 Stolen: R${won}\n💼 Balance: R${eco[sender].coins}`,
        `💀 *CLEAN JOB!* 💀\n\nYou and the boys hit ${place}, no one saw you!\n\n💰 Stolen: R${won}\n💼 Balance: R${eco[sender].coins}`,
        `🔥 *YOU'RE HIM!* 🔥\n\n${place} didn't stand a chance!\n\n💰 Stolen: R${won}\n💼 Balance: R${eco[sender].coins}`
      ];
      return reply(msgs[Math.floor(Math.random() * msgs.length)]);
    } else {
      const lost = Math.floor(Math.random() * 800) + 200;
      eco[sender].coins = Math.max(0, eco[sender].coins - lost);
      save(ecoFile, eco);
      const fails = [
        `🚨 *CAUGHT!* 🚨\n\nSAPS caught you at ${place}! You paid R${lost} bail.\n\n💼 Balance: R${eco[sender].coins}\n😂 L for you bro`,
        `👮 *BUSTED!* 👮\n\nSecurity guard at ${place} was faster than you! You lost R${lost} running away.\n\n💼 Balance: R${eco[sender].coins}`,
        `💀 *FAILED HEIST* 💀\n\nYou tripped on the way out of ${place} and dropped R${lost}!\n\n💼 Balance: R${eco[sender].coins}`
      ];
      return reply(fails[Math.floor(Math.random() * fails.length)]);
    }
  }
};
