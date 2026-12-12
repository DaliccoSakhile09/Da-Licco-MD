const axios = require('axios');

module.exports = {
  name: 'draw',
  alias: ['imagine', 'img', 'generate'],
  async execute({ sock, from, m, reply, body }) {
    // ✅ FIX: Don't use slice(5) - split by space works for BOTH .draw and .imagine
    const finalPrompt = body.trim().split(' ').slice(1).join(' ').trim();
    if (!finalPrompt) return reply('🎨 Give me something to draw bro\nExample: `.draw a lion in Richards Bay` or `.imagine a G4S car`');

    // ✅ NO "Drawing..." message - jumps straight to image

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const seed = Math.floor(Math.random() * 9999999);
        const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(finalPrompt + ', high quality, detailed, vibrant, sharp, 4k')}?width=1024&height=1024&seed=${seed}&model=flux&nologo=true&referrer=DaLicco-${Date.now()}`;
        const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 90000, headers: { 'Cache-Control': 'no-cache' } });
        const buffer = Buffer.from(res.data);
        if (buffer.length < 5000) throw new Error('Image too small');

        await sock.sendMessage(from, {
          image: buffer,
          caption: `🎨 *DA-LICCO AI*\n\nPrompt: ${finalPrompt}\n📍 Richards Bay style\n\n> Powered by Da Licco 👑`
        }, { quoted: m });
        return; // Success - stop

      } catch (e) {
        console.log(`Draw attempt ${attempt} failed:`, e.message);
        if (attempt === 1) await new Promise(r => setTimeout(r, 2000));
        if (attempt === 2) await reply('❌ Drawing failed bro, Pollinations busy. Try again in 10 sec.');
      }
    }
  }
};
