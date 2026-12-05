global.welcomeGroups = global.welcomeGroups || new Set();
module.exports = { name: 'welcome', execute: async ({ from, reply, args }) => {
  const on = args[1]?.toLowerCase();
  if (on === 'on') { global.welcomeGroups.add(from); return reply('Welcome ON ✅ New members will be welcomed'); }
  if (on === 'off') { global.welcomeGroups.delete(from); return reply('Welcome OFF ❌'); }
  return reply('Usage: .welcome on / .welcome off');
}};
