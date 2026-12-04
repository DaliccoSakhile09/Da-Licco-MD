const axios = require('axios');

module.exports = {
  name: 'joke',
  alias: ['funny'],
  async execute({ reply }) {
    const localJokes = [
      "Why did the chicken cross the road? To get to the other side 😂",
      "Why did the scarecrow win an award? Because he was outstanding in his field 😂",
      "What do you call a fish without eyes? A fsh 😂",
      "Why don't skeletons fight each other? They don't have the guts 😂",
      "Why did the math book look sad? It had too many problems 😂",
      "What did the ocean say to the beach? Nothing, it just waved 🌊",
      "Why is Durban so hot? Because the sun loves it too 😂☀️",
      "Why did the phone go to school? To get smarter 📱",
      "What do you call a lazy kangaroo? A pouch potato 😂",
      "Why did the tomato turn red? Because it saw the salad dressing 😂"
    ];

    try {
      const res = await axios.get('https://official-joke-api.appspot.com/random_joke');
      const joke = `${res.data.setup}\n\n${res.data.punchline} 😂`;
      await reply(`😂 *DA-LICCO JOKE*\n\n${joke}`);
    } catch (e) {
      const joke = localJokes[Math.floor(Math.random() * localJokes.length)];
      await reply(`😂 *DA-LICCO JOKE*\n\n${joke}`);
    }
  }
};
