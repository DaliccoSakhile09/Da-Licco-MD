const mumaker = require('mumaker');

module.exports = {
  name: 'ephoto',
  alias: ['king', 'neon', 'glow', 'fire', 'gold', 'matrix', 'devil', 'angel', 'blood', 'ice', 'galaxy', 'space', 'joker', 'comic', 'dragon', 'glitch', 'glass', 'naruto', 'love', 'rose', 'queen', 'water', 'hacker', 'birthday', 'butterfly', 'luxury'],
  async execute({ sock, from, m, reply, body }) {

    const parts = body.trim().split(' ');
    const cmd = parts[0].replace('.', '').toLowerCase();
    const text = parts.slice(1).join(' ').trim();

    if (!text) return reply(`✨ Usage: .${cmd} Your Name\nExample: .${cmd} Da Licco`);
    if (text.length > 25) return reply('❌ Too long bro, keep it under 25 letters.');

    await reply('⏳ Creating your Ephoto... G4S style...');

    // REAL ephoto360.com links - NOT AI. Site renders your exact text.
    const urls = {
      king: 'https://en.ephoto360.com/create-a-3d-royal-crown-text-effect-683.html',
      neon: 'https://en.ephoto360.com/create-neon-text-effects-online-777.html',
      glow: 'https://en.ephoto360.com/create-glowing-text-effects-online-706.html',
      fire: 'https://en.ephoto360.com/create-fire-text-effects-online-707.html',
      gold: 'https://en.ephoto360.com/modern-gold-4-213.html',
      matrix: 'https://en.ephoto360.com/matrix-text-effect-154.html',
      devil: 'https://en.ephoto360.com/create-devil-text-effect-online-720.html',
      angel: 'https://en.ephoto360.com/create-angel-text-effect-online-719.html',
      blood: 'https://en.ephoto360.com/blood-text-effect-71.html',
      ice: 'https://en.ephoto360.com/ice-text-effect-187.html',
      galaxy: 'https://en.ephoto360.com/create-galaxy-text-effects-online-709.html',
      space: 'https://en.ephoto360.com/create-space-text-effects-online-708.html',
      joker: 'https://en.ephoto360.com/create-joker-text-effect-online-722.html',
      comic: 'https://en.ephoto360.com/create-a-cartoon-style-graffiti-text-effect-online-668.html',
      dragon: 'https://en.ephoto360.com/create-dragon-ball-style-text-effects-online-809.html',
      glitch: 'https://en.ephoto360.com/create-digital-glitch-text-effects-online-767.html',
      glass: 'https://en.ephoto360.com/write-text-on-wet-glass-online-589.html',
      naruto: 'https://en.ephoto360.com/naruto-shippuden-logo-style-text-effect-online-808.html',
      love: 'https://en.ephoto360.com/create-love-text-effects-online-710.html',
      rose: 'https://en.ephoto360.com/create-rose-text-effects-online-711.html',
      queen: 'https://en.ephoto360.com/create-queen-text-effects-online-712.html',
      water: 'https://en.ephoto360.com/create-water-effect-text-online-295.html',
      hacker: 'https://en.ephoto360.com/create-anonymous-hacker-avatars-cyan-neon-677.html',
      birthday: 'https://en.ephoto360.com/create-birthday-text-effects-online-713.html',
      butterfly: 'https://en.ephoto360.com/create-butterfly-text-effects-online-714.html',
      luxury: 'https://en.ephoto360.com/create-luxury-text-effects-online-715.html',
      ephoto: 'https://en.ephoto360.com/create-3d-text-effects-online-705.html'
    };

    const url = urls[cmd] || urls['ephoto'];

    try {
      // mumaker handles token + cookies fresh every time - no more "works once then dies"
      const result = await mumaker.ephoto(url, text);

      // mumaker returns { image: buffer/url } - handle both
      let buffer = result.image || result;
      if (typeof buffer === 'string' && buffer.startsWith('http')) {
        const axios = require('axios');
        const res = await axios.get(buffer, { responseType: 'arraybuffer', timeout: 60000 });
        buffer = Buffer.from(res.data);
      }

      await sock.sendMessage(from, {
        image: buffer,
        caption: `✨ *EPHOTO - ${cmd.toUpperCase()} | G4S*\n\nText: ${text}\n\n> Powered by Da Licco x G4S 👑`
      }, { quoted: m });

    } catch (e) {
      console.log('Ephoto mumaker error:', e.message);
      await reply('❌ Ephoto is lagging, try again in 10 sec bro. If it keeps failing, the site is down.');
    }
  }
};
