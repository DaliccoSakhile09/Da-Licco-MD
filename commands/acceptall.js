module.exports = {
  name: 'acceptall',
  alias: ['approveall', 'accept'],
  description: 'Accept pending group join requests, maximum 100 at once',
  category: 'group',

  async execute({ sock, from, reply }) {
    if (!from.endsWith('@g.us')) return;

    try {
      const pending = await sock.groupRequestParticipantsList(from);
      if (!pending?.length) return reply('No pending requests');

      const batch = pending.slice(0, 100).map((p) => p.jid).filter(Boolean);
      const results = await sock.groupRequestParticipantsUpdate(
        from, batch, 'approve'
      );

      const accepted = results.filter(
        (r) => String(r.status) === '200'
      ).length;
      const failed = batch.length - accepted;
      const remaining = pending.length - batch.length;

      let message = `✅ *Accepted:* ${accepted}`;
      if (failed) message += `\n❌ *Failed:* ${failed}`;
      if (remaining > 0) {
        message += `\n\n⚠️ Limit is 100 at once.\n` +
          `*Remaining:* ${remaining} requests\n` +
          `Run *.acceptall* again to accept the next 100.`;
      }

      return reply(message);
    } catch (error) {
      console.log('acceptall:', error.message);
      return reply('Weak connection, try again later');
    }
  }
};
