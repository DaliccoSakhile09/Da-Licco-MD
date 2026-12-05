const axios = require('axios');

module.exports = {
  name: 'quote',
  alias: ['quotes', 'q'],
  async execute({ sock, from, m, reply }) {
    try {
      await reply('✨ Getting quote...');

      // Try API 1
      let text = null, author = null;
      try {
        const res = await axios.get('https://api.quotable.io/random', { timeout: 10000 });
        text = res.data.content;
        author = res.data.author;
      } catch (e) {
        // Fallback API 2 if first fails
        const res2 = await axios.get('https://zenquotes.io/api/random', { timeout: 10000 });
        text = res2.data[0].q;
        author = res2.data[0].a;
      }

      await sock.sendMessage(from, {
        text: `💭 *DA-LICCO QUOTE*\n\n_"${text}"_\n\n— *${author}*\n\n> Powered by Da Licco 👑`
      }, { quoted: m });

    } catch (e) {
      console.log('Quote error:', e.message);
      // Last fallback - offline quotes so it NEVER fails
      const fallback = [
        { q: "Success is not final, failure is not fatal: it is the courage to continue that counts.", a: "Winston Churchill" },
        { q: "Don't watch the clock; do what it does. Keep going.", a: "Sam Levenson" },
        { q: "Hustle beats talent when talent doesn't hustle.", a: "Ross Simmonds" },
        { q: "Your only limit is the story you keep telling yourself.", a: "Da Licco" }
      ];
      const pick = fallback[Math.floor(Math.random() * fallback.length)];
      await reply(`💭 *DA-LICCO QUOTE*\n\n_"${pick.q}"_\n\n— *${pick.a}*\n\n> Powered by Da Licco 👑`);
    }
  }
};
