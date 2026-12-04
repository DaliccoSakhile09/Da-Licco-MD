const axios = require('axios');
module.exports = {
  name: 'advice',
  async execute({ reply }) {
    try {
      const res = await axios.get('https://api.adviceslip.com/advice');
      await reply(`💡 *DA-LICCO ADVICE*\n\n${res.data.slip.advice}`);
    } catch {
      await reply(`💡 *DA-LICCO ADVICE*\n\nFocus on yourself, your time is coming.`);
    }
  }
};
