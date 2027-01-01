const axios=require('axios');
const sharp=require('sharp');

module.exports={
 name:'attp',
 alias:['ttp'],
 category:'tools',
 desc:'Text to animated sticker',
 async execute({sock,from,m,reply,args}){
  const text=args.slice(1).join(' ');
  if(!text)return reply('🎨 .attp Da Licco');
  if(text.length>50)return reply('❌ Max 50 characters');
  await reply('🔄 Making attp...');
  const apis=[
   `https://api.davidcyriltech.my.id/tools/attp?text=${encodeURIComponent(text)}`,
   `https://api.siputzx.my.id/api/m/attp?text=${encodeURIComponent(text)}`,
   `https://api.agatz.xyz/api/attp?message=${encodeURIComponent(text)}`
  ];
  for(const url of apis){
   try{
    const r=await axios.get(url,{responseType:'arraybuffer',timeout:30000,headers:{'User-Agent':'Mozilla/5.0'}});
    const buffer=Buffer.from(r.data);
    if(buffer.length<100)continue;
    const stickerBuffer=await sharp(buffer,{animated:true})
     .resize(512,512,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}})
     .webp({quality:80,loop:0})
     .toBuffer();
    await sock.sendMessage(from,{sticker:stickerBuffer},{quoted:m});
    return;
   }catch(e){console.log('attp api fail:',url.split('/')[2],e.message)}
  }
  await reply('Weak connection, try again later');
 }
};
