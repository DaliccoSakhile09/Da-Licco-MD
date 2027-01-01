module.exports = {
  name: 'hidetag',
  alias: ['htag'],
  description: 'Tag all group members silently',
  category: 'group',

  async execute({ sock, from, m, reply, args, body }) {
    if (!from.endsWith('@g.us')) return;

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
    if (!message) return reply('Usage: .hidetag hello everyone');

    try {
      const meta = await sock.groupMetadata(from);
      const mentions = (meta.participants || []).map((p) => p.id);

      await sock.sendMessage(from, {
        text: message,
        mentions
      }, { quoted: m });
    } catch (e) {
      console.log('hidetag:', e.message);
      return reply('Weak connection, try again later');
    }
  }
};
