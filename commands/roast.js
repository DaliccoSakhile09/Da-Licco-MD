const fs = require('fs');
const path = require('path');

// Store which roasts were used so it doesn't repeat even after restart
const usedFile = path.join(__dirname, '..', 'roast-used.json');
function getUsed() {
  try { return JSON.parse(fs.readFileSync(usedFile)); } catch { return []; }
}
function saveUsed(arr) {
  fs.writeFileSync(usedFile, JSON.stringify(arr));
}

module.exports = {
  name: 'roast',
  alias: ['savage', 'insult'],
  execute: async ({ sock, from, m }) => {
    const roasts = [
      "Your brain is like WiFi in Stanger — always buffering, never connecting 😭",
      "You got the confidence of a lion and the WiFi of a 2G phone",
      "Even your shadow left you because you walk too slow",
      "You talk so much, even your own phone puts you on mute",
      "Your jokes are like Render Free — always down when we need them",
      "You’re the reason the group chat has a mute button",
      "If laziness was a job, you’d be the CEO",
      "Your aura is giving ‘loading...’ since 2020",
      "You’re not dumb, you’re just specially gifted at failing",
      "Your face is like a password — nobody can guess what’s going on",
      "You bring so much drama, even Netflix wants to hire you",
      "Your phone is smarter than you and it’s not even trying",
      "You’re like a traffic light in Durban — nobody listens to you",
      "Your hairline is running away faster than you in a heist",
      "You’re the type to charge your phone to 100% and still ask for a charger",
      "Your ideas are like Eskom — always loadshedding",
      "You’re so slow, Google Maps gives up on you",
      "You’re like a taxi rank — loud, messy and always causing a jam",
      "Your selfies need a filter and a prayer",
      "You’re the only person who can get lost in your own street",
      "Your crush left you on seen and even WhatsApp felt bad",
      "You’re like a Shoprite trolley — always broken and going the wrong way",
      "Your game is so weak, even the bot rejected you",
      "You’re the reason ‘read 18:32’ was invented",
      "Your bank balance is on a diet — it keeps going down",
      "You talk like you pay for data with your life",
      "Your style is giving ‘I got dressed in the dark’",
      "You’re so forgetful, you’d forget your own birthday",
      "You’re like a cracked screen — everyone can see the damage",
      "If common sense was air, you’d be suffocating right now"
    ];

    let used = getUsed();
    // If all 30 done, reset
    if (used.length >= roasts.length) used = [];

    // Pick one NOT used yet
    let available = roasts.map((_, i) => i).filter(i => !used.includes(i));
    let pickIndex = available[Math.floor(Math.random() * available.length)];

    used.push(pickIndex);
    saveUsed(used);

    const target = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
      || m.message.extendedTextMessage?.contextInfo?.participant
      || m.key.participant
      || m.key.remoteJid;

    const left = roasts.length - used.length;

    await sock.sendMessage(from, {
      text: `🔥 *SAVAGE ROAST* [${used.length}/30]\n\n@${target.split('@')[0]} ${roasts[pickIndex]}\n\n> ${left} roasts left before it resets`,
      mentions: [target]
    }, { quoted: m });
  }
};
