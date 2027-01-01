const sharp=require('sharp');

function addExif(webp,pack,author){
 const json=JSON.stringify({
  'sticker-pack-id':'da-licco-md-'+Date.now(),
  'sticker-pack-name':pack,
  'sticker-pack-publisher':author,
  'emojis':['👑']
 });
 const exifHeader=Buffer.from([0x49,0x49,0x2A,0x00,0x08,0x00,0x00,0x00,0x01,0x00,0x41,0x57,0x07,0x00,0x00,0x00,0x00,0x00,0x16,0x00,0x00,0x00]);
 const jsonBuffer=Buffer.from(json,'utf8');
 exifHeader.writeUInt32LE(jsonBuffer.length,14);
 const exif=Buffer.concat([exifHeader,jsonBuffer]);
 const chunkHeader=Buffer.alloc(8);
 chunkHeader.write('EXIF',0,'ascii');
 chunkHeader.writeUInt32LE(exif.length,4);
 const chunk=Buffer.concat([chunkHeader,exif,exif.length%2?Buffer.from([0]):Buffer.alloc(0)]);
 const out=Buffer.concat([webp,chunk]);
 if(out.toString('ascii',12,16)==='VP8X')out[20]|=0x08;
 out.writeUInt32LE(out.length-8,4);
 return out;
}

module.exports={
 name:'take',
 alias:['steal','takeover'],
 category:'tools',
 desc:'Take sticker pack',
 async execute({sock,from,m,reply,args,downloadContentFromMessage}){
  try{
   const quoted=m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
   const stickerMsg=quoted?.stickerMessage||m.message?.stickerMessage;
   if(!stickerMsg)return reply('❌ Reply to sticker with `.take Pack | Author`');
   const input=args.slice(1).join(' ');
   const [packRaw,authorRaw]=input.split('|').map(x=>x?.trim());
   const pack=packRaw||'DA-LICCO MD 👑';
   const author=authorRaw||'Da Licco Sakhile';
   const stream=await downloadContentFromMessage(stickerMsg,'sticker');
   let buffer=Buffer.from([]);
   for await(const chunk of stream)buffer=Buffer.concat([buffer,chunk]);
   const webp=await sharp(buffer,{animated:true})
    .resize(512,512,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}})
    .webp({quality:80,loop:0})
    .toBuffer();
   await sock.sendMessage(from,{sticker:addExif(webp,pack,author)},{quoted:m});
  }catch(e){
   console.log('take error:',e.message);
   await reply('Weak connection, try again later');
  }
 }
};
