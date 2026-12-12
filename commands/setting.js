const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'settings',
  alias: ['setting', 'config'],
  category: 'owner',
  desc: 'Show all bot settings ON/OFF',
  async execute({ reply, settings, isOwner }) {
    if (!isOwner) return reply("❌ Only owner can see settings 👑");

    // Get mode + chatbot from files
    let mode = 'public';
    try { mode = JSON.parse(fs.readFileSync(path.join(__dirname, '../mode.json'))).mode || 'public'; } catch {}

    let chatbotCount = 0;
    try {
      const cb = JSON.parse(fs.readFileSync(path.join(__dirname, '../chatbot.json')));
      chatbotCount = Object.values(cb).filter(v => v === true).length;
    } catch {}

    const onOff = (v) => v ? 'ON ✅' : 'OFF ❌';

    const text = `╭━━━━━━━━━━━━━━━━╮
┃  ⚙️ 𝐃𝐀-𝐋𝐈𝐂𝐂𝐎 𝐌𝐃 𝐒𝐄𝐓𝐓𝐈𝐍𝐆𝐒  ┃
╰━━━━━━━━━━━━━━━━╯

⚙️ *Mode:* ${mode.toUpperCase()}
🤖 *Chatbot chats ON:* ${chatbotCount}

━━━━━━━━━━━━━━━━━━

🛡️ *PROTECTION*
- Antilink: ${onOff(settings.antilink)} (${settings.antilinkAction || 'warn'})
- Antidelete: ${onOff(settings.antidelete)}
- Antistatus: ${onOff(settings.antistatus)} (${settings.antistatusAction || 'warn'})
- Anticrash: ${onOff(settings.anticrash)}
- AntiGcban: ${onOff(settings.antigcban)}

👀 *VIEWONCE*
- AntiVV: ${onOff(settings.antivv)}
- VV: Always ON ✅ (use .vv)

👀 *STATUS*
- AutoViewStatus: ${onOff(settings.autoviewstatus)}
- AutoReact: ${onOff(settings.autoreact)}

📖 *AUTO*
- AutoRead: ${onOff(settings.autoread)}
- AlwaysOnline: ${onOff(settings.alwaysonline)}

━━━━━━━━━━━━━━━━━━

*How to change:*
.antivv on / off
.antilink on / off / kick
.antidelete on / off
.antistatus on / off
.autoviewstatus on / off
.autoreact on / off
.autoread on / off
.alwaysonline on / off
.anticrash on / off
.antigcban on / off
.mode public / private
.chatbot on / off

Try .help for more info.

> _Powered by Da Licco x G4S_`;

    return reply(text);
  }
};
