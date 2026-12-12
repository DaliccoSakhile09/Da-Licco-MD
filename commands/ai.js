const axios = require('axios');
module.exports = {
  name: 'ai',
  alias: ['gpt', 'ask', 'chat', 'chatgpt'],
  async execute({ reply, args }) {
    let q = args.join(' ');
    if (q.toLowerCase().startsWith('ai ')) q = q.slice(3);
    if (q.toLowerCase().startsWith('gpt ')) q = q.slice(4);
    q = q.trim();
    if (!q) return reply("Ask me something bro 😎\nExample: `.ai who is the best in KZN?`");
    const lower = q.toLowerCase();
    if (lower.includes('owner') || lower.includes('creator') || lower.includes('who made you') || lower.includes('who created you') || lower.includes('who is da licco') || lower.includes('dev') || lower.includes('your boss')) {
      return reply('👑 *Owner:* Da licco Sakhile\n📱 *Username:* dalicco_sakhile1\n🤖 *Bot:* DA-LICCO MD\nI was created by him.');
    }
    let answer = null;
    try {
      const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/gpt?q=${encodeURIComponent(q)}`, { timeout: 30000 });
      answer = res.data?.result?.response || res.data?.result?.answer || (typeof res.data?.result === 'string' ? res.data.result : null) || res.data?.response || res.data?.answer;
      if (answer && typeof answer === 'string' && answer.length > 5) { await reply(answer); return; }
    } catch(e){ console.log('AI Adeel failed:', e.message); }
    const models = ['openai', 'mistral', 'llama'];
    for (const model of models) {
      try {
        const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('You are Da Licco, funny cool SA bot from Richards Bay KZN, mix English + Zulu slang, short replies max 2 sentences. User: ' + q)}?model=${model}`, { timeout: 25000 });
        if (res.data && typeof res.data === 'string' && res.data.length > 5 && !res.data.includes('<!DOCTYPE')) { answer = res.data; break; }
      } catch(e){ console.log(`AI ${model} failed:`, e.message); }
    }
    if (answer) { await reply(answer); return; }
    await reply("❌ Brain lag bro, all AI APIs are busy. Try again in 10 sec.");
  }
};
