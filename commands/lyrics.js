const axios = require('axios');

module.exports = {
  name: 'lyrics',
  alias: ['lyric', 'songlyrics'],
  execute: async ({ reply, args, body }) => {
    // Works with: .lyrics Asake - Why Love OR .lyrics Why Love OR .lyrics Asake Why Love
    const q = body.trim().split(' ').slice(1).join(' ').trim() || args.slice(1).join(' ');
    if (!q) return reply('🎵 Usage: `.lyrics Asake - Why Love`\nOr just: `.lyrics Why Love`');

    let lyrics = null;
    let foundTitle = q;
    let foundArtist = '';

    // --- 1. LRCLIB - BEST ONE, has Amapiano, Maskandi, Afrobeats, almost everything ---
    try {
      const res = await axios.get(`https://lrclib.net/api/search?track_name=${encodeURIComponent(q)}`, { timeout: 15000 });
      const track = res.data?.[0];
      if (track?.plainLyrics) {
        lyrics = track.plainLyrics;
        foundTitle = track.trackName;
        foundArtist = track.artistName;
      }
    } catch(e){ console.log('LRCLIB failed:', e.message); }

    // --- 2. lyrics.ovh - your old one, keep as fallback ---
    if (!lyrics && q.includes('-')) {
      try {
        const [artist, title] = q.split('-').map(s => s.trim());
        const { data } = await axios.get(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`, { timeout: 15000 });
        if (data?.lyrics) { lyrics = data.lyrics; foundTitle = title; foundArtist = artist; }
      } catch(e){ console.log('lyrics.ovh failed:', e.message); }
    }

    // --- 3. Try lyrics.ovh with split by space if no dash ---
    if (!lyrics && !q.includes('-')) {
      try {
        // Try first word as artist, rest as title
        const parts = q.split(' ');
        if (parts.length >= 2) {
          const artist = parts[0];
          const title = parts.slice(1).join(' ');
          const { data } = await axios.get(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`, { timeout: 15000 });
          if (data?.lyrics) { lyrics = data.lyrics; foundTitle = title; foundArtist = artist; }
        }
      } catch(e){}
    }

    // --- 4. AI Fallback - if no site has it, AI gives lyrics / summary ---
    if (!lyrics) {
      try {
        const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('Write the full lyrics for the song "' + q + '". If you do not know exact lyrics, write the chorus and a summary of what the song is about, in SA style.') }?model=mistral`, { timeout: 25000 });
        if (res.data && typeof res.data === 'string' && res.data.length > 100) lyrics = res.data;
      } catch(e){ console.log('AI lyrics failed:', e.message); }
    }

    if (!lyrics) return reply(`❌ Lyrics not found for "${q}" bro.\nTry: \`.lyrics Artist - Title\`\nExample: \`.lyrics Asake - Why Love\``);

    // WhatsApp limit - send in parts if too long
    const header = `🎵 *${foundArtist ? foundArtist + ' - ' : ''}${foundTitle}*\n📍 Richards Bay x G4S\n\n`;
    const full = header + lyrics.slice(0, 3500);
    await reply(full);
  }
};
