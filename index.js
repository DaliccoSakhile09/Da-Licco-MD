if(!global.crypto)global.crypto=require('crypto').webcrypto;
const express=require('express'),fs=require('fs-extra'),path=require('path'),pino=require('pino'),axios=require('axios');
const{default:makeWASocket,useMultiFileAuthState,DisconnectReason,Browsers,fetchLatestBaileysVersion,downloadContentFromMessage,proto,generateWAMessageFromContent}=require('@whiskeysockets/baileys');
const app=express();app.use(express.json());app.use(express.static('public'));
const PORT=process.env.PORT||3000,OWNER=process.env.OWNER_NUMBER||"27786436908",SITE="https://da-licco-md.up.railway.app";
const BOT_IMAGE_PATH=path.join(__dirname,'IMG-20261116-WA0069.jpg'),SESSION_DIR=process.env.SESSION_DIR||path.join(__dirname,'sessions');
const CHANNEL_CODES=["0029VbEGWN1DTkJw4i7ry919","0029VbDoScZ23n3k4WE6mz2D"];
const sessions=new Map(),reconnecting=new Set(),linkWarns=new Map(),deletedCache=new Map(),followTry=new Map();
global.pendingPair=global.pendingPair||new Set();global.sleepingBots=global.sleepingBots||new Set();global.aiMemory=global.aiMemory||new Map();
const DEFAULT_SETTINGS={antilink:false,antilinkAction:'warn',antidelete:false,antistatus:false,autoviewstatus:false,autoreact:false,antibot:false,autoread:false,alwaysonline:false,anticrash:true,antigcban:true};
function loadSettingsFile(){try{return{...DEFAULT_SETTINGS,...JSON.parse(fs.readFileSync(path.join(__dirname,'settings.json'),'utf8'))}}catch{try{fs.writeFileSync(path.join(__dirname,'settings.json'),JSON.stringify(DEFAULT_SETTINGS,null,2))}catch{}return{...DEFAULT_SETTINGS}}}
let settings=loadSettingsFile();const saveSettingsFile=()=>{try{fs.writeFileSync(path.join(__dirname,'settings.json'),JSON.stringify(settings,null,2))}catch{}};
global.antiCrash=true;global.welcomeGroups=global.welcomeGroups||new Set();global.goodbyeGroups=global.goodbyeGroups||new Set();global.msgCache=global.msgCache||new Map();global.gcbanTracker=global.gcbanTracker||new Map();
const loadJson=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,f)))}catch{return d}},saveJson=(f,d)=>{try{fs.writeFileSync(path.join(__dirname,f),JSON.stringify(d,null,2))}catch{}};
async function dl(msg,type){const s=await downloadContentFromMessage(msg,type);let b=Buffer.from([]);for await(const c of s)b=Buffer.concat([b,c]);return b}
async function askAI(prompt){
 const q=encodeURIComponent(prompt);
 const apis=[
  [`https://text.pollinations.ai/${q}?model=openai`,r=>r.data],
  [`https://text.pollinations.ai/${q}?model=mistral`,r=>r.data],
  [`https://text.pollinations.ai/${q}?model=llama`,r=>r.data],
  [`https://api.siputzx.my.id/api/ai/gpt3?content=${q}`,r=>r.data?.data],
  [`https://api.ryzendesu.vip/api/ai/chatgpt?text=${q}`,r=>r.data?.result||r.data?.answer],
  [`https://api.agatz.xyz/api/chatgpt?message=${q}`,r=>r.data?.data?.result||r.data?.result],
  [`https://api.dreaded.site/api/chatgpt?text=${q}`,r=>r.data?.result?.prompt||r.data?.result],
  [`https://widipe.com/prompt/gpt?prompt=${q}`,r=>r.data?.result],
  [`https://api.shizo.top/ai/gpt?apikey=shizo&query=${q}`,r=>r.data?.msg||r.data?.result],
  [`https://api.giftedtech.web.id/api/ai/gpt4?apikey=gifted&query=${q}`,r=>r.data?.result],
  [`https://api.nexoracle.com/ai/gpt-4?apikey=free_key@maher_apis&prompt=${q}`,r=>r.data?.result],
  [`https://api.kastg.xyz/api/ai/chatgptV4?prompt=${q}`,r=>r.data?.result?.[0]?.response||r.data?.result],
 ];
 for(const [url,get] of apis){try{
  const r=await axios.get(url,{timeout:12000,headers:{'User-Agent':'Mozilla/5.0'}});
  let ans=get(r);if(ans&&typeof ans==='object')ans=ans.response||ans.answer||ans.text||JSON.stringify(ans);
  ans=String(ans||'').trim();
  if(ans.length>2&&!/error|failed|invalid|api key/i.test(ans.slice(0,80)))return ans.slice(0,3500);
 }catch(e){console.log('AI API fail:',url.split('/')[2],e.response?.status||e.message)}}
 return null;
}
async function askSearch(q){
 const e=encodeURIComponent(q);
 const apis=[
  [`https://api.duckduckgo.com/?q=${e}&format=json&no_html=1`,r=>r.data?.AbstractText||r.data?.RelatedTopics?.find(x=>x.Text)?.Text],
  [`https://en.wikipedia.org/api/rest_v1/page/summary/${e}`,r=>r.data?.extract],
  [`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${e}&format=json`,r=>r.data?.query?.search?.[0]?.snippet?.replace(/<[^>]+>/g,'')],
  [`https://searx.be/search?q=${e}&format=json`,r=>r.data?.results?.slice(0,3).map(x=>`*${x.title}*\n${x.content||''}\n${x.url}`).join('\n\n')],
  [`https://search.bus-hit.me/search?q=${e}&format=json`,r=>r.data?.results?.slice(0,3).map(x=>`*${x.title}*\n${x.content||''}\n${x.url}`).join('\n\n')],
  [`https://www.bing.com/search?q=${e}&format=rss`,r=>{const m=String(r.data).match(/<item>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<link>(.*?)<\/link>[\s\S]*?<description>(.*?)<\/description>/i);return m?`*${m[1]}*\n${m[3]}\n${m[2]}`:null}],
  [`https://news.google.com/rss/search?q=${e}&hl=en-ZA&gl=ZA&ceid=ZA:en`,r=>[...String(r.data).matchAll(/<item>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<link>(.*?)<\/link>/gi)].slice(0,3).map(x=>`*${x[1]}*\n${x[2]}`).join('\n\n')],
  [`https://api.siputzx.my.id/api/s/google?query=${e}`,r=>r.data?.data?.slice?.(0,3).map(x=>`*${x.title}*\n${x.description||''}\n${x.url||x.link}`).join('\n\n')],
  [`https://api.ryzendesu.vip/api/search/google?query=${e}`,r=>(r.data?.result||r.data?.data)?.slice?.(0,3).map(x=>`*${x.title}*\n${x.description||''}\n${x.url||x.link}`).join('\n\n')],
  [`https://api.agatz.xyz/api/google?message=${e}`,r=>r.data?.data?.result||r.data?.result],
 ];
 for(const [url,get] of apis){try{
  const r=await axios.get(url,{timeout:10000,headers:{'User-Agent':'Mozilla/5.0'}});
  let ans=get(r);if(ans&&typeof ans==='object')ans=JSON.stringify(ans);
  ans=String(ans||'').replace(/&amp;/g,'&').trim();
  if(ans.length>10)return ans.slice(0,3000);
 }catch(e){console.log('Search API fail:',url.split('/')[2],e.response?.status||e.message)}}
 return null;
}
async function autoFollowChannels(sock,number,force=false){
 const now=Date.now();if(!force&&now-(followTry.get(number)||0)<5*60*1000)return;followTry.set(number,now);
 let done=loadJson('followed.json',{});done[number]=done[number]||[];
 for(const code of CHANNEL_CODES){if(done[number].includes(code))continue;
  try{const meta=await sock.newsletterMetadata("invite",code),jid=meta?.id||meta?.newsletter?.id;
   console.log(`📢 Channel ${meta?.name||code} -> ${jid}`);if(!jid)continue;
   await sock.newsletterFollow(jid);done[number].push(code);saveJson('followed.json',done);
   console.log(`✅ ${number} auto-followed ${jid}`);
  }catch(e){console.log(`❌ Auto-follow ${number} ${code}:`,e.message)}}
 if(done[number].length<CHANNEL_CODES.length)setTimeout(()=>{const s=sessions.get(number);if(s)autoFollowChannels(s,number,true)},5*60*1000);
}
const commands=new Map(),cmdDir=path.join(__dirname,'commands');
if(fs.existsSync(cmdDir))for(const file of fs.readdirSync(cmdDir).filter(f=>f.endsWith('.js')&&f!=='ephoto-scraper.js')){try{const cmd=require(path.join(cmdDir,file));if(cmd.name){commands.set(cmd.name,cmd);(cmd.alias||cmd.aliases||[]).forEach(a=>commands.set(a,cmd));console.log('✅ Loaded:',cmd.name)}}catch(e){console.log('❌',file,e.message)}}
const MENU=`╭━━━━━━━━━━━━━━━━╮
┃  🤖 𝗗𝗔-𝗟𝗜𝗖𝗖𝗢 𝗠𝗗  ┃
╰━━━━━━━━━━━━━━━━╯

┌─ 𝗕𝗼𝘁 𝗜𝗻𝗳𝗼 ─┐
│ 👤 𝗢𝘄𝗻𝗲𝗿 : 𝗗𝗮 𝗟𝗶𝗰𝗰𝗼 𝗦𝗮𝗸𝗵𝗶𝗹𝗲
│ 🆔 𝗧𝗮𝗴 : 𝗱𝗮𝗹𝗶𝗰𝗰𝗼_𝘀𝗮𝗸𝗵𝗶𝗹𝗲𝟭
│ 💻 𝗣𝗹𝗮𝘁𝗳𝗼𝗿𝗺 : 𝗟𝗶𝗻𝘂𝘅
│ ⚙️ 𝗠𝗼𝗱𝗲 : 𝗣𝘂𝗯𝗹𝗶𝗰
│ 📦 𝗩𝗲𝗿𝘀𝗶𝗼𝗻 : 𝘃𝟮.𝟬.𝟬
└────────────┘

╭─ 📂 𝗖𝗔𝗧𝗘𝗚𝗢𝗥𝗜𝗘𝗦 ──╮
│ .𝗹𝗶𝗳𝗲 .𝘁𝗼𝗼𝗹𝘀 .𝗴𝗮𝗺𝗲𝘀
│ .𝘀𝗮 .𝗴𝗿𝗼𝘂𝗽 .𝗱𝗼𝘄𝗻𝗹𝗼𝗮𝗱
│ .𝗲𝗽𝗵𝗼𝘁𝗼 .𝘀𝗲𝗮𝗿𝗰𝗵 .𝗹𝗶𝗰𝗰𝗼
╰─────────────╯

╭─ ✨ 𝗔𝗜 ──╮
│ .𝗹𝗶𝗰𝗰𝗼 .𝗰𝗵𝗮𝘁𝗯𝗼𝘁 .𝗴𝗿𝗮𝗺𝗺𝗮𝗿
│ .𝗺𝗼𝗱𝗲 .𝗶𝗺𝗮𝗴𝗶𝗻𝗲 .𝗻𝗲𝘄𝘀
│ .𝗽𝗮𝗶𝗿 𝟮𝟳... - 𝗣𝗮𝗶𝗿 𝗕𝗼𝘁 🌍
╰──────────╯

╭─ 👑 𝗢𝗪𝗡𝗘𝗥 ──╮
│ .𝘃𝘃 .𝘃𝘃𝟮 .𝗱𝗲𝗹𝘀𝘁𝗮𝘁𝘂𝘀
│ .𝗮𝗻𝘁𝗶𝗹𝗶𝗻𝗸 .𝗮𝗻𝘁𝗶𝗱𝗲𝗹𝗲𝘁𝗲
│ .𝗮𝗻𝘁𝗶𝘀𝘁𝗮𝘁𝘂𝘀 .𝗮𝘂𝘁𝗼𝗿𝗲𝗮𝗰𝘁
│ .𝗮𝘂𝘁𝗼𝘃𝗶𝗲𝘄𝘀𝘁𝗮𝘁𝘂𝘀 .𝗮𝘂𝘁𝗼𝗿𝗲𝗮𝗱
│ .𝗮𝗹𝘄𝗮𝘆𝘀𝗼𝗻𝗹𝗶𝗻𝗲 .𝗯𝗹𝗼𝗰𝗸 .𝘂𝗻𝗯𝗹𝗼𝗰𝗸
│ .𝗱𝗲𝗹 .𝗹𝗲𝗮𝘃𝗲 .𝗽𝗶𝗻𝗴
│ .𝗮𝗹𝗶𝘃𝗲 .𝘂𝗽𝘁𝗶𝗺𝗲 .𝗺𝗲𝗻𝘂
│ .𝗼𝘄𝗻𝗲𝗿 .𝗯𝗼𝘁𝗶𝗺𝗮𝗴𝗲 .𝗿𝗲𝗽𝗼
│ .𝗺𝘆𝗶𝗱 .𝗮𝗻𝘁𝗶𝗰𝗿𝗮𝘀𝗵 .𝗶𝗻𝗳𝗼
│ .𝘀𝘂𝗱𝗼 .𝗹𝗶𝘀𝘁𝘀𝘂𝗱𝗼 .𝗱𝗲𝗹𝘀𝘂𝗱𝗼
│ .𝘀𝗹𝗲𝗲𝗽 .𝘄𝗮𝗸𝗲
╰─────────────╯

╭─ 🎭 𝗚𝗔𝗠𝗘 ──╮
│ .𝗵𝗲𝗶𝘀𝘁 .𝗯𝗮𝗹 .𝗱𝗮𝗶𝗹𝘆
│ .𝗵𝗮𝘂𝗹 .𝘁𝗮𝘅𝗶 .𝘀𝗹𝗼𝘁𝘀
│ .𝗿𝗼𝗮𝘀𝘁
╰──────────╯

╭─ 💛 𝗟𝗜𝗙𝗘 ──╮
│ .𝗮𝗱𝘃𝗶𝗰𝗲 .𝗾𝘂𝗼𝘁𝗲 .𝗷𝗼𝗸𝗲
│ .𝗳𝗹𝗶𝗿𝘁 .𝗳𝗮𝗰𝘁 .𝗺𝗼𝘁𝗶𝘃𝗮𝘁𝗶𝗼𝗻
│ .𝗯𝗶𝗯𝗹𝗲 .𝘃𝗲𝗿𝘀𝗲
╰──────────╯

╭─ 🇿🇦 𝗦𝗔 ──╮
│ .𝗹𝗼𝗮𝗱𝘀𝗵𝗲𝗱𝗱𝗶𝗻𝗴 .𝗻𝗲𝘄𝘀
╰──────────╯

╭─ 📥 𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗 ──╮
│ .𝗽𝗹𝗮𝘆 .𝘀𝗼𝗻𝗴 .𝘁𝗶𝗸𝘁𝗼𝗸
│ .𝗶𝗴 .𝗳𝗯
╰────────────────╯

╭─ 👥 𝗚𝗥𝗢𝗨𝗣 ──╮
│ .𝘁𝗮𝗴𝗮𝗹𝗹 .𝘁𝗮𝗴𝗮𝗱𝗺𝗶𝗻𝘀 .𝗸𝗶𝗰𝗸
│ .𝘄𝗲𝗹𝗰𝗼𝗺𝗲 .𝗴𝗼𝗼𝗱𝗯𝘆𝗲 .𝗮𝗰𝗰𝗲𝗽𝘁𝗮𝗹𝗹
│ .𝗿𝗲𝗷𝗲𝗰𝘁𝗮𝗹𝗹 .𝗮𝗻𝘁𝗶𝗴𝗰𝗯𝗮𝗻
╰─────────────╯

╭─ 🛠️ 𝗧𝗢𝗢𝗟𝗦 ──╮
│ .𝘀𝘁𝗶𝗰𝗸𝗲𝗿 .𝘁𝗼𝗶𝗺𝗮𝗴𝗲 .𝘀
│ .𝘁𝗼𝘃 .𝘀𝗮𝘃𝗲 .𝗾𝗿𝗰𝗼𝗱𝗲
│ .𝘄𝗲𝗮𝘁𝗵𝗲𝗿 .𝘁𝘁𝘀 .𝗷𝗶𝗱
│ .𝗴𝗲𝘁𝗽𝗽 .𝘁𝗼𝘂𝗿𝗹 .𝘁𝗮𝗸𝗲
│ .𝗮𝘁𝘁𝗽 .𝘁𝗼𝗱𝗼 .𝗻𝗼𝘁𝗲
│ .𝗰𝘂𝗿𝗿𝗲𝗻𝗰𝘆 .𝗰𝗮𝗹𝗰 .𝗱𝗲𝗳𝗶𝗻𝗲
│ .𝗳𝗮𝗻𝗰𝘆 .𝘁𝗼𝗽𝗱𝗳 .𝗾𝗿
│ .𝘀𝗵𝗼𝗿𝘁𝗹𝗶𝗻𝗸 .𝗱𝗶𝗰𝘁𝗶𝗼𝗻𝗮𝗿𝘆
╰─────────────╯

╭─ 🎨 𝗘𝗣𝗛𝗢𝗧𝗢 ──╮
│ .𝗻𝗲𝗼𝗻 .𝗰𝗼𝗺𝗶𝗰 .𝗴𝗹𝗶𝘁𝗰𝗵
│ .𝗴𝗹𝗮𝘀𝘀 .𝗹𝗼𝘃𝗲 .𝗴𝗼𝗹𝗱
│ .𝗴𝗮𝗹𝗮𝘅𝘆 .𝗳𝗶𝗿𝗲 .𝗸𝗶𝗻𝗴
╰──────────╯

╭─🔍 𝗦𝗘𝗔𝗥𝗖𝗛 ──╮
│ .𝗺𝗼𝘃𝗶𝗲 .𝗹𝘆𝗿𝗶𝗰𝘀 .𝗴𝗼𝗼𝗴𝗹𝗲
│ .𝘀𝗲𝗮𝗿𝗰𝗵
╰──────────╯

>ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪ𝗰𝗰𝗼 👑`;
async function sendConnectToBot(sock,number){
 const caption=`✅ *DA-LICCO MD CONNECTED*\n\n👑 Owner: Da Licco Sakhile\n🤖 Bot: +${number}\n🕒 ${new Date().toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg'})}\n\nType *.menu* / *.ping*\n\n📢 Channels:\nhttps://whatsapp.com/channel/${CHANNEL_CODES[0]}\nhttps://whatsapp.com/channel/${CHANNEL_CODES[1]}`;
 const pn=number+'@s.whatsapp.net',clean=sock.user?.id?sock.user.id.split(':')[0].split('@')[0]+'@s.whatsapp.net':null,lid=sock.user?.lid?sock.user.lid.split(':')[0].split('@')[0]+'@lid':null;
 let mapped=null;try{mapped=await sock.signalRepository?.lidMapping?.getLIDForPN(pn)}catch{}if(mapped)mapped=mapped.split(':')[0].split('@')[0]+'@lid';
 const targets=[...new Set([lid,mapped,clean,pn].filter(Boolean))];
 let content;try{content={image:fs.readFileSync(BOT_IMAGE_PATH),caption}}catch{content={text:caption}}
 for(const j of targets){try{await sock.sendMessage(j,content);return}catch{}}
 for(const j of targets){try{await sock.sendMessage(j,{text:caption});return}catch{}}
}
async function startBot(number){
 if(sessions.has(number))return sessions.get(number);settings=loadSettingsFile();
 const sessionPath=path.join(SESSION_DIR,number);await fs.ensureDir(sessionPath);
 const{state,saveCreds}=await useMultiFileAuthState(sessionPath);
 if(!state.creds.registered)global.pendingPair.add(number);
 let version;try{version=(await fetchLatestBaileysVersion()).version}catch{}
 const sock=makeWASocket({auth:state,version,logger:pino({level:'silent'}),browser:Browsers.windows('Chrome'),printQRInTerminal:false,syncFullHistory:false,markOnlineOnConnect:true});
 sessions.set(number,sock);
 if(!sock.__botfont){sock.__botfont=true;const originalSend=sock.sendMessage.bind(sock);
  sock.sendMessage=async(jid,content,options)=>{const bf=commands.get('botfont');
   if(bf?.transformSafe&&content&&typeof content==='object'){
    content={...content};
    if(typeof content.text==='string')content.text=bf.transformSafe(content.text);
    if(typeof content.caption==='string')content.caption=bf.transformSafe(content.caption);
   }
   return originalSend(jid,content,options)}}
 sock.ev.on('creds.update',saveCreds);
 sock.ev.on('connection.update',u=>{const{connection,lastDisconnect}=u;
  if(connection==='open'){reconnecting.delete(number);console.log(`✅ ${number} ONLINE`);
   if(global.pendingPair.has(number)){global.pendingPair.delete(number);
    setTimeout(()=>sendConnectToBot(sock,number).catch(()=>{}),5000);
    setTimeout(()=>autoFollowChannels(sock,number,true),8000);
   }else setTimeout(()=>autoFollowChannels(sock,number),8000);
  }
  if(connection==='close'){const code=lastDisconnect?.error?.output?.statusCode;sessions.delete(number);
   if(code===DisconnectReason.loggedOut||code===401||code===403){global.pendingPair.delete(number);global.sleepingBots.delete(number);
    let f=loadJson('followed.json',{});delete f[number];saveJson('followed.json',f);fs.remove(sessionPath).catch(()=>{});return}
   if(!sock.authState.creds.registered)return;if(reconnecting.has(number))return;reconnecting.add(number);
   setTimeout(()=>{reconnecting.delete(number);startBot(number).catch(()=>{})},code===515?2000:10000)}});
 sock.ev.on('messages.update',async ups=>{if(!settings.antidelete)return;for(const upd of ups){try{
  if(!(upd.update?.messageStubType===1||upd.update?.message===null))continue;const c=global.msgCache.get(upd.key.id);if(!c)continue;
  await sock.sendMessage(OWNER+'@s.whatsapp.net',{text:`🗑️ *ANTI-DELETE*\n@${c.sender.split('@')[0]}\n${c.text||'(media)'}`,mentions:[c.sender]}).catch(()=>{});
  if(c.buffer&&c.type==='image')await sock.sendMessage(OWNER+'@s.whatsapp.net',{image:c.buffer}).catch(()=>{});
  if(c.buffer&&c.type==='video')await sock.sendMessage(OWNER+'@s.whatsapp.net',{video:c.buffer}).catch(()=>{});
 }catch{}}});
 sock.ev.on('group-participants.update',async({id,participants,action,author})=>{try{
  const botJid=sock.user?.id?.split(':')[0]+'@s.whatsapp.net';
  if(settings.antigcban&&author&&action==='remove'&&!author.includes(OWNER)&&author!==botJid){
   const now=Date.now(),k=author+'|'+id;let t=global.gcbanTracker.get(k)||{count:0,time:now};
   if(now-t.time>10000)t={count:0,time:now};t.count+=participants.length;t.time=now;global.gcbanTracker.set(k,t);
   if(t.count>=2){const meta=await sock.groupMetadata(id).catch(()=>null);
    if(meta?.participants?.find(p=>p.id===botJid)?.admin){await sock.groupParticipantsUpdate(id,[author],'demote').catch(()=>{});await sock.groupParticipantsUpdate(id,[author],'remove').catch(()=>{});return}}}
  const meta=await sock.groupMetadata(id).catch(()=>null);
  for(const p of participants){if(action==='add'&&global.welcomeGroups.has(id))await sock.sendMessage(id,{text:`👋 Welcome @${p.split('@')[0]} to *${meta?.subject||'group'}*!`,mentions:[p]});
   if(action==='remove'&&global.goodbyeGroups.has(id))await sock.sendMessage(id,{text:`👋 Goodbye @${p.split('@')[0]}!`,mentions:[p]})}
 }catch{}});
 sock.ev.on('groups.update',async ups=>{if(!settings.antigcban)return;for(const u of ups){try{
  if(u.announce!==true)continue;const a=u.author||'';if(a.includes(OWNER)||a===sock.user.id)continue;
  await sock.groupSettingUpdate(u.id,'not_announcement').catch(()=>{});
 }catch{}}});
 sock.ev.on('messages.upsert',async({messages})=>{for(let m of messages){try{
  if(m.key.remoteJid==='status@broadcast'){
   if(settings.autoviewstatus)await sock.readMessages([m.key]).catch(()=>{});
   if(settings.autoreact)await sock.sendMessage(m.key.remoteJid,{react:{text:'🔥',key:m.key}}).catch(()=>{});
   if(settings.antistatus&&!m.key.fromMe){try{const o=OWNER+'@s.whatsapp.net',s=m.key.participant||m.key.remoteJid,cap=m.message?.imageMessage?.caption||m.message?.videoMessage?.caption||m.message?.conversation||'';
    if(m.message?.imageMessage)await sock.sendMessage(o,{image:await dl(m.message.imageMessage,'image'),caption:`👀 STATUS @${s.split('@')[0]}\n${cap}`,mentions:[s]}).catch(()=>{});
    else if(m.message?.videoMessage)await sock.sendMessage(o,{video:await dl(m.message.videoMessage,'video'),caption:`👀 STATUS @${s.split('@')[0]}\n${cap}`,mentions:[s]}).catch(()=>{});
    else if(cap)await sock.sendMessage(o,{text:`👀 STATUS @${s.split('@')[0]}\n${cap}`,mentions:[s]}).catch(()=>{})}catch{}}
   continue}
  if(!m.message)continue;
  const text=m.message.conversation||m.message.extendedTextMessage?.text||m.message.imageMessage?.caption||m.message.videoMessage?.caption||'';
  if(settings.antidelete&&m.key.id){try{let buf=null,type=null;
   if(m.message.imageMessage){type='image';buf=await dl(m.message.imageMessage,'image').catch(()=>null)}
   if(m.message.videoMessage){type='video';buf=await dl(m.message.videoMessage,'video').catch(()=>null)}
   global.msgCache.set(m.key.id,{text,sender:m.key.participant||m.key.remoteJid,chat:m.key.remoteJid,type,buffer:buf});
   if(global.msgCache.size>100)global.msgCache.delete(global.msgCache.keys().next().value);
   deletedCache.set(m.key.id,m);if(deletedCache.size>1000)deletedCache.delete(deletedCache.keys().next().value)}catch{}}
  if(m.message?.protocolMessage?.type===0&&settings.antidelete){const o=deletedCache.get(m.message.protocolMessage.key.id);
   if(o)await sock.sendMessage(m.key.remoteJid,{text:`🛡️ *ANTIDELETE*\n${o.message?.conversation||o.message?.extendedTextMessage?.text||'(media)'}`}).catch(()=>{});continue}
  if(settings.anticrash!==false&&(text.length>50000||JSON.stringify(m).length>200000))continue;
  if(m.key.fromMe&&!text.startsWith('.'))continue;
  if(settings.autoread)await sock.readMessages([m.key]).catch(()=>{});
  if(settings.antibot&&m.key.remoteJid.endsWith('@g.us')&&m.key.id.startsWith('BAE5'))await sock.groupParticipantsUpdate(m.key.remoteJid,[m.key.participant],'remove').catch(()=>{});
  const from=m.key.remoteJid,senderId=m.key.participant||m.key.remoteJid;
  const senderNum=String(senderId).split('@')[0].replace(/[^0-9]/g,''),altNum=String(m.key.participantAlt||m.key.remoteJidAlt||'').split('@')[0].replace(/[^0-9]/g,'');
  const isOwner=m.key.fromMe||senderNum.endsWith(OWNER.slice(-9))||altNum.endsWith(OWNER.slice(-9));
  const reply=t=>sock.sendMessage(from,typeof t==='string'?{text:t}:t,{quoted:m});
  const antivvCmd=commands.get('antivv');
  if(antivvCmd?.handle&&await antivvCmd.handle(sock,m).catch(()=>false))continue;
  let isSudo=isOwner;
  try{let sList=loadJson('sudo.json',[]);if(!Array.isArray(sList))sList=[];
   sList=sList.map(x=>String(x).replace(/[^0-9]/g,'')).filter(Boolean);
   if(!sList.some(n=>n.endsWith(OWNER.slice(-9)))){sList.unshift(OWNER);saveJson('sudo.json',sList)}
   if(sList.some(n=>senderNum.endsWith(n.slice(-9))||(altNum&&altNum.endsWith(n.slice(-9)))))isSudo=true;
   const md=loadJson('mode.json',{mode:'public'});
   const lowText=text.trim().toLowerCase();
   if(md.mode==='private'&&!isSudo&&!['.menu','.ping','.owner','.alive'].includes(lowText)&&!lowText.startsWith('.pair')&&!lowText.startsWith('.antivv'))continue;
  }catch(e){console.log('sudo',e.message)}
  if(text.startsWith('.'))autoFollowChannels(sock,number).catch(()=>{});
  const antistatusCmd=commands.get('antistatus');
  if(antistatusCmd?.check&&from.endsWith('@g.us')&&!isSudo&&!text.startsWith('.')&&await antistatusCmd.check({sock,from,m,sender:senderId,isGroup:true,isOwner:isSudo,realOwner:isOwner,isSudo,body:text,reply,PREFIX:'.'}).catch(()=>false))continue;
  const linkRegex=/(https?:\/\/|www\.|wa\.me\/|chat\.whatsapp\.com\/|whatsapp\.com\/channel\/|t\.me\/|bit\.ly\/|\b[a-z0-9-]+\.(com|net|org|io|me|co|za|xyz|link|site|online)\b)/i;
  if(settings.antilink&&from.endsWith('@g.us')&&!isSudo&&linkRegex.test(text)){
   try{const meta=await sock.groupMetadata(from);
    const botP=meta.participants.find(p=>String(p.id).split('@')[0].replace(/[^0-9]/g,'').endsWith(number.slice(-9))||String(p.phoneNumber||'').replace(/[^0-9]/g,'').endsWith(number.slice(-9)));
    const senderP=meta.participants.find(p=>p.id===senderId);
    if(!senderP?.admin){
     if(!botP?.admin){await reply('⚠️ Link detected, bot not admin');continue}
     await sock.sendMessage(from,{delete:m.key}).catch(()=>{});
     const k=`${from}-${senderId}`,w=(linkWarns.get(k)||0)+1;linkWarns.set(k,w);
     if(settings.antilinkAction==='kick'||w>=2){linkWarns.delete(k);await sock.groupParticipantsUpdate(from,[senderId],'remove').catch(()=>{});await sock.sendMessage(from,{text:`🚫 @${senderNum} kicked for link`,mentions:[senderId]})}
     else await sock.sendMessage(from,{text:`⚠️ @${senderNum} no links! ${w}/2`,mentions:[senderId]});
    }}catch(e){console.log('antilink',e.message)}
   continue}
  if(text.trim().toLowerCase()==='.myid'){await reply(`participant: ${m.key.participant||'none'}\nalt: ${m.key.participantAlt||'none'}\nfrom: ${from}\nisOwner: ${isOwner}\nisSudo: ${isSudo}\nsenderNum: ${senderNum}\naltNum: ${altNum}`);continue}
  const chatbotData=loadJson('chatbot.json',{});
  if(chatbotData[from]&&!text.startsWith('.')&&text&&!m.key.fromMe&&!global.sleepingBots.has(number)){
   const ai=await askAI('You are Licco, sharp SA bro, short reply. User: '+text);
   await reply(ai||'Weak connection, try again later');continue}
  if(!text.startsWith('.'))continue;
  const args=text.slice(1).trim().split(/\s+/),cmd=(args[0]||'').toLowerCase(),arg=args[1]?.toLowerCase();
  if(cmd==='sleep'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}global.sleepingBots.add(number);await reply('😴 Sleeping. .wake');continue}
  if(cmd==='wake'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}global.sleepingBots.delete(number);await reply('☀️ Awake');continue}
  if(global.sleepingBots.has(number))continue;
  if(['sudo','addsudo','delsudo','removesudo','setsudo'].includes(cmd)&&!isOwner){await reply('❌ Only real owner can change sudo');continue}
  await sock.sendMessage(from,{react:{text:{menu:'📜',ping:'🏓',pair:'🔐',paircode:'🔐',licco:'🫈',news:'📰',grammar:'✍️',heist:'🎭',bal:'💰',repo:'💻',owner:'👑'}[cmd]||'🔥',key:m.key}}).catch(()=>{});
  if(cmd==='owner'){
   const caption=`╭─「 DA-LICCO MD 👑 」\n│ 👑 *OWNER*\n│ 👤 Da Licco Sakhile\n│ 🆔 Tag: dalicco_sakhile1\n│ 📱 +${OWNER}\n│ 🌐 ${SITE}\n│ 💻 github.com/DaliccoSakhile09/Da-Licco-MD\n╰────────────────\n> Powered by Da Licco Sakhile`;
   try{await sock.sendMessage(from,{image:fs.readFileSync(BOT_IMAGE_PATH),caption},{quoted:m})}
   catch{await reply(caption)}
   await sock.sendMessage(from,{contacts:{displayName:'Da Licco Sakhile',contacts:[{vcard:`BEGIN:VCARD\nVERSION:3.0\nFN:Da Licco Sakhile\nTEL;type=CELL;type=VOICE;waid=${OWNER}:+${OWNER}\nEND:VCARD`}]}},{quoted:m}).catch(()=>{});
   continue}
  if(cmd==='ownercat'||cmd==='ownermenu'){
   const cat=commands.get('owner');
   if(cat&&cat.execute){try{await cat.execute({sock,from,m,reply,args,arg,command:cmd,body:text,OWNER,isOwner:isSudo,realOwner:isOwner,isSudo,senderId,senderNum,downloadContentFromMessage,commands,MENU,settings,askAI,askSearch})}catch{await reply('Weak connection, try again later')}}
   else await reply('❌ Owner category not found');
   continue}
  if(cmd==='pair'||cmd==='paircode'){
   let pairNum=String(args[1]||'').replace(/[^0-9]/g,'');
   if(!pairNum){await reply(`╭─「 DA-LICCO MD 👑 」\n│ 🔐 *PAIR BOT*\n│ 📱 Usage: .pair 27786436908\n│ 🌍 All countries supported\n│ 🌐 Site:\n│ ${SITE}\n╰────────────────\n> Powered by Da Licco Sakhile`);continue}
   if(pairNum.length<7||pairNum.length>15){await reply(`╭─「 DA-LICCO MD 👑 」\n│ ❌ *WRONG NUMBER*\n│ 📱 Use country code\n│ Example: .pair 27786436908\n╰────────────────\n> Type .pair for help`);continue}
   await reply(`╭─「 DA-LICCO MD 👑 」\n│ ⏳ *GENERATING CODE...*\n│ 📱 +${pairNum}\n│ 🔐 Please wait\n╰────────────────\n> Powered by Da Licco Sakhile`);
   try{let pairSock=sessions.get(pairNum);if(pairSock&&pairSock.ws?.readyState===3){sessions.delete(pairNum);pairSock=null}
    if(!pairSock)pairSock=await startBot(pairNum);
    if(pairSock.authState.creds.registered&&pairSock.user?.id){await reply(`╭─「 DA-LICCO MD 👑 」\n│ ✅ *ALREADY LINKED*\n│ 📱 +${pairNum}\n│ 🟢 Status: Online\n╰────────────────\n> Type .menu to start`);continue}
    await waitForSocketReady(pairSock);await new Promise(r=>setTimeout(r,2000));
    const code=await pairSock.requestPairingCode(pairNum),nice=code?.match(/.{1,4}/g)?.join('-')||code;
    const pairText=`╭─「 DA-LICCO MD 👑 」\n│ 🔐 *PAIRING CODE*\n│ 📱 +${pairNum}\n│ 🔑 Code: *${nice}*\n│ ⏰ Expires: 60 seconds\n│\n│ WhatsApp > Linked Devices\n│ > Link with phone number\n╰────────────────\n> Powered by Da Licco Sakhile`;
    try{
     const msg=generateWAMessageFromContent(from,{
      viewOnceMessage:{message:{interactiveMessage:proto.Message.InteractiveMessage.create({
       body:proto.Message.InteractiveMessage.Body.create({text:pairText}),
       footer:proto.Message.InteractiveMessage.Footer.create({text:'DA-LICCO MD 👑'}),
       nativeFlowMessage:proto.Message.InteractiveMessage.NativeFlowMessage.create({
        buttons:[{name:'cta_copy',buttonParamsJson:JSON.stringify({display_text:'📋 Copy Code',copy_code:nice.replace(/-/g,'')})}]
       })
      })}}
     },{quoted:m});
     await sock.relayMessage(from,msg.message,{messageId:msg.key.id});
    }catch{await reply(pairText)}
   }catch(e){await reply(`╭─「 DA-LICCO MD 👑 」\n│ ❌ *PAIR FAILED*\n│ 📱 +${pairNum}\n│ 🌐 Try site:\n│ ${SITE}\n╰────────────────\n> Powered by Da Licco Sakhile`)}
   continue}
  if(cmd==='mode'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}let md=loadJson('mode.json',{mode:'public'});
   if(arg==='private'||arg==='public'){md.mode=arg;saveJson('mode.json',md)}await reply('Mode: '+md.mode.toUpperCase());continue}
  if(cmd==='licco'){const p=args.slice(1).join(' ');if(!p){await reply('🫈 .licco ask me...');continue}
   const hist=global.aiMemory.get(senderId)||[];
   const ans=await askAI(`You are Licco, Da Licco's AI bro. Sharp, natural, helpful, playful, SA style, 🫈 sometimes. Never say ChatGPT/Pollinations. Owner Da Licco Sakhile. Short unless code.\nPrevious:\n${hist.join('\n')}\nUser: ${p}\nLicco:`);
   if(!ans){await reply('Weak connection, try again later');continue}
   hist.push(`User: ${p}`,`Licco: ${ans}`);global.aiMemory.set(senderId,hist.slice(-10));await reply(ans);continue}
  if(cmd==='clearai'){global.aiMemory.delete(senderId);await reply('🧹 Memory cleared');continue}
  if(cmd==='news'){const feeds={sa:'https://feeds.news24.com/articles/news24/TopStories/rss',world:'https://feeds.bbci.co.uk/news/world/rss.xml',tech:'https://feeds.bbci.co.uk/news/technology/rss.xml',sport:'https://feeds.bbci.co.uk/sport/rss.xml',business:'https://feeds.bbci.co.uk/news/business/rss.xml'};
   const cat=feeds[arg]?arg:'sa';
   try{const r=await axios.get(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feeds[cat])}`,{timeout:20000});
    const items=r.data.items?.slice(0,5);if(!items?.length)throw 0;
    await reply(`📰 *${cat.toUpperCase()}*\n\n`+items.map((n,i)=>`${i+1}. *${n.title}*\n${n.link}`).join('\n\n'));
   }catch{await reply('Weak connection, try again later')}continue}
  if(cmd==='grammar'||cmd==='correct'){
   const p=args.slice(1).join(' ')||m.message.extendedTextMessage?.contextInfo?.quotedMessage?.conversation||m.message.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text;
   if(!p){await reply('✍️ .grammar I is going home');continue}
   const ans=await askAI(`Correct grammar only:\n✅ Corrected: [sentence]\n❌ Wrong: [reason or None]\nSentence: "${p}"`);
   await reply(ans||'Weak connection, try again later');continue}
  let eco=loadJson('economy.json',{});if(!eco[senderId])eco[senderId]={coins:1000};
  const cool=(f,w)=>{let c=loadJson(f,{});if(Date.now()-(c[senderId]||0)<w)return 1;c[senderId]=Date.now();saveJson(f,c);return 0};
  if(['heist','rob','steal'].includes(cmd)){if(cool('heist-cooldown.json',300000)){await reply('⏳ Wait');continue}
   const won=Math.random()<0.45?Math.floor(Math.random()*4500)+500:-Math.floor(Math.random()*800)-200;
   eco[senderId].coins=Math.max(0,eco[senderId].coins+won);saveJson('economy.json',eco);await reply(`🎭 Heist ${won>0?'+':'-'}R${Math.abs(won)}\n💼 R${eco[senderId].coins}`);continue}
  if(['bal','balance','coins','money'].includes(cmd)){await reply(`💰 R${eco[senderId].coins}`);continue}
  if(cmd==='daily'){let d=loadJson('daily.json',{});if(Date.now()-(d[senderId]||0)<86400000){await reply('❌ Claimed');continue}
   eco[senderId].coins+=1000;d[senderId]=Date.now();saveJson('economy.json',eco);saveJson('daily.json',d);await reply(`🎁 +R1000 💼 R${eco[senderId].coins}`);continue}
  if(cmd==='haul'||cmd==='taxi'){if(cool(cmd+'-cooldown.json',180000)){await reply('⏳ Wait');continue}
   const won=Math.floor(Math.random()*2000)+300;eco[senderId].coins+=won;saveJson('economy.json',eco);await reply(`${cmd==='haul'?'🚛':'🚕'} +R${won} 💼 R${eco[senderId].coins}`);continue}
  if(cmd==='slots'||cmd==='slot'){let bet=args[1]==='all'?eco[senderId].coins:(parseInt(args[1])||100);
   if(bet<=0||bet>eco[senderId].coins){await reply(`❌ R${eco[senderId].coins}`);continue}
   const s=['🍒','🍋','🔔','💎','7️⃣','🚛','👑'],a=s[Math.floor(Math.random()*7)],b=s[Math.floor(Math.random()*7)],c=s[Math.floor(Math.random()*7)];
   eco[senderId].coins+=a===b&&b===c?bet*5:(a===b||b===c||a===c?bet*2:-bet);saveJson('economy.json',eco);
   await reply(`🎰 ${a}|${b}|${c}\n💼 R${eco[senderId].coins}`);continue}
  const known=['menu','ping','alive','uptime','repo','sc','script','source','owner','ownercat','ownermenu','botimage','botpic','botimg','antilink','antidelete','autoviewstatus','autoreact','antibot','autoread','alwaysonline','anticrash','antigcban','resetwarn','unwarn','delstatus','tagall','kick','sticker','google','search','g','imagine','draw','img','fb','facebook','ig','insta','instagram','tt','tiktok','ephoto','ephoto1','mode','pair','paircode','licco','clearai','news','grammar','correct','sleep','wake','heist','rob','steal','balance','bal','coins','money','daily','haul','taxi','slots','slot','myid'];
  if(!commands.has(cmd)&&!known.includes(cmd)){await reply(`❌ *.${cmd}* not found, .menu`);continue}
  const plugin=commands.get(cmd);
  if(plugin){try{await plugin.execute({sock,from,m,reply,args,arg,command:cmd,body:text,OWNER,isOwner:isSudo,realOwner:isOwner,isSudo,senderId,senderNum,downloadContentFromMessage,commands,MENU,settings,askAI,askSearch})}catch(e){await reply('Weak connection, try again later')}continue}
  if(cmd==='menu'){try{await sock.sendMessage(from,{image:fs.readFileSync(BOT_IMAGE_PATH),caption:MENU},{quoted:m})}catch{await reply(MENU)}continue}
  if(cmd==='ping'){const s=Date.now(),sent=await sock.sendMessage(from,{text:'*Testing...* 💨'},{quoted:m});
   const ms=Date.now()-s;
   await sock.sendMessage(from,{text:`╭─「 DA-LICCO MD 👑 」\n│ ⚡ Pong!\n│ 📶 Speed: ${ms} ms\n│ 🟢 Status: Online\n╰────────────────\n> Powered by Da Licco Sakhile`,edit:sent.key}).catch(()=>reply(`🏓 ${ms}ms`));continue}
  if(cmd==='uptime'){const up=Math.floor(process.uptime());
   const d=Math.floor(up/86400),h=Math.floor(up%86400/3600),min=Math.floor(up%3600/60);
   const since=new Date(Date.now()-up*1000).toLocaleDateString('en-ZA',{day:'numeric',month:'short',year:'numeric',timeZone:'Africa/Johannesburg'});
   await reply(`╭─「 DA-LICCO MD 👑 」\n│ ⏱️ Uptime: ${d}d ${h}h ${min}m\n│ 🟢 Status: Alive\n│ 📅 Since: ${since}\n╰────────────────\n> I build. I protect.`);continue}
  if(cmd==='alive'){const s=Date.now(),sent=await sock.sendMessage(from,{text:'...'},{quoted:m});
   const ms=Date.now()-s,up=Math.floor(process.uptime());
   const d=Math.floor(up/86400),h=Math.floor(up%86400/3600),min=Math.floor(up%3600/60);
   await sock.sendMessage(from,{text:`╭─「 DA-LICCO MD 👑 」\n│ 🤖 I'm Alive!\n│ ⚡ Ping: ${ms} ms\n│ ⏱️ Uptime: ${d}d ${h}h ${min}m\n│ 🆔 Tag: dalicco_sakhile1\n╰────────────────\n> Type .menu to start`,edit:sent.key}).catch(()=>{});continue}
  if(['repo','sc','script','source'].includes(cmd)){
   const caption=`╭─「 DA-LICCO MD 👑 」\n│ 💻 *REPO*\n│ 👑 Owner: Da Licco Sakhile\n│ 🆔 Tag: dalicco_sakhile1\n│ 📱 Number: +${OWNER}\n│ 💻 Platform: Linux\n│ 📦 Version: v2.0.0\n│ 🌐 Site: ${SITE}\n│ 🔗 GitHub:\n│ github.com/DaliccoSakhile09/Da-Licco-MD\n╰────────────────\n> Powered by Da Licco Sakhile`;
   try{await sock.sendMessage(from,{image:fs.readFileSync(BOT_IMAGE_PATH),caption},{quoted:m})}
   catch{await reply(caption)}
   continue}
  if(['botimage','botpic','botimg'].includes(cmd)){try{await sock.sendMessage(from,{image:fs.readFileSync(BOT_IMAGE_PATH),caption:'🤖 *DA-LICCO MD*'},{quoted:m})}catch(e){await reply('Weak connection, try again later')}continue}
  if(cmd==='antilink'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}
   if(!arg){await reply(`Antilink: ${settings.antilink?'ON':'OFF'} (${settings.antilinkAction})\n.antilink warn/kick/off`);continue}
   settings.antilink=arg!=='off';settings.antilinkAction=arg==='kick'?'kick':'warn';saveSettingsFile();
   await reply(`antilink ${settings.antilink?'ON '+settings.antilinkAction:'OFF'}`);continue}
  if(['antidelete','autoviewstatus','autoreact','antibot','autoread','alwaysonline','anticrash','antigcban'].includes(cmd)){
   if(!isSudo){await reply('❌ Owner/Sudo only');continue}
   settings[cmd]=(cmd==='anticrash'||cmd==='antigcban')?arg!=='off':(arg==='on'||arg==='warn'||arg==='kick');
   if(cmd==='anticrash')global.antiCrash=settings.anticrash;saveSettingsFile();await reply(`${cmd} ${settings[cmd]?'ON ✅':'OFF ❌'}`);continue}
  if(cmd==='resetwarn'||cmd==='unwarn'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}
   const t=m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];if(t)linkWarns.delete(`${from}-${t}`);await reply('✅ Cleared');continue}
  if(cmd==='delstatus'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}await sock.sendMessage('status@broadcast',{delete:m.key}).catch(()=>{});await reply('✅');continue}
  if(cmd==='tagall'&&from.endsWith('@g.us')){const meta=await sock.groupMetadata(from),mentions=meta.participants.map(p=>p.id);
   await sock.sendMessage(from,{text:'📢 *TAG ALL*\n'+mentions.map(x=>'@'+x.split('@')[0]).join('\n'),mentions});continue}
  if(cmd==='kick'&&from.endsWith('@g.us')){const t=m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0]||m.message.extendedTextMessage?.contextInfo?.participant;
   if(t)await sock.groupParticipantsUpdate(from,[t],'remove').catch(()=>{});continue}
  if(cmd==='sticker'){const img=m.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage||m.message.imageMessage;
   if(img)await sock.sendMessage(from,{sticker:await dl(img,'image')},{quoted:m});else await reply('Reply image .sticker');continue}
  if(['google','search','g'].includes(cmd)){const q=args.slice(1).join(' ');if(!q){await reply('.google Da Licco');continue}
   const ans=await askSearch(q)||await askAI('Answer briefly: '+q);
   await reply(ans?`🔍 *${q}*\n\n${ans}`:'Weak connection, try again later');continue}
  if(['imagine','draw','img'].includes(cmd)){const p=args.slice(1).join(' ');if(!p){await reply('.imagine lion');continue}
   try{const r=await axios.get(`https://image.pollinations.ai/prompt/${encodeURIComponent(p)}?width=1024&height=1024&model=flux&nologo=true`,{responseType:'arraybuffer',timeout:90000});
    await sock.sendMessage(from,{image:Buffer.from(r.data),caption:`🎨 ${p}`},{quoted:m})}catch{await reply('Weak connection, try again later')}continue}
  if(['fb','facebook','ig','insta','instagram','tt','tiktok'].includes(cmd)){const url=args[1];if(!url){await reply(`.${cmd} link`);continue}
   const api=cmd.startsWith('f')?'fbdl':cmd.startsWith('i')?'igdl':'tiktok';
   try{const r=await axios.get(`https://adeel-xtech-api.onrender.com/api/${api}?url=${encodeURIComponent(url)}`,{timeout:60000});
    const v=r.data?.result?.video||r.data?.result?.url||r.data?.video;if(v)await sock.sendMessage(from,{video:{url:v},caption:'📥 DA-LICCO MD'},{quoted:m});else await reply('Weak connection, try again later');
   }catch{await reply('Weak connection, try again later')}continue}
  if(cmd==='ephoto'||cmd==='ephoto1'){const t=args.slice(1).join(' ');if(!t){await reply('.ephoto Da Licco');continue}
   try{const r=await axios.get(`https://image.pollinations.ai/prompt/${encodeURIComponent('neon text "'+t+'"')}?width=1024&height=512&model=flux&nologo=true`,{responseType:'arraybuffer',timeout:90000});
    await sock.sendMessage(from,{image:Buffer.from(r.data),caption:'✨ EPHOTO'},{quoted:m})}catch{await reply('Weak connection, try again later')}continue}
 }catch(err){console.log('Handler:',err.message)}}});
 return sock;
}
function waitForSocketReady(sock,timeoutMs=30000){return new Promise((resolve,reject)=>{
 if(sock.ws?.readyState===1)return resolve(true);
 const t=setTimeout(()=>{sock.ev.off('connection.update',on);reject(new Error('timeout'))},timeoutMs);
 const on=u=>{if(u.connection==='open'||u.connection==='connecting'||u.qr){clearTimeout(t);sock.ev.off('connection.update',on);resolve(true)}};
 sock.ev.on('connection.update',on)})}
