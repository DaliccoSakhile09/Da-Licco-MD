const axios = require('axios');
module.exports = {
  name: 'topdf',
  alias: ['pdf', 'makepdf', 'shortlink', 'short', 'shorturl'],
  category: 'tools',
  desc: 'Topdf + Shortlink in one - QR already exists',
  async execute({ reply, args, command, sock, from, m }) {
    // ===== SHORTLINK =====
    if (['shortlink', 'short', 'shorturl'].includes(command)) {
      const url = args[1];
      if (!url || !url.startsWith('http')) return reply('🔗 Usage: `.shortlink https://google.com`\n\nTry .help for more info.');
      try {
        const res = await axios.get(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(url)}`, { timeout: 15000 });
        await reply(`🔗 *SHORT LINK | G4S*\n\nOriginal: ${url}\nShort: ${res.data}\n\nTry .help for more info.`);
      } catch { await reply('❌ Shortlink failed, try again.'); }
      return;
    }
    // ===== TOPDF (default) =====
    const text = args.slice(1).join(' ') || m.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation || '';
    if (!text) return reply('📄 Usage: `.topdf Hello Da Licco` or reply to text with `.topdf`\n\nTry .help for more info.');
    try {
      await sock.sendMessage(from, { document: Buffer.from(text), mimetype: 'text/plain', fileName: 'Da-Licco-Note.txt' }, { quoted: m });
      await reply(`✅ Saved as file.\n\nTry .help for more info.`);
    } catch(e){ await reply('❌ PDF failed: ' + e.message); }
  }
};
