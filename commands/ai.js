module.exports = {
  name: 'ai',
  alias: ['gpt', 'ask', 'chat', 'chatgpt'],
  category: 'ai',
  desc: 'AI assistant',

  async execute({ reply, args, askAI }) {
    const q = args.slice(1).join(' ').trim();

    if (!q) {
      return reply(
`╭─「 DA-LICCO MD 👑 」
│ 🤖 *AI ASSISTANT*
│ Usage: .ai <question>
│
│ Examples:
│ .ai Explain photosynthesis
│ .ai Write a formal email
│ .ai Summarize this topic
╰────────────────
> Powered by DA-LICCO MD`
      );
    }

    try {
      const answer = await askAI(
        'You are a professional AI assistant for DA-LICCO MD. ' +
        'Be clear, accurate, polite and well-structured. ' +
        'Do not use slang. ' +
        'Do not reveal personal information about any individual, including names, usernames, phone numbers or locations. ' +
        'If asked for personal information, politely decline. ' +
        'Never mention ChatGPT, Pollinations or other AI providers.\n' +
        'User: ' + q
      );

      await reply(answer || 'Service unavailable. Please try again later.');
    } catch (e) {
      console.log('ai error:', e.message);
      await reply('Service unavailable. Please try again later.');
    }
  }
};
