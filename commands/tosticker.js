const {downloadContentFromMessage}=require('@whiskeysockets/baileys');
const fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto');
const {execFile}=require('child_process');
const sharp=require('sharp');
let ffmpegPath='ffmpeg';
try{ffmpegPath=require('ffmpeg-static')||'ffmpeg'}catch{}

module.exports={
 name:'tosticker',
 alias:['tostick','sticker','s'],
 category:'tools',
 desc:'Convert image/video to sticker',
 async execute({sock,from,m,reply}){
  const id=crypto.randomBytes(6).toString('hex');
  const tmpIn=path.join(os.tmpdir(),`licco-${id}.mp4`);
  const tmpOut=path.join(os.tmpdir(),`licco-${id}.webp`);
  try{
   const quoted=m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
   const imgMsg=quoted?.imageMessage||m.message?.imageMessage;
   const vidMsg=quoted?.videoMessage||m.message?.videoMessage;
   if(!imgMsg&&!vidMsg)return reply('❌ Send / reply to image or short video with `.s`');
   await reply('🔄 Making sticker...');
   let stickerBuffer;
   if(imgMsg){
    const stream=await downloadContentFromMessage(imgMsg,'image');
    let buffer=Buffer.from([]);
    for await(const chunk of stream)buffer=Buffer.concat([buffer,chunk]);
    stickerBuffer=await sharp(buffer)
     .rotate()
     .resize(512,512,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}})
     .webp({quality:80})
     .toBuffer();
   }else{
    const stream=await downloadContentFromMessage(vidMsg,'video');
    let buffer=Buffer.from([]);
    for await(const chunk of stream)buffer=Buffer.concat([buffer,chunk]);
    fs.writeFileSync(tmpIn,buffer);
    await new Promise((resolve,reject)=>{
     execFile(ffmpegPath,[
      '-y','-t','6','-i',tmpIn,
      '-vf','scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=15',
      '-c:v','libwebp_anim','-loop','0','-an','-vsync','0',tmpOut
     ],{timeout:60000},err=>err?reject(err):resolve());
    });
    stickerBuffer=fs.readFileSync(tmpOut);
   }
   await sock.sendMessage(from,{sticker:stickerBuffer},{quoted:m});
  }catch(e){
   console.log('tosticker error:',e.message);
   await reply('Weak connection, try again later');
  }finally{
   try{fs.unlinkSync(tmpIn)}catch{}
   try{fs.unlinkSync(tmpOut)}catch{}
  }
 }
};
