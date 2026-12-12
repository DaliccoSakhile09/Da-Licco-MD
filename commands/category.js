module.exports = {
  name: 'life',
  alias: ['tools', 'games', 'game', 'sa', 'owner', 'group', 'download', 'ephoto', 'search', 'ai', 'helpmenu'],
  category: 'tools',
  desc: 'Category menu - .life .tools .games etc',
  async execute({ reply, command }) {
    const MENUS = {
      life: `╭─ 💛 𝐋𝐈𝐅𝐄 ──╮\n│ .advice  .quote\n│ .joke  .flirt\n│ .fact  .motivation\n│ .bible  .verse\n│ .dictionary  .dict\n│ 💛 Live, Laugh, Love\n╰──────────╯\n\nType .bible for Daily Verse\nType .dictionary hello zulu`,
      tools: `╭─ 🛠️ 𝐓𝐎𝐎𝐋𝐒 ──╮\n│ .sticker  .toimage\n│ .qrcode  .weather\n│ .tts  .jid  .getpp\n│ .todo  .note\n│ .topdf  .qr  .shortlink\n│ .currency  .calc  .define\n│ .dictionary\n╰────────────╯`,
      games: `╭─ 🎭 𝐆𝐀𝐌𝐄 | 𝐆𝟒𝐒 ──╮\n│ .heist  .bal  .daily\n│ .haul  .taxi  .slots\n│ .roast - Roast for Fun\n│ 🛡️ G4S Gang — Play & Earn\n╰──────────╯`,
      game: `╭─ 🎭 𝐆𝐀𝐌𝐄 | 𝐆𝟒𝐒 ──╮\n│ .heist  .bal  .daily\n│ .haul  .taxi  .slots\n│ .roast - Roast for Fun\n╰──────────╯`,
      sa: `╭─ 🇿🇦 𝐒𝐀 ──╮\n│ .loadshedding  .news\n│ .loadshedding Durban\n│ .weather Durban\n│ 🇿🇦 Whole South Africa\n╰──────────╯`,
      owner: `╭─ 👑 𝐎𝐖𝐍𝐄𝐑 ──╮\n│ .vv  .vv2  .delstatus\n│ .antilink  .antidelete\n│ .antistatus  .autoviewstatus\n│ .sudo  .listsudo  .delsudo\n│ .ping  .alive  .uptime  .menu\n╰─────────────╯`,
      group: `╭─ 👥 𝐆𝐑𝐎𝐔𝐏 ──╮\n│ .tagall  .tagadmins  .kick\n│ .welcome  .goodbye\n│ .acceptall  .rejectall\n│ .delgcstatus\n│ .antigcban  .resetwarn\n╰─────────────╯`,
      download: `╭─ 📥 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 ──╮\n│ .play  .song  .tiktok\n│ .ig  .fb  .spotify\n╰────────────────╯`,
      ephoto: `╭─ 🎨 𝐄𝐏𝐇𝐎𝐓𝐎 ──╮\n│ .neon  .comic\n│ .glitch  .glass  .naruto\n│ .love  .rose  .queen\n│ .gold  .galaxy  .fire\n│ .ice  .water  .hacker\n│ .angel  .birthday  .butterfly\n│ .luxury  .king  .matrix\n╰─────────────╯`,
      search: `╭─ 🔍 𝐒𝐄𝐀𝐑𝐂𝐇 ──╮\n│ .movie  .lyrics\n│ .google  .search\n╰─────────────╯`,
      ai: `╭─ ✨ 𝐀𝐈 ──╮\n│ .ai  .gpt  .chatbot\n│ .mode  .imagine\n╰──────────╯`,
    };
    const key = command.toLowerCase();
    const txt = MENUS[key];
    if (txt) return reply(`${txt}\n\n> _Powered by Da Licco x G4S_`);
    return reply('Type .menu for all commands');
  }
};
