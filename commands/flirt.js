module.exports = {
  name: 'flirt',
  alias: ['rizz', 'pickup', 'flirtline'],
  async execute({ sock, from, m, reply, args }) {
    const target = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const mention = target ? `@${target.split('@')[0]}` : '';
    const mentionArr = target ? [target] : [];

    const lines = [
      "Are you WiFi? Cause I'm really feeling the connection 📶",
      "Are you Google? Cause you got everything I've been searching for 🔍",
      "Do you have a map? I just got lost in your eyes 🗺️",
      "Are you a charger? Cause without you I die 🔋",
      "You must be tired, cause you've been running through my mind all day 🏃‍♀️",
      "Is your name ChapGPT? Cause you got all the answers I need 🤖",
      "Are you load shedding? Cause when you leave, everything goes dark 💡",
      "You + Me + Amapiano = Perfect weekend 🎶",
      "Are you DSTV? Cause I can't live without your premium package 📺",
      "Do you believe in love at first sight, or should I walk past again? 👀",
      "Are you a bank loan? Cause you got my interest 📈",
      "You must be a magician, cause every time I look at you, everyone else disappears ✨",
      "Are you Mzansi Magic? Cause you got me locked in 📺",
      "Can I follow you home? Cause my parents always told me to follow my dreams 🏠",
      "Are you a traffic light? Cause you just stopped me in my tracks 🚦",
      "You are like SASSA grant, everyone wants you but you're mine 💰",
      "Are you rain in Durban? Cause you just made my day ☔",
      "Do you have a Band-Aid? Cause I just scraped my knee falling for you 🩹",
      "Are you a photo? Cause I want to frame you 🖼️",
      "You must be a 5G tower, cause my signal goes crazy near you 📡",
      "Are you amagwinya? Cause you're hot and I want you every morning 🍩",
      "Is your dad a boxer? Cause you're a knockout 🥊",
      "Are you a exam? Cause I been studying you all night 📚",
      "You + Me = No load shedding, pure energy ⚡",
      "Are you TikTok? Cause I could watch you all day 📱",
      "Do you like KFC? Cause you're finger lickin' good 🍗",
      "Are you a taxi? Cause you just took my heart to your destination 🚕",
      "You must be the sun, cause you brighten my whole day ☀️",
      "Are you a password? Cause I can't stop thinking about you 🔐",
      "If beauty was time, you'd be eternity ⏳",
      "Are you a soccer ball? Cause I just want to kick it with you ⚽",
      "You are like data - I never have enough of you 📊",
      "Are you a DJ? Cause you got my heart beating to your rhythm 🎧",
      "Can you lend me a kiss? I promise I'll give it back 💋",
      "Are you a mirror? Cause I see my future in you 🪞",
      "You must be a star, cause you light up my night 🌟",
      "Are you a braai? Cause you got me fired up 🔥",
      "Is your name WiFi? Cause I'm trying to connect 💻",
      "Are you a lottery ticket? Cause you make me feel like I just won 🎟️",
      "You are the reason my phone battery dies - I can't stop looking at your pics 🔋",
      "Are you a teacher? Cause you just taught my heart how to beat 👩‍🏫",
      "Do you work at Shoprite? Cause you just lowered my prices - I mean, you got me falling 🛒",
      "Are you a vaccine? Cause I need you in my life 💉",
      "You must be a camp chair, cause I want to pull up next to you 🪑",
      "Are you a playlist? Cause you got all my favourite songs 🎵",
      "If you were a vegetable, you'd be a cutecumber 🥒",
      "Are you a phone? Cause I want to hold you all day 📱",
      "You are like airtime - I always need more of you 📞",
      "Are you a cloud? Cause I just want to float with you ☁️",
      "Do you have a name, or can I call you mine? 🫶"
    ];

    const pick = lines[Math.floor(Math.random() * lines.length)];

    await sock.sendMessage(from, {
      text: `😍 *DA-LICCO FLIRT*\n\n${mention ? mention + ' ' : ''}${pick}\n\n> Powered by Da Licco 👑`,
      mentions: mentionArr
    }, { quoted: m });
  }
};
