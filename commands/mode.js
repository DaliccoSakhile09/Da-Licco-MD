const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '../mode.json');
function load(){ try{ return JSON.parse(fs.readFileSync(file)); }catch{ return {mode:'public'}; } }
function save(d){ fs.writeFileSync(file, JSON.stringify(d, null, 2)); }

module.exports = {
  name: 'mode',
  async execute({ sock, from, m, reply, args, isOwner }) {
    if (!isOwner) return reply("❌ Only owner can change mode 👑");
    const action = (args[0] || '').toLowerCase();
    const data = load();
    if (action === 'private') { data.mode = 'private'; save(data); return reply("🔒 Mode: PRIVATE\nOnly you can use me now."); }
    if (action === 'public') { data.mode = 'public'; save(data); return reply("🌍 Mode: PUBLIC\nEveryone can use me now."); }
    return reply(`Current mode: ${data.mode.toUpperCase()}\n\n.mode public - Everyone can use\n.mode private - Only owner can use`);
  }
};
