module.exports = { name: 'acceptall', execute: async ({ sock, from, reply }) => {
  if (!from.endsWith('@g.us')) return reply('Group only');
  try {
    const req = await sock.groupRequestParticipantsList(from);
    if (!req.length) return reply('No pending requests');
    for (const p of req) await sock.groupRequestParticipantsUpdate(from, [p.jid], 'approve');
    await reply(`Accepted ${req.length} requests ✅`);
  } catch { await reply('Failed - make sure bot is admin'); }
}};
