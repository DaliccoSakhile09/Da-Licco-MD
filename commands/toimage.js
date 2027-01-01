const {downloadContentFromMessage}=require('@whiskeysockets/baileys');
const sharp=require('sharp');

module.exports={
 name:'toimage',
 alias:['toimg'],
 category:'tools',
 desc:'Convert sticker to image',
 async execute({sock,from,m,reply}){
  try{
   const quoted=m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
   const stickerMsg=quoted?.stickerMessage||m.message?.stickerMessage;
   if(!stickerMsg)return reply('❌ Reply to a sticker with `.toimage`');
   await reply('🔄 Converting sticker to image...');
   const stream=await downloadContentFromMessage(stickerMsg,'sticker');
   let buffer=Buffer.from([]);
   for await(const chunk of stream)buffer=Buffer.concat([buffer,chunk]);
   const imageBuffer=await sharp(buffer,{page:0})
    .png()
    .toBuffer();
   await sock.sendMessage(from,{
    image:imageBuffer,
    mimetype:'image/png',
    caption:'╭─「 DA-LICCO MD 👑 」\n│ 🖼️ *STICKER TO IMAGE*\n╰────────────────\n> Powered by Da Licco Sakhile'
   },{quoted:m});
  }catch(e){
   console.log('toimage error:',e.message);
   await reply('Weak connection, try again later');
  }
 }
};
