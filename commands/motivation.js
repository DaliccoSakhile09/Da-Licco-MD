// commands/motivation.js - LIFE
module.exports = {
  name: 'motivation',
  alias: ['motiv', 'motivate', 'inspire'],
  category: 'life',
  desc: 'Daily motivation',
  async execute({ reply }) {
    const quotes = [
      "Don't wait for motivation. Start, motivation will follow. 👑",
      "You are not late. Your time is coming. Keep grinding.",
      "G4S mindset: No delays. No excuses. We build.",
      "Small steps every day beat big steps once a year.",
      "Nobody cares about your excuses. They care about your results.",
      "You survived 100% of your worst days. You are stronger than you think.",
      "Stop comparing your Chapter 1 to someone else's Chapter 20.",
      "If you are tired, rest - don't quit. Rest is part of the grind.",
      "Richards Bay boys don't give up. We hustle.",
      "Your future self is watching what you do today. Make him proud.",
      "Discipline beats motivation. Motivation fades, discipline stays.",
      "You don't need permission to win. Just start.",
      "One day you will thank yourself for not giving up today.",
      "Hustle in silence, let your results make the noise.",
      "God didn't bring you this far to leave you here. Keep going. 🙏",
    ];
    const q = quotes[Math.floor(Math.random() * quotes.length)];
    await reply(`💪 *MOTIVATION | G4S LIFE*\n\n${q}\n\n> Da Licco x G4S 👑`);
  }
};
