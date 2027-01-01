const axios=require('axios');
function isImage(b){
 if(!Buffer.isBuffer(b)||b.length<5000)return false;
 const h=b.subarray(0,12).toString('hex');
 return h.startsWith('89504e47')||h.startsWith('ffd8ff')||h.includes('57454250');
}
module.exports={
 name:'draw',
 alias:['imagine','img','generate'],
 category:'ai',
 desc:'AI image',
 async execute({sock,from,m,reply,args,command}){
  const prompt=args.slice(1).join(' ').trim().slice(0,300);
  if(!prompt)return reply(`❌ Usage: .${command} a lion in Richards Bay`);
  for(let attempt=1;attempt<=2;attempt++){
   try{
    const seed=Math.floor(Math.random()*9999999);
    const url=`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt+', high quality, detailed, vibrant, sharp')}?width=1024&height=1024&seed=${seed}&model=flux&nologo=true`;
    const res=await axios.get(url,{responseType:'arraybuffer',timeout:60000});
    const buffer=Buffer.from(res.data);
    if(!isImage(buffer))throw new Error('Invalid image');
    await sock.sendMessage(from,{
     image:buffer,
     caption:`╭─「 DA-LICCO MD 👑 」\n│ 🎨 *DA-LICCO AI*\n│ Prompt: ${prompt}\n╰────────────────\n> Powered by DA-LICCO MD`
    },{quoted:m});
    return;
   }catch(e){
    console.log(`draw attempt ${attempt}:`,e.response?.status||e.message);
    if(attempt===1)await new Promise(r=>setTimeout(r,2000));
   }
  }
  await reply('Weak connection, try again later');
 }
};
