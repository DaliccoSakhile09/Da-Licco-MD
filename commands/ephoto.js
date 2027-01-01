const axios=require('axios');

const URLS={
 king:'https://en.ephoto360.com/create-a-3d-royal-crown-text-effect-683.html',
 neon:'https://en.ephoto360.com/create-neon-text-effects-online-777.html',
 glow:'https://en.ephoto360.com/create-glowing-text-effects-online-706.html',
 fire:'https://en.ephoto360.com/create-fire-text-effects-online-707.html',
 gold:'https://en.ephoto360.com/modern-gold-4-213.html',
 matrix:'https://en.ephoto360.com/matrix-text-effect-154.html',
 devil:'https://en.ephoto360.com/create-devil-text-effect-online-720.html',
 angel:'https://en.ephoto360.com/create-angel-text-effect-online-719.html',
 blood:'https://en.ephoto360.com/blood-text-effect-71.html',
 ice:'https://en.ephoto360.com/ice-text-effect-187.html',
 galaxy:'https://en.ephoto360.com/create-galaxy-text-effects-online-709.html',
 space:'https://en.ephoto360.com/create-space-text-effects-online-708.html',
 joker:'https://en.ephoto360.com/create-joker-text-effect-online-722.html',
 comic:'https://en.ephoto360.com/create-a-cartoon-style-graffiti-text-effect-online-668.html',
 dragon:'https://en.ephoto360.com/create-dragon-ball-style-text-effects-online-809.html',
 glitch:'https://en.ephoto360.com/create-digital-glitch-text-effects-online-767.html',
 glass:'https://en.ephoto360.com/write-text-on-wet-glass-online-589.html',
 naruto:'https://en.ephoto360.com/naruto-shippuden-logo-style-text-effect-online-808.html',
 love:'https://en.ephoto360.com/create-love-text-effects-online-710.html',
 rose:'https://en.ephoto360.com/create-rose-text-effects-online-711.html',
 queen:'https://en.ephoto360.com/create-queen-text-effects-online-712.html',
 water:'https://en.ephoto360.com/create-water-effect-text-online-295.html',
 hacker:'https://en.ephoto360.com/create-anonymous-hacker-avatars-cyan-neon-677.html',
 birthday:'https://en.ephoto360.com/create-birthday-text-effects-online-713.html',
 butterfly:'https://en.ephoto360.com/create-butterfly-text-effects-online-714.html',
 luxury:'https://en.ephoto360.com/create-luxury-text-effects-online-715.html',
 ephoto:'https://en.ephoto360.com/create-3d-text-effects-online-705.html'
};

// bg, main, second, glow
const STYLES={
 king:['#120a00','#ffd700','#7a5200','#ffcc00'],
 queen:['#1a001a','#ff9ff3','#6a1b6a','#ff9ff3'],
 neon:['#02020a','#00ffff','#3a0a4a','#00ffff'],
 glow:['#050505','#ffffff','#004a5a','#00e5ff'],
 fire:['#160300','#ffcc00','#7a1400','#ff6600'],
 gold:['#140e00','#fff2a8','#7a5c00','#ffcc00'],
 luxury:['#0d0d0d','#f5d76e','#5a4300','#f5d76e'],
 matrix:['#000a00','#00ff41','#003d0a','#00ff41'],
 hacker:['#000a0a','#00ffff','#004d33','#00ffff'],
 devil:['#120000','#ff2222','#4d0000','#ff0000'],
 blood:['#0d0000','#ff0000','#3d0000','#ff2222'],
 angel:['#0a1020','#ffffff','#335577','#a8d8ff'],
 ice:['#00141f','#c8f4ff','#004d73','#7ee7ff'],
 water:['#001a2b','#7ee7ff','#003d7a','#00c8ff'],
 glass:['#101820','#ffffff','#335566','#9fd8ff'],
 galaxy:['#07001f','#e0aaff','#3a147a','#c77dff'],
 space:['#000010','#a8d8ff','#23235a','#8ecbff'],
 joker:['#0d001a','#9dff00','#3a147a','#9dff00'],
 comic:['#101010','#ffe600','#7a103d','#ffe600'],
 dragon:['#160800','#ffb300','#7a2600','#ff9800'],
 naruto:['#160a00','#ffb74d','#7a3300','#ff9800'],
 glitch:['#000000','#ffffff','#004d4d','#ff004c'],
 love:['#1f0011','#ff8fb8','#7a0030','#ff4d8d'],
 rose:['#16000d','#ffb3c8','#6a0f33','#ff6b9d'],
 birthday:['#120024','#ffe600','#7a103d','#ffea00'],
 butterfly:['#0d0021','#f8bbff','#3a1a7a','#e1aaff'],
 ephoto:['#050510','#00ffff','#3a0a4a','#00ffff']
};

