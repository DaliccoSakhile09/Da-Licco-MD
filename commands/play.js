const fs = require('fs-extra');
const path = require('path');
const yts = require('yt-search');
const ytdl = require('@distube/ytdl-core');

module.exports = {
  name: 'play',
  alias: ['song', 'music'],
  async execute({ sock, from, m, reply, args, body }) {
    const query = body.slice(5).trim() || args.slice(1).join(' ');
    if (!query) return reply('🎵 Usage: .play Amablesser by Mlindo the Vocalist');

    try {
      await reply('🔍 Searching...');
      const search = await yts(query);
      const video = search.videos[0];
      if (!video) return reply('❌ No results found for: ' + query);

      const tmp = path.join(__dirname, '../tmp');
      await fs.ensureDir(tmp);
      const filePath = path.join(tmp, `${Date.now()}.mp3`);

      await reply(`🎵 Downloading: *${video.title}*\n⏱️ ${video.timestamp} | 👁️ ${video.views}`);

      const stream = ytdl(video.url, { filter: 'audioonly', quality: 'highestaudio' });
      const writeStream = fs.createWriteStream(filePath);
      stream.pipe(writeStream);

      await new Promise((resolve, reject) => {
        writeStream.on('finish', resolve);
        writeStream.on('error', reject);
        stream.on('error', reject);
      });

      await sock.sendMessage(from, {
        audio: fs.readFileSync(filePath),
        mimetype: 'audio/mp4',
        fileName: `${video.title}.mp3`,
        ptt: false
      }, { quoted: m });

      await fs.remove(filePath).catch(()=>{});
    } catch (e) {
      console.log('Play error:', e);
      await reply('❌ Play failed: ' + (e.message || 'song not found, try again'));
    }
  }
};
