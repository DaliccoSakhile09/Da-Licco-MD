const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../chatbot.json');

function load() {
  try { return JSON.parse(fs.readFileSync(file)); } catch { return {}; }
}
function save(data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

module.exports = {
  name: 'chatbot',
  alias: ['autochat', 'aichat'],
  desc: 'Turn auto chatbot on/off',
  async execute(sock, from, msg, args) {
    const data = load();
    const action = (args[0] || '').toLowerCase();
    const isGroup = from.endsWith('@g.us');

    // Only admin / owner can turn on in group
    if (isGroup) {
      const metadata = await sock.groupMetadata(from);
      const sender = msg.key.participant || msg.key.remoteJid;
      const isAdmin = metadata.participants.find(p => p.id === sender)?.admin;
      if (!isAdmin) return sock.sendMessage(from, { text: "❌ Only group admin can do this" }, { quoted: msg });
    }

    if (action === 'on') {
      data[from] = true;
      save(data);
      return sock.sendMessage(from, { text: "✅ Chatbot ON 🤖\nNow I'll reply to everyone here. Type `.chatbot off` to stop me." }, { quoted: msg });
    }

    if (action === 'off') {
      delete data[from];
      save(data);
      return sock.sendMessage(from, { text: "❌ Chatbot OFF 😴\nUse `.ai hi` if you still want to chat." }, { quoted: msg });
    }

    // Status
    const status = data[from] ? "ON ✅" : "OFF ❌";
    return sock.sendMessage(from, { text: `🤖 Chatbot is: ${status}\n\nUse:\n.chatbot on - Turn on\n.chatbot off - Turn off` }, { quoted: msg });
  }
};
