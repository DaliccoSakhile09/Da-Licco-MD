const axios = require('axios');

module.exports = {
  name: 'draw',
  alias: ['imagine'],
  async execute({ sock, from, m, reply, args, body }) {
    const finalPrompt = body.slice(5).trim() || args.slice(1).join(' ');
    if (!finalPrompt) return reply('🎨 Give me something to draw: .draw a lion wearing sunglasses');
    try {
      await reply('🎨 Drawing your image, wait a sec...');
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(finalPrompt)}?width=1024&height=1024&seed=${Math.floor(Math.random() * 1000000)}&nologo=true`;
      const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 60000 });
      const buffer = Buffer.from(res.data);
      await sock.sendMessage(from, {
        image: buffer,
        caption: `🎨 *DA-LICCO AI*\n\nPrompt: ${finalPrompt}\n\n> Powered by Da Licco 👑`
      }, { quoted: m });
    } catch (e) {
      console.log('Draw error:', e.message);
      await reply('❌ Drawing failed, try again: ' + e.message);
    }
  }
};
