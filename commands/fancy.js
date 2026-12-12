const { style } = require('./menufont');

module.exports = {
  name: 'fancy',
  alias: ['font', 'bold', 'style'],
  category: 'tools',
  desc: 'Make text fancy - Da Licco style',
  async execute({ sock, from, m, reply, args }) {
    const text = args.slice(1).join(' ');
    if (!text) {
      await reply(`✨ *FANCY | G4S*\n\nType text to make fancy\nExample: *.fancy Da Licco*\nExample: *.fancy G4S Forever*`);
      return;
    }

    const fancyText = style(text);

    await reply(`✨ *FANCY | G4S*\n\n*Normal:* ${text}\n*Fancy:* ${fancyText}\n\nCopy the fancy one bro 👑\n\n> _Powered by Da Licco x G4S_`);
  }
}; 
