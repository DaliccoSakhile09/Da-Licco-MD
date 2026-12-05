const axios = require('axios');
module.exports = {
  name: 'ai',
  alias: ['gpt', 'ask', 'chat'],
  async execute({ sock, from, m, reply, args }) {
    const prompt = args.join(' ');
    if (!prompt) return reply("Ask me something bro 😎\nExample: `.ai who is the best in KZN?`");
    await reply("🧠 Thinking...");
    try {
      const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('You are Da Licco, funny cool SA bot from Stanger KZN, mix English + Zulu slang, short replies max 2 sentences. User: ' + prompt)}?model=openai`, { timeout: 30000 });
      await reply(res.data);
    } catch { await reply("❌ Brain lag, try again in 1 min"); }
  }
};
