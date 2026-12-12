module.exports = {
  name: 'delgcstatus',
  alias: ['delstatus', 'delgcs'],
  async execute({ sock, from, m, reply, sender, isGroup, isOwner }) {
    try {
      const quoted = m.message?.extendedTextMessage?.contextInfo;
      const quotedMsg = quoted?.quotedMessage;
      const stanzaId = quoted?.stanzaId;
      const participant = quoted?.participant;

      if (!quotedMsg || !stanzaId) {
        return reply('❌ Reply to a status / message with `.delgcstatus`\n\nHow to use:\n1. Reply to the group status you want to delete\n2. Type `.delgcstatus`');
      }

      // ===== CASE 1: GROUP STATUS / GROUP MESSAGE =====
      if (isGroup) {
        // Check BOTH admins - WhatsApp new rule
        let senderIsAdmin = false;
        let botIsAdmin = false;
        try {
          const meta = await sock.groupMetadata(from);
          const sp = meta.participants.find(p => p.id === sender || p.id.split('@')[0] === sender.split('@')[0]);
          senderIsAdmin = sp?.admin === 'admin' || sp?.admin === 'superadmin';
          const bp = meta.participants.find(p => p.id === sock.user.id);
          botIsAdmin = bp?.admin === 'admin' || bp?.admin === 'superadmin';
        } catch {}

        if (!senderIsAdmin && !isOwner) return reply('❌ Only GROUP ADMINS can delete group status now.\nWhatsApp changed the rule. You must be admin.');
        if (!botIsAdmin) return reply('❌ I am NOT admin, so I cannot delete group status.\nMake me admin first 👑');

        // Delete from GROUP JID, not status@broadcast
        await sock.sendMessage(from, {
          delete: {
            remoteJid: from,
            fromMe: false,
            id: stanzaId,
            participant: participant
          }
        });
        return reply('✅ Group status deleted! 🗑️');
      }

      // ===== CASE 2: OWN STATUS (status@broadcast) - OLD LOGIC, KEEP IT =====
      const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const isOwn = participant?.includes(botJid.split('@')[0]) || participant === botJid;
      if (!isOwn) {
        return reply('❌ Cannot delete this status.\nIn DM, you can only delete a status posted by the bot itself.\nIn GROUP, admins can delete anyone\'s status - use it in a group.');
      }

      await sock.sendMessage('status@broadcast', {
        delete: {
          remoteJid: 'status@broadcast',
          fromMe: true,
          id: stanzaId,
          participant: participant
        }
      });
      return reply('✅ Your status deleted!');

    } catch (e) {
      console.log('delgcstatus error:', e.message);
      await reply('❌ Failed to delete: ' + e.message + '\n\nMake sure:\n1. You are admin\n2. I am admin\n3. You replied to the status');
    }
  }
};
