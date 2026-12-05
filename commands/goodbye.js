global.goodbyeGroups = global.goodbyeGroups || new Set();
module.exports = { name: 'goodbye', execute: async ({ from, reply, args }) => {
  const on = args[1]?.toLowerCase();
  if (on === 'on') { global.goodbyeGroups.add(from); return reply('Goodbye ON ✅ Members leaving will be bid farewell'); }
  if (on === 'off') { global.goodbyeGroups.delete(from); return reply('Goodbye OFF ❌'); }
  return reply('Usage: .goodbye on / .goodbye off');
}};
