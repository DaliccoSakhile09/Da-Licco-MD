module.exports = {
  name: 'antivv',
  alias: ['antiviewonce', 'antivo'],
  async execute({ sock, from, m, reply, arg, settings }) {
    // settings is shared from index.js
    if (!arg || (arg !== 'on' && arg !== 'off')) {
      return reply(`👀 *ANTIVV*\n\nCurrent: ${settings.antivv ? 'ON ✅' : 'OFF ❌'}\n\nUsage:\n.antivv on - auto open all View Once\n.antivv off - stop auto open`);
    }
    settings.antivv = arg === 'on';
    await reply(`👀 AntiViewOnce ${settings.antivv ? 'ON ✅ - I will auto-open all View Once messages and send them to you' : 'OFF ❌'}`);
  }
}; 