app.post('/pair',async(req,res)=>{try{const number=String(req.body.number||'').replace(/[^0-9]/g,'');
 if(!number)return res.json({error:'Enter number'});let sock=sessions.get(number);
 if(sock&&sock.ws?.readyState===3){sessions.delete(number);sock=null}if(!sock)sock=await startBot(number);
 if(sock.authState.creds.registered&&sock.user?.id)return res.json({success:'Already linked'});
 await waitForSocketReady(sock);await new Promise(r=>setTimeout(r,2000));
 return res.json({code:await sock.requestPairingCode(number)})}catch(e){return res.json({error:e.message})}});
async function clearSession(n){global.pendingPair.delete(n);global.sleepingBots.delete(n);followTry.delete(n);
 let f=loadJson('followed.json',{});delete f[n];saveJson('followed.json',f);
 const s=sessions.get(n);if(s){try{s.ws?.close()}catch{}sessions.delete(n)}await fs.remove(path.join(SESSION_DIR,n)).catch(()=>{})}
app.get('/clear/:number',async(req,res)=>{const n=req.params.number.replace(/[^0-9]/g,'');await clearSession(n);res.send('✅ Cleared '+n)});
app.post('/clear',async(req,res)=>{await clearSession(String(req.body.number||'').replace(/[^0-9]/g,''));res.json({success:'cleared'})});
app.get('/sessions',(req,res)=>res.json({count:sessions.size,sessions:[...sessions.keys()]}));
app.get('/health',(req,res)=>res.json({ok:true,uptime:process.uptime(),sessions:sessions.size}));
app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
app.listen(PORT,()=>console.log(`Da-licco MD on ${PORT}`));
async function autoStartAll(){
 await fs.ensureDir(SESSION_DIR);
 console.log('SESSION_DIR:',SESSION_DIR);
 const folders=fs.readdirSync(SESSION_DIR).filter(f=>{
  if(!/^\d{7,15}$/.test(f))return false;
  try{
   const creds=JSON.parse(fs.readFileSync(path.join(SESSION_DIR,f,'creds.json'),'utf8'));
   return creds.registered===true;
  }catch{return false}
 });
 console.log('Auto-start',folders);
 for(const num of folders){
  await startBot(num).catch(e=>console.log('Auto-start fail',num,e.message));
  await new Promise(r=>setTimeout(r,3000));
 }
}
process.on('unhandledRejection',e=>console.log(e?.message||e));
process.on('uncaughtException',e=>console.log(e.message));
autoStartAll().catch(e=>console.log('autoStartAll error:',e.message));
