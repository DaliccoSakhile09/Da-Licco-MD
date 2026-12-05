const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '../mode.json');

function load() {
  try { return JSON.parse(fs.readFileSync(file)); } catch { return { mode: 'public' }; }
}
function save(d) { fs.writeFileSync(file, JSON.stringify(d, null, 2)); }

module.exports = {
  name: 'mode',
  desc: 'Change bot mode public/private',
  async execute(sock, from, msg, args) {
    // CHANGE THIS TO YOUR NUMBER - with @s.whatsapp.net
    const OWNER = '277XXXXXXXXX@s.whatsapp.net'; 
    const sender = msg.key.participant || msg.key.remoteJid;

    if (sender !== OWNER && !msg.key.fromMe) {
      return sock.sendMessage(from, { text: "❌ Only owner can change mode 👑" }, { quoted: msg });
    }

    const action = (args[0] || '').toLowerCase();
    const data = load();

    if (action === 'private') {
      data.mode = 'private';
      save(data);
      return sock.sendMessage(from, { text: "🔒 Mode: PRIVATE\nOnly owner can use me now." }, { quoted: msg });
    }
    if (action === 'public') {
      data.mode = 'public';
      save(data);
      return sock.sendMessage(from, { text: "🌍 Mode: PUBLIC\nEveryone can use me now." }, { quoted: msg });
    }

    return sock.sendMessage(from, { text: `Current mode: ${data.mode.toUpperCase()}\n\n.mode public - Everyone can use\n.mode private - Only owner can use` }, { quoted: msg });
  }
};
