module.exports = {
  name: 'flirt',
  async execute({ reply }) {
    const lines = [
      "Are you WiFi? Because I'm really feeling the connection 😏",
      "Are you from Durban? Because you're hotter than the beach 🔥",
      "If you were a song, you'd be on repeat all day 🎵",
      "Do you have a map? I keep getting lost in your eyes",
      "Are you Google? Because you have everything I'm searching for",
      "You must be tired, you've been running through my mind all day",
      "Is your name DA-LICCO? Because you're the best thing ever",
      "Are you a charger? Because without you I have no energy",
      "You + Me + Amapiano = Perfect vibe",
      "Forget the stars, you're the brightest thing I see"
    ];
    const l = lines[Math.floor(Math.random() * lines.length)];
    await reply(`😘 *FLIRT*\n\n${l}`);
  }
};
