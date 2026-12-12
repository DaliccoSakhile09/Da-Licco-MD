const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'info',
  alias: ['botinfo', 'about', 'bot'],
  category: 'tools',
  desc: 'Bot Info - Owner, Version, Price, Code',
  async execute({ sock, from, m, reply }) {
    const infoText = `╭━━━━━━━━━━━━━━━━╮
┃  🤖 𝐆𝟒𝐒 | 𝐃𝐀-𝐋𝐈𝐂𝐂𝐎 𝐌𝐃  ┃
╰━━━━━━━━━━━━━━━━╯

┌─ 𝐁𝐨𝐭 𝐈𝐧𝐟𝐨 ─┐
│ 👤 𝐎𝐰𝐧𝐞𝐫 : Minenhle 'Da Licco' Nkosi
│ 🆔 𝐓𝐚𝐠 : 𝐝𝐚𝐥𝐢𝐜𝐜𝐨_𝐬𝐚𝐤𝐡𝐢𝐥𝐞𝟏
│ 📱 𝐎𝐰𝐧𝐞𝐫 𝐍𝐮𝐦𝐛𝐞𝐫 : +27786436908
│ 🛡️ 𝐒𝐪𝐮𝐚𝐝 : 𝐆𝟒𝐒
│ 💻 𝐏𝐥𝐚𝐭𝐟𝐨𝐫𝐦 : 𝐋𝐢𝐧𝐮𝐱
│ ⚙️ 𝐌𝐨𝐝𝐞 : 𝐏𝐮𝐛𝐥𝐢𝐜
│ 📦 𝐕𝐞𝐫𝐬𝐢𝐨𝐧 : v2.0.0
│ 📜 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬 : 110+
│ 💰 𝐏𝐫𝐢𝐜𝐞 : FREE
│ 💻 𝐂𝐨𝐝𝐞 𝐓𝐲𝐩𝐞 : JavaScript (Node.js)
│ 📚 𝐋𝐢𝐛𝐫𝐚𝐫𝐲 : Baileys MD
│ 🔗 𝐑𝐞𝐩𝐨 : github.com/DaliccoSakhile09/Da-Licco-MD
└────────────┘

👑 *Built from scratch by Minenhle 'Da Licco' Nkosi*
📍 *Richards Bay, KZN, South Africa*

Type .menu to see all commands.
Type .owner to contact owner.

> _Powered by Da Licco x G4S — Built from scratch. Reliable by design.👑 | v2.0.0_`;

    try {
      const imgPath = path.join(__dirname, '../IMG-20261116-WA0069.jpg');
      const imgBuffer = fs.readFileSync(imgPath);
      await sock.sendMessage(from, { image: imgBuffer, caption: infoText }, { quoted: m });
    } catch {
      await reply(infoText);
    }
  }
}; 
