const axios = require('axios');

const URLS = {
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

// bg, main, second, glow, symbol
const STYLES = {
  king:['#120a00','#ffd700','#ff8c00','#ffcc00','👑'],
  queen:['#1a001a','#ff9ff3','#c56cf0','#ff9ff3','👑'],
  neon:['#02020a','#00ffff','#ff00ff','#00ffff','✨'],
  glow:['#050505','#ffffff','#00e5ff','#00e5ff','💡'],
  fire:['#160300','#ffcc00','#ff3300','#ff6600','🔥'],
  gold:['#140e00','#fff2a8','#d4af37','#ffcc00','✨'],
  luxury:['#0d0d0d','#f5d76e','#aa771c','#f5d76e','💎'],
  matrix:['#000a00','#00ff41','#008f11','#00ff41','💻'],
  hacker:['#000a0a','#00ffff','#00ff88','#00ffff','💻'],
  devil:['#120000','#ff2222','#660000','#ff0000','😈'],
  blood:['#0d0000','#ff0000','#550000','#ff2222','🩸'],
  angel:['#0a1020','#ffffff','#a8d8ff','#cfe8ff','😇'],
  ice:['#00141f','#c8f4ff','#00b4ff','#7ee7ff','❄️'],
  water:['#001a2b','#7ee7ff','#0077ff','#00c8ff','💧'],
  glass:['#101820','#ffffff','#9fd8ff','#cfe8ff','✨'],
  galaxy:['#07001f','#e0aaff','#7b2fff','#c77dff','🌌'],
  space:['#000010','#a8d8ff','#5e60ce','#8ecbff','🚀'],
  joker:['#0d001a','#9dff00','#7b2fff','#9dff00','🃏'],
  comic:['#101010','#ffe600','#ff2975','#ffe600','💥'],
  dragon:['#160800','#ffb300','#ff5722','#ff9800','🐉'],
  naruto:['#160a00','#ffb74d','#ff6d00','#ff9800','🍥'],
  glitch:['#000000','#ffffff','#00ffff','#ff004c','⚡'],
  love:['#1f0011','#ff8fb8','#ff0055','#ff4d8d','❤️'],
  rose:['#16000d','#ffb3c8','#e91e63','#ff6b9d','🌹'],
  birthday:['#120024','#ffe600','#ff2975','#ffea00','🎂'],
  butterfly:['#0d0021','#f8bbff','#7c4dff','#e1aaff','🦋'],
  ephoto:['#050510','#00ffff','#ff00ff','#00ffff','✨']
};

function escapeXml(text) {
  return text.replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function localGlow(text, style) {
  const sharp = require('sharp');
  const [bg, main, second, glow, symbol] = STYLES[style] || STYLES.ephoto;
  const safe = escapeXml(text);
  const size = safe.length > 18 ? 58 : safe.length > 13 ? 72 :
               safe.length > 9 ? 92 : safe.length > 6 ? 112 : 132;

  let particles = '';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % 1024, y = (i * 97) % 512, r = 1 + (i % 4);
    particles += `<circle cx="${x}" cy="${y}" r="${r}" fill="${glow}" opacity="${0.25 + (i % 5) * 0.14}" filter="url(#soft)"/>`;
  }

  const svg = `<svg width="1024" height="512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="bgGrad" cx="50%" cy="45%" r="75%">
      <stop offset="0%" stop-color="${second}" stop-opacity="0.38"/>
      <stop offset="55%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="#000000"/>
    </radialGradient>
    <linearGradient id="textGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="38%" stop-color="${main}"/>
      <stop offset="72%" stop-color="${second}"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
    <filter id="soft" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="5"/>
    </filter>
    <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="18" result="b1"/>
      <feGaussianBlur stdDeviation="8" result="b2"/>
      <feMerge>
        <feMergeNode in="b1"/><feMergeNode in="b1"/>
        <feMergeNode in="b2"/><feMergeNode in="b2"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <rect width="1024" height="512" fill="url(#bgGrad)"/>
  ${particles}
  <rect x="28" y="28" width="968" height="456" rx="36" fill="none"
        stroke="${glow}" stroke-width="5" filter="url(#glow)"/>
  <rect x="44" y="44" width="936" height="424" rx="28" fill="none"
        stroke="${main}" stroke-width="2" opacity="0.85"/>
  <text x="512" y="150" text-anchor="middle" font-size="72"
        filter="url(#glow)">${symbol}</text>
  <text x="512" y="315" text-anchor="middle"
        font-family="DejaVu Sans, Arial, sans-serif" font-size="${size}"
        font-weight="900" letter-spacing="2" fill="none"
        stroke="${glow}" stroke-width="10" opacity="0.75"
        filter="url(#glow)">${safe}</text>
  <text x="512" y="315" text-anchor="middle"
        font-family="DejaVu Sans, Arial, sans-serif" font-size="${size}"
        font-weight="900" letter-spacing="2" fill="url(#textGrad)"
        stroke="#ffffff" stroke-width="1.6" filter="url(#glow)">${safe}</text>
  <line x1="302" y1="365" x2="722" y2="365" stroke="${glow}"
        stroke-width="4" stroke-linecap="round" filter="url(#glow)"/>
  <text x="512" y="425" text-anchor="middle"
        font-family="Arial, sans-serif" font-size="30" font-weight="700"
        letter-spacing="8" fill="${main}" filter="url(#glow)">DA-LICCO MD</text>
</svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}

function isImage(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 1000) return false;
  const head = buffer.subarray(0, 12).toString('hex');
  return head.startsWith('89504e47') ||       // PNG
         head.startsWith('ffd8ff') ||         // JPG
         head.startsWith('47494638') ||       // GIF
         head.includes('57454250');           // WEBP
}

async function apiEphoto(cmd, text) {
  const mumaker = require('mumaker');
  const result = await Promise.race([
    mumaker.ephoto(URLS[cmd] || URLS.ephoto, text),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Ephoto API timeout')), 25000))
  ]);

  let image = result?.image || result?.url || result;
  if (typeof image === 'string' && image.startsWith('http')) {
    const { data } = await axios.get(image, {
      responseType: 'arraybuffer', timeout: 20000
    });
    image = Buffer.from(data);
  }
  if (!isImage(image)) throw new Error('Ephoto API returned invalid image');
  return image;
}

module.exports = {
  name: 'ephoto',
  alias: Object.keys(URLS).filter((name) => name !== 'ephoto'),
  description: 'Create glowing text designs',
  category: 'ephoto',

  async execute({ sock, from, m, reply, body }) {
    const parts = String(body || '').trim().split(/\s+/);
    const cmd = (parts[0] || '').replace(/^\./, '').toLowerCase();
    const text = parts.slice(1).join(' ').trim().slice(0, 25);
    if (!text) return;

    let image;
    try {
      image = await apiEphoto(cmd, text);
    } catch (error) {
      console.log('Ephoto API failed, using local glow:', error.message);
      try {
        image = await localGlow(text, cmd);
      } catch (localError) {
        console.log('Local ephoto failed:', localError.message);
        return reply('Weak connection, try again later');
      }
    }

    await sock.sendMessage(from, {
      image,
      caption: `✨ *EPHOTO - ${cmd.toUpperCase()} | G4S*\n\nText: ${text}\n\n> Powered by Da Licco x G4S 👑`
    }, { quoted: m });
  }
};
