module.exports = {
  name: 'jid',
  alias: ['getjid', 'getid', 'id'],
  async execute({ sock, from, m, reply, args, body }) {
    const ctx = m.message?.extendedTextMessage?.contextInfo;
    const quotedParticipant = ctx?.participant;
    const mentioned = ctx?.mentionedJid?.[0];
    
    // Get number from text: .jid 27786436908 or .jid @27786436908
    const rawArg = body.replace(/^\.jid\s*/i, '').replace(/^\.getjid\s*/i, '').replace(/^\.id\s*/i, '').trim().replace(/[^0-9]/g, '');

    let targetJid = null;
    let label = '';

    if (quotedParticipant) {
      // 1. You REPLIED to someone
      targetJid = quotedParticipant;
      label = 'Replied User';
    } else if (mentioned) {
      // 2. You MENTIONED someone
      targetJid = mentioned;
      label = 'Mentioned User';
    } else if (rawArg && rawArg.length >= 7) {
      // 3. You TYPED a number
      let num = rawArg;
      if (num.startsWith('0')) num = '27' + num.slice(1); // SA 0 -> 27
      targetJid = num + '@s.whatsapp.net';
      label = 'Typed Number';
    } else {
      // 4. Fallback - yourself / chat
      if (from.endsWith('@g.us')) {
        // In group, give group JID + your JID
        return reply(`👥 *JID INFO*\n\n📍 Group JID:\n${from}\n\n👤 Your JID:\n${m.key.participant || m.key.remoteJid}\n\n💡 Usage:\n.jid - your jid\n.jid @someone - their jid\nReply to someone + .jid - their jid\n.jid 27786436908 - jid for that number`);
      }
      targetJid = m.key.participant || m.key.remoteJid;
      label = 'Your';
    }

    const numberOnly = targetJid.split('@')[0];

    await reply(`🆔 *JID INFO*\n\n📌 Type: ${label}\n👤 Number: +${numberOnly}\n🆔 JID: ${targetJid}\n\n> Powered by Da Licco 👑`);
  }
};
