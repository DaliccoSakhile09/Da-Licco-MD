// commands/fact.js - LIFE
module.exports = {
  name: 'fact',
  alias: ['facts', 'didyouknow'],
  category: 'life',
  desc: 'Random life fact',
  async execute({ reply }) {
    const facts = [
      "Your brain makes more connections than there are stars in the sky.",
      "Laughing for 15 minutes burns the same as 2 hours of sleep.",
      "South Africa has 11 official languages - most in the world.",
      "Richards Bay is one of the biggest ports in Africa.",
      "Your heart beats about 100,000 times a day.",
      "Bananas are berries, but strawberries are NOT berries.",
      "Humans share 60% of their DNA with bananas.",
      "The first taxi in SA was a horse cart, not a Quantum.",
      "You can't hum while holding your nose closed. Try it.",
      "Drinking water first thing in the morning wakes your brain faster than coffee.",
      "Your phone has more bacteria than a toilet seat - clean it bro.",
      "Dreams only last 5-20 minutes, even if they feel like hours.",
      "KZN has some of the warmest winters in SA.",
      "Smiling - even fake smiling - tricks your brain into feeling happy.",
      "You use 200 muscles just to take one step.",
    ];
    const fact = facts[Math.floor(Math.random() * facts.length)];
    await reply(`🧠 *FACT | G4S LIFE*\n\n${fact}\n\n> Da Licco x G4S 👑`);
  }
}; 
