const axios = require('axios');

module.exports = {
  name: 'imagine',
  alias: ['draw'],
  async execute({ sock, from, m, reply, args }) {
    const prompt = args.slice(1).join(' ');
    if (!prompt) return reply('Give me something to draw: .imagine a lion wearing sunglasses');

    try {
      await reply('🎨 Drawing... please wait...');

      const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) + '?width=1024&height=1024&seed=' + Math.floor(Math.random() * 999999) + '&model=flux&nologo=true';

      const res = await axios.get(url, { responseType: 'arraybuffer' });
      const buffer = Buffer.from(res.data);

      await sock.sendMessage(from, {
        image: buffer,
        caption: `🎨 *DA-LICCO MD*\nPrompt: ${prompt}\nBy: Da licco Sakhile`
      }, { quoted: m });

    } catch (e) {
      await reply('Image failed, try again ❌\n' + e.message);
    }
  }
};