async function localGlow(text,style){
 const Jimp=require('jimp');
 const [bg,main,second,glow]=STYLES[style]||STYLES.ephoto;
 const hex=c=>parseInt(c.replace('#','')+'ff',16);
 const img=new Jimp(1024,512,hex(bg));
 for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
  const d=Math.hypot(x-512,y-256)/620;
  if(d<1&&(x+y)%3===0)img.setPixelColor(hex(second),x,y);
 }
 for(let i=0;i<90;i++){
  const x=(i*173)%1024,y=(i*97)%512,r=1+(i%4);
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
   const px=x+dx,py=y+dy;
   if(px>=0&&px<1024&&py>=0&&py<512)img.setPixelColor(hex(glow),px,py);
  }
 }
 for(let x=28;x<996;x++)for(let t=0;t<5;t++){
  img.setPixelColor(hex(glow),x,28+t);
  img.setPixelColor(hex(glow),x,484-t);
 }
 for(let y=28;y<484;y++)for(let t=0;t<5;t++){
  img.setPixelColor(hex(glow),28+t,y);
  img.setPixelColor(hex(glow),996-t,y);
 }
 const clean=text.replace(/[^\x20-\x7E]/g,'').trim()||'DA LICCO';
 const font=await Jimp.loadFont(clean.length>10?Jimp.FONT_SANS_64_WHITE:Jimp.FONT_SANS_128_WHITE);
 const small=await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
 const title=style.toUpperCase();
 img.print(small,(1024-Jimp.measureText(small,title))/2,110,title);
 img.print(font,Math.max(40,(1024-Jimp.measureText(font,clean))/2),205,clean);
 img.print(small,(1024-Jimp.measureText(small,'DA-LICCO MD'))/2,400,'DA-LICCO MD');
 return img.getBufferAsync(Jimp.MIME_PNG);
}

function isImage(buffer){
 if(!Buffer.isBuffer(buffer)||buffer.length<1000)return false;
 const head=buffer.subarray(0,12).toString('hex');
 return head.startsWith('89504e47')||head.startsWith('ffd8ff')||
        head.startsWith('47494638')||head.includes('57454250');
}

async function apiEphoto(cmd,text){
 const mumaker=require('mumaker');
 const result=await Promise.race([
  mumaker.ephoto(URLS[cmd]||URLS.ephoto,text),
  new Promise((_,reject)=>setTimeout(()=>reject(new Error('Ephoto API timeout')),25000))
 ]);
 let image=result?.image||result?.url||result;
 if(typeof image==='string'&&image.startsWith('http')){
  const {data}=await axios.get(image,{responseType:'arraybuffer',timeout:20000});
  image=Buffer.from(data);
 }
 if(!isImage(image))throw new Error('Ephoto API returned invalid image');
 return image;
}

module.exports={
 name:'ephoto',
 alias:Object.keys(URLS).filter(n=>n!=='ephoto'),
 category:'ephoto',
 desc:'Create glowing text designs',
 async execute({sock,from,m,reply,body,command,args}){
  const cmd=(command||'ephoto').toLowerCase();
  const text=(args?args.slice(1).join(' '):String(body||'').trim().split(/\s+/).slice(1).join(' ')).trim().slice(0,25);
  if(!text)return reply(`❌ Usage: .${cmd} Da Licco`);
  let image;
  try{
   image=await apiEphoto(cmd,text);
  }catch(error){
   console.log('Ephoto API failed, using local:',error.message);
   try{image=await localGlow(text,cmd)}
   catch(localError){
    console.log('Local ephoto failed:',localError.message);
    return reply('Weak connection, try again later');
   }
  }
  await sock.sendMessage(from,{
   image,
   caption:`╭─「 DA-LICCO MD 👑 」\n│ ✨ *EPHOTO ${cmd.toUpperCase()}*\n│ Text: ${text}\n╰────────────────\n> Powered by DA-LICCO MD`
  },{quoted:m});
 }
};
