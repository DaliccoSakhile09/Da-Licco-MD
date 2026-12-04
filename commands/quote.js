const axios = require('axios');

module.exports = {
  name: 'quote',
  alias: ['motivate'],
  async execute({ reply }) {
    const localQuotes = [
      "Don't give up. Your time is coming. - Da licco Sakhile",
      "Small steps every day beat big steps once a year.",
      "You were born to win. Keep pushing.",
      "No one is coming to save you. Save yourself.",
      "Discipline beats motivation.",
      "Your future self is watching you right now.",
      "If it was easy, everyone would do it.",
      "Stay focused. Stay hungry. Stay humble.",
      "One day or day one? You decide.",
      "Hustle in silence, let success make the noise."
    ];

    try {
      const res = await axios.get('https://api
