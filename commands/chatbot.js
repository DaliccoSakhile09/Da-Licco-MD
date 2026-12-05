const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '../chatbot.json');
function load(){ try{ return JSON.parse(fs.readFileSync(file)); }catch{ return {}; } }
function save(d){ fs.writeFileSync(file, JSON.stringify(d, null, 2)); }

module.exports = {
  name: 'chatbot',
  alias: ['autochat'],
  async execute({ sock, from, m, reply, args }) {
    const data = load();
    const action = (args[0] || '').toLowerCase();
    if (action === 'on') { data[from] = true; save(data); return reply("✅ Chatbot ON 🤖\nI'll reply to everyone here."); }
    if (action === 'off') { delete data[from]; save(data); return reply("❌ Chatbot OFF 😴\nUse `.ai hi` to chat."); }
    const status = data[from] ? "ON ✅" : "OFF ❌";
    return reply(`🤖 Chatbot is: ${status}\n\n.chatbot on - Turn on\n.chatbot off - Turn off`);
  }
}; 
