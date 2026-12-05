const axios = require('axios');

module.exports = {
  name: 'ephoto',
  alias: ['king', 'neon', 'glow', 'fire', 'gold', 'matrix', 'devil', 'angel', 'blood', 'ice', 'galaxy', 'space', 'joker'],
  async execute({ sock, from, m, reply, body }) {

    // .king Da licco -> style = king, text = Da licco
    const parts = body.trim().split(' ');
    const cmd = parts[0].replace('.', '').toLowerCase();
    const text = parts.slice(1).join(' ').trim();

    if (!text) return reply(`✨ Usage: .${cmd} Your Name\nExample: .${cmd} Da licco`);

    await reply('⏳ Creating your Ephoto...');

    // Map each command to a style prompt
    const styles = {
      king: `luxury royal golden king crown text logo, text "${text}", gold and black, shiny metallic, 3D, majestic, high quality`,
      neon: `glowing neon sign text "${text}", bright pink and blue neon light on dark brick wall, glowing, cyberpunk`,
      glow: `glowing colorful light text "${text}", neon glow effect, dark background, vibrant, 3D`,
      fire: `burning fire flame text "${text}", flames, lava, hot, dramatic, dark background, 3D`,
      gold: `shiny golden metallic text "${text}", luxury gold letters, sparkling, black background, 3D`,
      matrix: `green matrix code style text "${text}", digital rain, hacker style, black background`,
      devil: `dark devil demon text "${text}", red and black, horns, fire, scary, dark fantasy`,
      angel: `heavenly angel text "${text}", white and gold, wings, soft light, clouds, glowing`,
      blood: `dripping blood horror text "${text}", red blood drips, dark scary background`,
      ice: `frozen ice crystal text "${text}", blue ice, snow, frozen, winter, shiny`,
      galaxy: `galaxy space text "${text}", stars, purple blue nebula, cosmic, glowing`,
      space: `outer space text "${text}", planets, stars, astronaut style, cosmic`,
      joker: `joker style text "${text}", green and purple, clown, chaotic, comic style`,
      ephoto: `stylish 3D text logo "${text}", colorful, modern, high quality`
    };

    const stylePrompt = styles[cmd] || styles['ephoto'];

    try {
      // Use Pollinations - no key, no Cloudflare block, always works
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(stylePrompt)}?width=1024&height=512&seed=${Math.floor(Math.random() * 1000000)}&nologo=true`;

      const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 60000 });
      const buffer = Buffer.from(res.data);

      await sock.sendMessage(from, {
        image: buffer,
        caption: `✨ *EPHOTO - ${cmd.toUpperCase()}*\n\nText: ${text}\n\n> Powered by Da Licco 👑`
      }, { quoted: m });

    } catch (e) {
      console.log('Ephoto error:', e.message);
      await reply('❌ Failed, try again: ' + e.message);
    }
  }
};
