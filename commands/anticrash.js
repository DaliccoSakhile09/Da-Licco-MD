module.exports = {
  name: 'anticrash',
  alias: ['anti-crash', 'antibug', 'antcrash'],
  category: 'settings',
  desc: 'Toggle Anti-Crash Protection',
  async execute({ sock, msg, reply, args, isOwner }) {
    if (!isOwner) return reply('❌ Only owner can use this.');

    // Simple toggle using global
    global.antiCrash = global.antiCrash === undefined ? true : !global.antiCrash;

    const status = global.antiCrash ? '✅ ON' : '❌ OFF';

    await reply(
      `🛡️ *ANTI-CRASH PROTECTION*\n\n` +
      `Status: ${status}\n\n` +
      `When ON, bot will:\n` +
      `• Ignore super long crash messages\n` +
      `• Ignore messages with too many mentions\n` +
      `• Ignore messages with weird / broken content\n` +
      `• Not crash / not freeze
