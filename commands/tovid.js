const {downloadContentFromMessage}=require('@whiskeysockets/baileys');
const fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto');
const {execFile}=require('child_process');
let ffmpegPath='ffmpeg';
try{ffmpegPath=require('ffmpeg-static')||'ffmpeg'}catch{}

module.exports={
 name:'tovid',
 alias:['tovideo','tov'],
 category:'tools',
 desc:'Convert sticker to video',
 async execute({sock,from,m,reply}){
  const id=crypto.randomBytes(6).toString('hex');
  const tmpIn=path.join(os.tmpdir(),`licco-${id}.webp`);
  const tmpOut=path.join(os.tmpdir(),`licco-${id}.mp4`);
  try{
   const quoted=m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
   const stickerMsg=quoted?.stickerMessage||m.message?.stickerMessage;
   if(!stickerMsg)return reply('❌ Reply to a sticker with `.tov`');
   await reply('🔄 Making video...');
   const stream=await downloadContentFromMessage(stickerMsg,'sticker');
   let buffer=Buffer.from([]);
   for await(const chunk of stream)buffer=Buffer.concat([buffer,chunk]);
   fs.writeFileSync(tmpIn,buffer);
   const animated=buffer.includes(Buffer.from('ANIM'));
   const args=['-y'];
   if(!animated)args.push('-loop','1','-t','3');
   args.push('-i',tmpIn,'-vf','scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2,fps=15,format=yuv420p','-c:v','libx264','-movflags','+faststart','-an',tmpOut);
   await new Promise((resolve,reject)=>{
    execFile(ffmpegPath,args,{timeout:60000},err=>err?reject(err):resolve());
   });
   await sock.sendMessage(from,{
    video:fs.readFileSync(tmpOut),
    mimetype:'video/mp4',
    caption:'╭─「 DA-LICCO MD 👑 」\n│ 🎬 *STICKER TO VIDEO*\n╰────────────────\n> Powered by Da Licco Sakhile'
   },{quoted:m});
  }catch(e){
   console.log('tovid error:',e.message);
   await reply('Weak connection, try again later');
  }finally{
   try{fs.unlinkSync(tmpIn)}catch{}
   try{fs.unlinkSync(tmpOut)}catch{}
  }
 }
};
