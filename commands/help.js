// commands/help.js - Help = Contact Owner, with delay warning + repair
module.exports = {
  name: 'help',
  alias: ['helps', 'support', 'contact'],
  category: 'tools',
  desc: 'Get help from owner',
  async execute({ reply }) {
    await reply(
`🆘 *NEED HELP? | DA-LICCO MD*

👑 *Owner:* Da Licco Sakhile
📱 *Number:* +27786436908
🔗 *WhatsApp:* https://wa.me/27786436908
📍 *Location:* Richards Bay, KZN
🛡️ *Squad:* G4S

━━━━━━━━━━━━━━━━━━

📩 *Contact owner for help or more info.*

⚠️ *PLEASE NOTE - DELAYS:*
Owner is busy most of the time - life.
He will reply when he is free, not immediately.
Please be patient bro, don't spam. 🙏

If it's urgent, send ONE message and wait.
He sees all messages, he will get to you.

━━━━━━━━━━━━━━━━━━

🤖 *BOT NOT WORKING?*

1. Type *.alive* - if bot replies, bot is online
2. Type *.menu* - if bot replies, bot is working

If *.alive* AND *.menu* both don't reply, bot is surely DISCONNECTED.

👉 *What to do:*
Owner needs to log out and repair the bot.
Message owner and tell him: "Bot is disconnected, please log out and repair"

Don't spam the bot, it won't reply until owner repairs it.

━━━━━━━━━━━━━━━━━━

🙏 *Thanks for your support!*
Thanks for using DA-LICCO MD, we appreciate you bro 👑

> Powered by Da Licco x G4S 👑`
    );
  }
}; 
