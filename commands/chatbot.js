const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '../chatbot.json');

// Keep it in memory so Render restart doesn't kill it instantly
if (!global.chatbotData) {
  try { global.chatbotData = JSON.parse(fs.readFileSync(file)); } catch { global.chatbotData = {}; }
}
function load(){ return global.chatbotData; }
function save(d){ 
  global.chatbotData = d;
  try { fs.writeFileSync(file, JSON.stringify(d, null, 2)); } catch(e){ console.log('chatbot save failed:', e.message); }
}

module.exports = {
  name: 'chatbot',
  alias: ['autochat'],
  async execute({ from, reply, arg, isOwner }) {
    const data = load();
    if (arg === 'on') { 
      data[from] = true; save(data); 
      return reply("✅ Chatbot ON 🤖\nI'll reply to everyone here.\n\nTip: Don't spam, wait 2 sec between messages or I will lag."); 
    }
    if (arg === 'off') { 
      delete data[from]; save(data); 
      return reply("❌ Chatbot OFF 😴\nUse `.ai hi` to chat."); 
    }
    const status = data[from] ? "ON ✅" : "OFF ❌";
    return reply(`🤖 Chatbot is: ${status}\n\n.chatbot on - Turn on\n.chatbot off - Turn off`);
  }
};
