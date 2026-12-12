const axios = require('axios');

module.exports = {
  name: 'advice',
  alias: ['adv', 'advices'],
  category: 'life',
  desc: 'Daily advice - Life category',
  async execute({ reply }) {
    const fallbacks = [
      "Focus on yourself, your time is coming.",
      "Don't wait for motivation. Start, motivation will follow.",
      "Small steps every day beat big steps once a year.",
      "Stop comparing your Chapter 1 to someone else's Chapter 20.",
      "If you are tired, rest - don't quit. Rest is part of the grind.",
      "Discipline beats motivation. Motivation fades, discipline stays.",
      "You survived 100% of your worst days. You are stronger than you think.",
      "Hustle in silence, let your results make the noise.",
      "Nobody cares about your excuses. They care about your results.",
      "Your future self is watching what you do today. Make him proud.",
    ];
    const getFallback = () => fallbacks[Math.floor(Math.random() * fallbacks.length)];

    try {
      const res = await axios.get('https://api.adviceslip.com/advice', { timeout: 10000 });
      const advice = res.data?.slip?.advice;
      if (advice) {
        await reply(`💡 *DA-LICCO ADVICE | G4S LIFE*\n\n${advice}\n\nTry .help for more info.\n\n> _Powered by Da Licco x G4S_`);
        return;
      }
      await reply(`💡 *DA-LICCO ADVICE | G4S LIFE*\n\n${getFallback()}\n\nTry .help for more info.\n\n> _Powered by Da Licco x G4S_`);
    } catch {
      await reply(`💡 *DA-LICCO ADVICE | G4S LIFE*\n\n${getFallback()}\n\nTry .help for more info.\n\n> _Powered by Da Licco x G4S_`);
    }
  }
};
