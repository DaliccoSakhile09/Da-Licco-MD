module.exports = { name: 'leave', execute: async ({ sock, from, reply, isOwner }) => {
  if (!isOwner) return reply('❌ Owner only');
  await reply('Leaving... 👋'); await sock.groupLeave(from);
}}; 
