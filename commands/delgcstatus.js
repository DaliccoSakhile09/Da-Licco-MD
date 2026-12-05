module.exports = {
  name: 'delgcstatus',
  alias: ['delstatus', 'delgcs'],
  async execute({ sock, from, m, reply }) {
    try {
      // Must reply to a status
      const quoted = m.message?.extendedTextMessage?.contextInfo;
      const quotedMsg = quoted?.quotedMessage;
      const stanzaId = quoted?.stanzaId;
      const participant = quoted?.participant;

      if (!quotedMsg || !stanzaId) {
        return reply('❌ Reply to a status with .delgcstatus\n\n⚠️ NOTE: Bot can delete its any status of other people\'s status.');
      }

      // Check if it's bot is an admin
      const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const isOwn = participant?.includes(botJid.split('@')[0]) || participant === botJid;

      if (!isOwn) {
        return reply('❌ Cannot delete this status.\n\nWhatsApp does NOT allow any bot to delete another person\'s status. You can only delete a status posted by the bot itself.');
      }

      await sock.sendMessage('status@broadcast', {
        delete: {
          remoteJid: 'status@broadcast',
          fromMe: true,
          id: stanzaId,
          participant: participant
        }
      });

      await reply('✅ Your status deleted!');

    } catch (e) {
      console.log('delgcstatus error:', e.message);
      await reply('❌ Failed to delete: ' + e.message + '\n\nWhatsApp only allows deleting your own status.');
    }
  }
};
