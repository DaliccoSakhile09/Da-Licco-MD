module.exports = {
  name: 'tagall',
  alias: ['tag', 'everyone', 'all'],
  description: 'Tag all group members with group icon',
  category: 'group',

  async execute({ sock, from, m, reply, args, body }) {
    if (!from.endsWith('@g.us')) return;

    // Text provided: .tagall hi everyone
    let message = '';
    if (Array.isArray(args) && args.length > 1) {
      message = args.slice(1).join(' ').trim();
    } else if (body) {
      message = String(body).replace(/^\.?\w+\s*/, '').trim();
    }
    if (!message) {
      message = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
        ?.conversation || '';
    }

    try {
      const meta = await sock.groupMetadata(from);
      const participants = meta.participants || [];
      const admins = participants.filter(p => p.admin);
      const mentions = participants.map(p => p.id);

      const list = participants.map((p, i) => {
        const num = String(p.phoneNumber || p.id).split('@')[0];
        return `${i + 1}. @${num}${p.admin ? ' 👑' : ''}`;
      }).join('\n');

      const caption =
        `📢 *TAG ALL | ${meta.subject || 'GROUP'}*\n` +
        (message ? `\n💬 ${message}\n` : '') +
        `\n${list}\n\n` +
        `👥 *Members:* ${participants.length}\n` +
        `👑 *Admins:* ${admins.length}\n\n` +
        `> _Powered by Da Licco x G4S_`;

      // Group icon, fallback to text if group has no icon / privacy blocks it
      let icon = null;
      try { icon = await sock.profilePictureUrl(from, 'image'); } catch {}

      if (icon) {
        await sock.sendMessage(from, {
          image: { url: icon },
          caption,
          mentions
        }, { quoted: m });
      } else {
        await sock.sendMessage(from, {
          text: caption,
          mentions
        }, { quoted: m });
      }
    } catch (e) {
      console.log('tagall:', e.message);
      return reply('Weak connection, try again later');
    }
  }
};
