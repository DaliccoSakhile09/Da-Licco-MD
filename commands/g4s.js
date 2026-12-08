const fs = require('fs');
const path = require('path');

function loadJson(file, def){ try{ return JSON.parse(fs.readFileSync(path.join(__dirname, '..', file))); }catch{ return def; } }
function saveJson(file, data){ fs.writeFileSync(path.join(__dirname, '..', file), JSON.stringify(data, null, 2)); }

module.exports = {
  name: 'g4s',
  description: 'Rob a G4S cash van - BIG MONEY',
  alias: ['g4s'],
  execute: async ({ sock, from, m, reply }) => {
    const senderId = m.key.participant || m.key.remoteJid;
    let eco = loadJson('economy.json', {});
    if (!eco[senderId]) eco[senderId] = { coins: 1000 };
    let user = eco[senderId];
    if (user.lastG4S === undefined) user.lastG4S = 0;

    // Cooldown - 15 minutes
    let cooldown = 15 * 60 * 1000;
    let now = Date.now();
    if (now - user.lastG4S < cooldown) {
      let left = Math.ceil((cooldown - (now - user.lastG4S)) / 60000);
      return reply(`⏳ Chill! You just hit a G4S van.\nWait ${left} minutes before you try again.\n\nSAPS is still looking for you 👀`);
    }

    user.lastG4S = now;

    let vans = ['Pretoria CBD', 'Centurion Mall', 'Menlyn', 'Hatfield', 'Sunnyside'];
    let place = vans[Math.floor(Math.random() * vans.length)];

    // Only 25% chance to win because it's 25K
    let success = Math.random() < 0.25;

    if (success) {
      let win = 25000;
      user.coins += win;
      saveJson('economy.json', eco);
      await reply(`🚚💰 *G4S HEIST SUCCESS!* 💰🚚\n\nYou and the boys blocked the G4S van in ${place}!\n\nGuards ran away, you took the cash boxes!\n\n💰 Stolen: R${win}\n💼 Balance: R${user.coins}\n\nYou rich now 😈🔥`);
    } else {
      let failType = Math.floor(Math.random() * 2);
      let lost = Math.floor(Math.random() * 1500) + 500;
      if (user.coins < lost) lost = user.coins;
      user.coins -= lost;
      saveJson('economy.json', eco);
      if (failType === 0) {
        await reply(`🚨 *G4S HEIST FAILED!* 🚨\n\nSAPS pulled up in ${place} before you could open the van!\nYou ran but they took R${lost} from you.\n\n💼 Balance: R${user.coins}\n\nTry again in 15 minutes.`);
      } else {
        await reply(`🚚💨 *G4S HEIST FAILED!* 💨\n\nThe G4S driver drove off in ${place}! Van escaped!\nYou wasted R${lost} on petrol and masks 😭\n\n💼 Balance: R${user.coins}\n\nTry again in 15 minutes.`);
      }
    }
  }
};
