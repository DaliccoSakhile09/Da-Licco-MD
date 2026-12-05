const { ephoto } = require('./ephoto-scraper');

const effects = {
  neon: 'https://en.ephoto360.com/create-neon-glow-text-effects-online-706.html',
  comic: 'https://en.ephoto360.com/write-text-on-comic-book-online-1052.html',
  dragon: 'https://en.ephoto360.com/dragon-text-effect-1030.html',
  glitch: 'https://en.ephoto360.com/create-glitch-text-effect-style-tik-tok-667.html',
  glass: 'https://en.ephoto360.com/glass-text-effect-1038.html',
  naruto: 'https://en.ephoto360.com/naruto-shippuden-logo-style-text-effect-online-808.html',
  love: 'https://en.ephoto360.com/love-text-effect-1005.html',
  rose: 'https://en.ephoto360.com/rose-text-effect-1028.html',
  queen: 'https://en.ephoto360.com/queen-text-effect-1036.html',
  gold: 'https://en.ephoto360.com/gold-text-effect-1024.html',
  galaxy: 'https://en.ephoto360.com/galaxy-text-effect-1007.html',
  fire: 'https://en.ephoto360.com/fire-text-effect-1039.html',
  ice: 'https://en.ephoto360.com/ice-text-effect-1040.html',
  water: 'https://en.ephoto360.com/water-text-effect-1041.html',
  hacker: 'https://en.ephoto360.com/hacker-text-effect-1042.html',
  angel: 'https://en.ephoto360.com/angel-text-effect-1043.html',
  birthday: 'https://en.ephoto360.com/birthday-text-effect-1044.html',
  butterfly: 'https://en.ephoto360.com/butterfly-text-effect-1045.html',
  luxury: 'https://en.ephoto360.com/luxury-text-effect-1046.html',
  king: 'https://en.ephoto360.com/king-text-effect-1047.html',
  matrix: 'https://en.ephoto360.com/matrix-text-effect-1048.html',
};

module.exports = {
  name: 'ephoto',
  alias: Object.keys(effects), // THIS makes .neon .love .gold etc all work from 1 file
  execute: async ({ sock, from, m, reply, args, command }) => {
    const effectName = command; // e.g. user typed .love -> command = "love"
    const url = effects[effectName];
    if (!url) return;

    const text = args.slice(1).join(' ');
    if (!text) return reply(`❌ Usage: *.${effectName} Your Name*\nExample: *.${effectName} Da Licco*`);

    try {
      await reply('⏳ *Creating your Ephoto...*');
      const imageUrl = await ephoto(url, text);
      if (!imageUrl) return reply('❌ Failed, Ephoto site is slow. Try again.');
      await sock.sendMessage(from, {
        image: { url: imageUrl },
        caption: `> 𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐛𝐲 𝐃𝐚 𝐋𝐢𝐜𝐜𝐨 👑`
      }, { quoted: m });
    } catch (e) {
      console.log(e);
      await reply('❌ Failed, try again. Ephoto site is slow.');
    }
  }
};
