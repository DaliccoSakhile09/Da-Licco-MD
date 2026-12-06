const fs = require('fs');
const path = './welcome.json';

// Load settings
function load() {
  try { return JSON.parse(fs.readFileSync(path)); } catch { return {}; }
}
function save(d) { fs.writeFileSync(path, JSON.stringify(d)); }

module.exports = {
  name: 'welcome',
  alias: ['wel', 'goodbye'],
  async execute({ sock, from, reply, args }) {
    const action = (args[0] || '').toLowerCase();
    if (!['on','off'].includes(action)) {
      return reply('Usage:\n.welcome on - Turn ON Welcome/Goodbye\n.welcome off - Turn OFF');
    }
    let data = load();
    if (action === 'on') {
      data[from] = true;
      save(data);
      return reply('✅ Welcome / Goodbye is now *ON* in this group');
    } else {
      delete data[from];
      save(data);
      return reply('❌ Welcome / Goodbye is now *OFF* in this group');
    }
  }
};

// Helper for main file
module.exports.isWelcomeOn = (jid) => {
  const data = load();
  return !!data[jid];
};
