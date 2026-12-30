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
      const admins = participants.filter((p) => p.admin);
      const mentions = participants.map((p) => p.id);

      // Random hearts, no repeat.
      // Round 1: single hearts. Round 2: double heart combos, all unique.
      const HEARTS = ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '🩷', '🩵', '🩶', '💖', '💗', '💓', '💞', '💕', '💘', '💝', '💟', '❣️', '💔', '❤️‍🔥', '❤️‍🩹', '🫀', '♥️', '♡', '💌', '🫶'];
      const shuffle = (a) => a.sort(() => Math.random() - 0.5);
      let heartPool = shuffle([...HEARTS]);
      let round = 1;

      const nextHeart = () => {
        if (!heartPool.length) {
          round++;
          if (round === 2) {
            heartPool = [];
            for (const a of HEARTS) {
              for (const b of HEARTS) {
                if (a !== b) heartPool.push(a + b);
              }
            }
            shuffle(heartPool);
          } else {
            heartPool = shuffle([...HEARTS]);
          }
        }
        return heartPool.pop();
      };

      const list = participants.map((p) => {
        const num = String(p.phoneNumber || p.id).split('@')[0];
        return `${nextHeart()} @${num}${p.admin ? ' 👑' : ''}`;
      }).join('\n');

      const caption =
        `📢 *TAG ALL | ${meta.subject || 'GROUP'}*\n` +
        (message ? `\n💬 ${message}\n` : '') +
        `\n${list}\n\n` +
        `👥 *Members:* ${participants.length}\n` +
        `👑 *Admins:* ${admins.length}\n\n` +
        `> _Powered by Da Licco x G4S_`;

      // Group icon, fallback to text if group has no icon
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
