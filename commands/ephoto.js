const axios = require('axios');
const { ephoto } = require('./ephoto-scraper'); // or your lib

// 1. LIST OF EFFECTS - this is what shows in menu
const effects = {
  neon: 'https://en.ephoto360.com/create-neon-glow-text-effects-online-706.html',
  comic: 'https://en.ephoto360.com/comic-text-effect-...',
  dragon: 'https://en.ephoto360.com/dragon-...',
  glitch: 'https://en.ephoto360.com/create-glitch-text-effect-...',
  glass: 'https://en.ephoto360.com/glass-text-effect-...',
  naruto: 'https://en.ephoto360.com/naruto-text-effect-...',
  love: 'https://en.ephoto360.com/love-text-effect-...',
  rose: 'https://en.ephoto360.com/rose-text-effect-...',
  queen: 'https://en.ephoto360.com/queen-text-effect-...',
  gold: 'https://en.ephoto360.com/gold-text-effect-...',
  galaxy: 'https://en.ephoto360.com/galaxy-text-effect-...',
  fire: 'https://en.ephoto360.com/fire-text-effect-...',
  ice: 'https://en.ephoto360.com/ice-text-effect-...',
  water: 'https://en.ephoto360.com/water-text-effect-...',
  hacker: 'https://en.ephoto360.com/hacker-text-effect-...',
  angel: 'https://en.ephoto360.com/angel-text-effect-...',
  birthday: 'https://en.ephoto360.com/birthday-text-effect-...',
  butterfly: 'https://en.ephoto360.com/butterfly-text-effect-...',
  luxury: 'https://en.ephoto360.com/luxury-text-effect-...',
  king: 'https://en.ephoto360.com/king-text-effect-...',
  matrix: 'https://en.ephoto360.com/matrix-text-effect-...'
};

module.exports = {
  name: 'ephoto',
  // This makes .neon .love .gold etc all work from ONE file
  async execute(sock, m, args, command) {
    // command = what user typed, e.g. "love"
    // args = text after command, e.g. "Sakhile"

    if (!effects[command]) return;

    const text = args.join(' ');
    if (!text) {
      return sock.sendMessage(m.chat, { 
        text: `❌ Usage: *.${command} Your Name*\nExample: *.${command} Da Licco*` 
      }, { quoted: m });
    }

    try {
      await sock.sendMessage(m.chat, { text: '⏳ *Creating your Ephoto...*' }, { quoted: m });

      // 2. CALL EPHOTO360
      const imageUrl = await ephoto(effects[command], text);

      // 3. SEND RESULT
      await sock.sendMessage(m.chat, {
        image: { url: imageUrl },
        caption: `> 𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐛𝐲 𝐃𝐚 𝐋𝐢𝐜𝐜𝐨 👑`
      }, { quoted: m });

    } catch (e) {
      console.log(e);
      await sock.sendMessage(m.chat, { text: '❌ Failed, try again. Ephoto site is slow.' }, { quoted: m });
    }
  }
}
