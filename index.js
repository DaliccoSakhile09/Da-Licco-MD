if(!global.crypto)global.crypto=require('crypto').webcrypto;
const express=require('express'),fs=require('fs-extra'),path=require('path'),pino=require('pino'),axios=require('axios');
const{default:makeWASocket,useMultiFileAuthState,DisconnectReason,Browsers,fetchLatestBaileysVersion,downloadContentFromMessage}=require('@whiskeysockets/baileys');
const app=express();app.use(express.json());app.use(express.static('public'));
const PORT=process.env.PORT||3000,OWNER=process.env.OWNER_NUMBER||"27786436908";
const BOT_IMAGE_PATH=path.join(__dirname,'IMG-20261116-WA0069.jpg');
const SESSION_DIR=process.env.SESSION_DIR||path.join(__dirname,'sessions');
const sessions=new Map(),reconnecting=new Set(),linkWarns=new Map(),deletedCache=new Map();
global.pendingPair=global.pendingPair||new Set();global.sleepingBots=global.sleepingBots||new Set();global.aiMemory=global.aiMemory||new Map();
const DEFAULT_SETTINGS={antilink:false,antilinkAction:'warn',antidelete:false,antistatus:false,antistatusAction:'warn',autoviewstatus:false,autoreact:false,antibot:false,autoread:false,alwaysonline:false,anticrash:true,antigcban:true};
function loadSettingsFile(){try{return{...DEFAULT_SETTINGS,...JSON.parse(fs.readFileSync(path.join(__dirname,'settings.json'),'utf8'))}}catch{try{fs.writeFileSync(path.join(__dirname,'settings.json'),JSON.stringify(DEFAULT_SETTINGS,null,2))}catch{}return{...DEFAULT_SETTINGS}}}
let settings=loadSettingsFile();
const saveSettingsFile=()=>{try{fs.writeFileSync(path.join(__dirname,'settings.json'),JSON.stringify(settings,null,2))}catch{}};
global.antiCrash=true;global.welcomeGroups=global.welcomeGroups||new Set();global.goodbyeGroups=global.goodbyeGroups||new Set();global.msgCache=global.msgCache||new Map();global.gcbanTracker=global.gcbanTracker||new Map();
const loadJson=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,f)))}catch{return d}};
const saveJson=(f,d)=>{try{fs.writeFileSync(path.join(__dirname,f),JSON.stringify(d,null,2))}catch{}};
async function dl(msg,type){const s=await downloadContentFromMessage(msg,type);let b=Buffer.from([]);for await(const c of s)b=Buffer.concat([b,c]);return b}
const commands=new Map(),cmdDir=path.join(__dirname,'commands');
if(fs.existsSync(cmdDir))for(const file of fs.readdirSync(cmdDir).filter(f=>f.endsWith('.js')&&f!=='ephoto-scraper.js')){try{const cmd=require(path.join(cmdDir,file));if(cmd.name){commands.set(cmd.name,cmd);(cmd.alias||cmd.aliases||[]).forEach(a=>commands.set(a,cmd));console.log('✅ Loaded command:',cmd.name)}}catch(e){console.log('❌ Failed',file,e.message)}}else console.log('⚠️ No commands folder found!');
const MENU=`╭━━━━━━━━━━━━━━━━╮
┃  🤖 𝐆𝟒𝐒 | 𝐃𝐀-𝐋𝐈𝐂𝐂𝐎 𝐌𝐃  ┃
╰━━━━━━━━━━━━━━━━╯
┌─ 𝐁𝐨𝐭 𝐈𝐧𝐟𝐨 ─┐
│ 👤 𝐎𝐰𝐧𝐞𝐫 : 𝐃𝐚 𝐋𝐢𝐜𝐜𝐨 𝐒𝐚𝐤𝐡𝐢𝐥𝐞
│ 🆔 𝐓𝐚𝐠 : 𝐝𝐚𝐥𝐢𝐜𝐜𝐨_𝐬𝐚𝐤𝐡𝐢𝐥𝐞𝟏
│ 🛡️ 𝐒𝐪𝐮𝐚𝐝 : 𝐆𝟒𝐒
│ 💻 𝐏𝐥𝐚𝐭𝐟𝐨𝐫𝐦 : 𝐋𝐢𝐧𝐮𝐱
│ ⚙️ 𝐌𝐨𝐝𝐞 : 𝐏𝐮𝐛𝐥𝐢𝐜
│ 📦 𝐕𝐞𝐫𝐬𝐢𝐨𝐧 : v2.0.0
│ 📜 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬 : 110+
└────────────┘
╭─ 📂 𝐂𝐀𝐓𝐄𝐆𝐎𝐑𝐈𝐄𝐒 ──╮
│ .𝐥𝐢𝐟𝐞  .𝐭𝐨𝐨𝐥𝐬  .𝐠𝐚𝐦𝐞𝐬
│ .𝐬𝐚  .𝐠𝐫𝐨𝐮𝐩  .𝐝𝐨𝐰𝐧𝐥𝐨𝐚𝐝
│ .𝐞𝐩𝐡𝐨𝐭𝐨  .𝐬𝐞𝐚𝐫𝐜𝐡  .𝐥𝐢𝐜𝐜𝐨
╰─────────────╯
╭─ ✨ 𝐀𝐈 ──╮
│ .𝐥𝐢𝐜𝐜𝐨  .𝐜𝐡𝐚𝐭𝐛𝐨𝐭  .𝐠𝐫𝐚𝐦𝐦𝐚𝐫
│ .𝐦𝐨𝐝𝐞  .𝐢𝐦𝐚𝐠𝐢𝐧𝐞  .𝐧𝐞𝐰𝐬
╰──────────╯
╭─ 👑 𝐎𝐖𝐍𝐄𝐑 ──╮
│ .𝐯𝐯  .𝐯𝐯𝟐  .𝐝𝐞𝐥𝐬𝐭𝐚𝐭𝐮𝐬
│ .𝐚𝐧𝐭𝐢𝐥𝐢𝐧𝐤  .𝐚𝐧𝐭𝐢𝐝𝐞𝐥𝐞𝐭𝐞
│ .𝐚𝐧𝐭𝐢𝐬𝐭𝐚𝐭𝐮𝐬  .𝐚𝐮𝐭𝐨𝐯𝐢𝐞𝐰𝐬𝐭𝐚𝐭𝐮𝐬
│ .𝐚𝐮𝐭𝐨𝐫𝐞𝐚𝐜𝐭 .𝐚𝐮𝐭𝐨𝐫𝐞𝐚𝐝  .𝐚𝐥𝐰𝐚𝐲𝐬𝐨𝐧𝐥𝐢𝐧𝐞
│ .𝐛𝐥𝐨𝐜𝐤  .𝐮𝐧𝐛𝐥𝐨𝐜𝐤 .𝐝𝐞𝐥  .𝐥𝐞𝐚𝐯𝐞
│ .𝐩𝐢𝐧𝐠  .𝐚𝐥𝐢𝐯𝐞  .𝐮𝐩𝐭𝐢𝐦𝐞  .𝐦𝐞𝐧𝐮
│ .𝐨𝐰𝐧𝐞𝐫  .𝐛𝐨𝐭𝐢𝐦𝐚𝐠𝐞  .𝐫𝐞𝐩𝐨
│ .𝐦𝐲𝐢𝐝  .𝐚𝐧𝐭𝐢𝐜𝐫𝐚𝐬𝐡  .𝐢𝐧𝐟𝐨
│ .𝐬𝐮𝐝𝐨  .𝐥𝐢𝐬𝐭𝐬𝐮𝐝𝐨  .𝐝𝐞𝐥𝐬𝐮𝐝𝐨
│ .𝐬𝐥𝐞𝐞𝐩  .𝐰𝐚𝐤𝐞
╰─────────────╯
╭─ 🎭 𝐆𝐀𝐌𝐄 | 𝐆𝟒𝐒 ──╮
│ .𝐡𝐞𝐢𝐬𝐭  .𝐛𝐚𝐥  .𝐝𝐚𝐢𝐥𝐲
│ .𝐡𝐚𝐮𝐥  .𝐭𝐚𝐱𝐢  .𝐬𝐥𝐨𝐭𝐬 .𝐫𝐨𝐚𝐬𝐭
╰──────────╯
╭─ 💛 𝐋𝐈𝐅𝐄 ──╮
│ .𝐚𝐝𝐯𝐢𝐜𝐞  .𝐪𝐮𝐨𝐭𝐞 .𝐣𝐨𝐤𝐞  .𝐟𝐥𝐢𝐫𝐭
│ .𝐟𝐚𝐜𝐭  .𝐦𝐨𝐭𝐢𝐯𝐚𝐭𝐢𝐨𝐧 .𝐛𝐢𝐛𝐥𝐞  .𝐯𝐞𝐫𝐬𝐞
│ .𝐝𝐢𝐜𝐭𝐢𝐨𝐧𝐚𝐫𝐲  .𝐝𝐢𝐜𝐭
╰──────────╯
╭─ 🇿🇦 𝐒𝐀 ──╮
│ .𝐥𝐨𝐚𝐝𝐬𝐡𝐞𝐝𝐝𝐢𝐧𝐠  .𝐧𝐞𝐰𝐬
╰──────────╯
╭─ 📥 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 ──╮
│ .𝐩𝐥𝐚𝐲  .𝐬𝐨𝐧𝐠  .𝐭𝐢𝐤𝐭𝐨𝐤 .𝐢𝐠  .𝐟𝐛  .𝐬𝐩𝐨𝐭𝐢𝐟𝐲
╰────────────────╯
╭─ 👥 𝐆𝐑𝐎𝐔𝐏 ──╮
│ .𝐭𝐚𝐠𝐚𝐥𝐥  .𝐭𝐚𝐠𝐚𝐝𝐦𝐢𝐧𝐬  .𝐤𝐢𝐜𝐤
│ .𝐰𝐞𝐥𝐜𝐨𝐦𝐞  .𝐠𝐨𝐨𝐝𝐛𝐲𝐞 .𝐚𝐜𝐜𝐞𝐩𝐭𝐚𝐥𝐥  .𝐫𝐞𝐣𝐞𝐜𝐭𝐚𝐥𝐥
│ .𝐝𝐞𝐥𝐠𝐜𝐬𝐭𝐚𝐭𝐮𝐬 .𝐚𝐧𝐭𝐢𝐠𝐜𝐛𝐚𝐧  .𝐫𝐞𝐬𝐞𝐭𝐰𝐚𝐫𝐧
╰─────────────╯
╭─ 🛠️ 𝐓𝐎𝐎𝐋𝐒 ──╮
│ .𝐬𝐭𝐢𝐜𝐤𝐞𝐫  .𝐭𝐨𝐢𝐦𝐚𝐠𝐞 .𝐬 .𝐭𝐨𝐯 .𝐬𝐚𝐯𝐞 .𝐡𝐞𝐥𝐩
│ .𝐪𝐫𝐜𝐨𝐝𝐞  .𝐰𝐞𝐚𝐭𝐡𝐞𝐫 .𝐭𝐭𝐬 .𝐣𝐢𝐝  .𝐠𝐞𝐭𝐩𝐩  .𝐜𝐣𝐢𝐝
│ .𝐢𝐝  .𝐠𝐞𝐭𝐥𝐢𝐝  .𝐭𝐨𝐮𝐫𝐥 .𝐭𝐚𝐤𝐞  .𝐚𝐭𝐭𝐩 .𝐭𝐨𝐢𝐦𝐠  .𝐭𝐨𝐯𝐢𝐝𝐞𝐨
│ .𝐭𝐨𝐝𝐨  .𝐧𝐨𝐭𝐞 .𝐭𝐨𝐩𝐝𝐟  .𝐪𝐫  .𝐬𝐡𝐨𝐫𝐭𝐥𝐢𝐧𝐤
│ .𝐜𝐮𝐫𝐫𝐞𝐧𝐜𝐲  .𝐜𝐚𝐥𝐜  .𝐝𝐞𝐟𝐢𝐧𝐞 .𝐟𝐚𝐧𝐜𝐲
╰─────────────╯
╭─ 🎨 𝐄𝐏𝐇𝐎𝐓𝐎 ──╮
│ .𝐧𝐞𝐨𝐧  .𝐜𝐨𝐦𝐢𝐜 .𝐠𝐥𝐢𝐭𝐜𝐡  .𝐠𝐥𝐚𝐬𝐬  .𝐧𝐚𝐫𝐮𝐭𝐨
│ .𝐥𝐨𝐯𝐞  .𝐫𝐨𝐬𝐞  .𝐪𝐮𝐞𝐞𝐧 .𝐠𝐨𝐥𝐝  .𝐠𝐚𝐥𝐚𝐱𝐲  .𝐟𝐢𝐫𝐞
│ .𝐢𝐜𝐞  .𝐰𝐚𝐭𝐞𝐫  .𝐡𝐚𝐜𝐤𝐞𝐫 .𝐚𝐧𝐠𝐞𝐥  .𝐛𝐢𝐫𝐭𝐡𝐝𝐚𝐲  .𝐛𝐮𝐭𝐭𝐞𝐫𝐟𝐥𝐲
│ .𝐥𝐮𝐱𝐮𝐫𝐲  .𝐤𝐢𝐧𝐠  .𝐦𝐚𝐭𝐫𝐢𝐱
╰─────────────╯
╭─ 🔍 𝐒𝐄𝐀𝐑𝐂𝐇 ──╮
│ .𝐦𝐨𝐯𝐢𝐞  .𝐥𝐲𝐫𝐢𝐜𝐬 .𝐠𝐨𝐨𝐠𝐥𝐞  .𝐬𝐞𝐚𝐫𝐜𝐡
╰─────────────╯
> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪᴄᴄᴏ x 𝐆𝟒𝐒 👑 | v2.0.0`;
async function sendConnectToBot(sock,number){
 const caption=`╭━━━━━━━━━━━━━━━━╮\n┃  ✅ 𝐃𝐀-𝐋𝐈𝐂𝐂𝐎 𝐌𝐃 𝐂𝐎𝐍𝐍𝐄𝐂𝐓𝐄𝐃  ┃\n╰━━━━━━━━━━━━━━━━╯\n\n👑 *Owner:* Da Licco Sakhile\n🤖 *Bot Number:* +${number}\n🛡️ *Squad:* G4S\n⚙️ *Mode:* PUBLIC\n🕒 *Time:* ${new Date().toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg'})}\n\n✅ *Bot is now ONLINE and ready.*\nType *.menu* to see all commands.\nType *.ping* to check speed.\n\nNo delays. No excuses. We build. 👑\n\n> _Powered by Da Licco x G4S_`;
 const pn=number+'@s.whatsapp.net',cleanId=sock.user?.id?sock.user.id.split(':')[0].split('@')[0]+'@s.whatsapp.net':null,lid=sock.user?.lid?sock.user.lid.split(':')[0].split('@')[0]+'@lid':null;
 let mapped=null;try{mapped=await sock.signalRepository?.lidMapping?.getLIDForPN(pn)}catch{}if(mapped)mapped=mapped.split(':')[0].split('@')[0]+'@lid';
 const targets=[...new Set([lid,mapped,cleanId,pn].filter(Boolean))];console.log('📤 BOT SELF JIDs:',targets);
 let content;try{content={image:fs.readFileSync(BOT_IMAGE_PATH),caption}}catch{content={text:caption}}
 for(const jid of targets){try{await sock.sendMessage(jid,content);return}catch{}}
 for(const jid of targets){try{await sock.sendMessage(jid,{text:caption});return}catch{}}
}
async function startBot(number){
 if(sessions.has(number))return sessions.get(number);
 settings=loadSettingsFile();
 const sessionPath=path.join(SESSION_DIR,number);await fs.ensureDir(sessionPath);
 const{state,saveCreds}=await useMultiFileAuthState(sessionPath);
 if(!state.creds.registered)global.pendingPair.add(number);
 let version;try{version=(await fetchLatestBaileysVersion()).version}catch{}
 const sock=makeWASocket({auth:state,version,logger:pino({level:'silent'}),browser:Browsers.windows('Chrome'),printQRInTerminal:false,syncFullHistory:false,markOnlineOnConnect:true,generateHighQualityLinkPreview:true});
 sessions.set(number,sock);sock.ev.on('creds.update',saveCreds);
 sock.ev.on('connection.update',u=>{
  const{connection,lastDisconnect}=u;
  if(connection==='open'){reconnecting.delete(number);console.log(`✅ ${number} ONLINE`);if(global.pendingPair.has(number)){global.pendingPair.delete(number);setTimeout(()=>sendConnectToBot(sock,number).catch(()=>{}),5000)}}
  if(connection==='close'){
   const code=lastDisconnect?.error?.output?.statusCode;console.log(`🔌 ${number} closed code=${code}`);sessions.delete(number);
   if(code===DisconnectReason.loggedOut||code===401||code===403){global.pendingPair.delete(number);global.sleepingBots.delete(number);fs.remove(sessionPath).catch(()=>{});return}
   if(!sock.authState.creds.registered)return;
   if(reconnecting.has(number))return;reconnecting.add(number);
   setTimeout(()=>{reconnecting.delete(number);startBot(number).catch(e=>console.log(e.message))},code===515?2000:10000);
  }
 });
 sock.ev.on('messages.update',async updates=>{
  if(!settings.antidelete)return;
  for(const upd of updates){try{
   if(!(upd.update?.messageStubType===1||upd.update?.message===null))continue;
   const c=global.msgCache.get(upd.key.id);if(!c)continue;const ownerJid=OWNER+'@s.whatsapp.net';
   await sock.sendMessage(ownerJid,{text:`🗑️ *ANTI-DELETE*\n\n👤 From: @${c.sender.split('@')[0]}\n💬 Chat: ${c.chat}\n📝 Deleted:\n${c.text||'(media)'}`,mentions:[c.sender]}).catch(()=>{});
   if(c.buffer&&c.type==='image')await sock.sendMessage(ownerJid,{image:c.buffer,caption:'🗑️ Deleted image'}).catch(()=>{});
   if(c.buffer&&c.type==='video')await sock.sendMessage(ownerJid,{video:c.buffer,caption:'🗑️ Deleted video'}).catch(()=>{});
  }catch{}}
 });
 sock.ev.on('group-participants.update',async({id,participants,action,author})=>{
  try{
   const botJid=sock.user?.id?.split(':')[0]+'@s.whatsapp.net',ownerJid=OWNER+'@s.whatsapp.net';
   if(settings.antigcban&&author&&action==='remove'&&author!==ownerJid&&!author.includes(OWNER)&&author!==botJid){
    const now=Date.now(),key=author+'|'+id;let t=global.gcbanTracker.get(key)||{count:0,time:now};
    if(now-t.time>10000)t={count:0,time:now};t.count+=participants.length;t.time=now;global.gcbanTracker.set(key,t);
    if(t.count>=2){global.gcbanTracker.delete(key);const meta=await sock.groupMetadata(id).catch(()=>null);
     if(meta?.participants?.find(p=>p.id===botJid)?.admin){await sock.groupParticipantsUpdate(id,[author],'demote').catch(()=>{});await sock.groupParticipantsUpdate(id,[author],'remove').catch(()=>{});await sock.sendMessage(id,{text:`🛡️ *ANTI-GCBAN*\n@${author.split('@')[0]} removed!`,mentions:[author]}).catch(()=>{});return}}
   }
   const meta=await sock.groupMetadata(id).catch(()=>null),groupName=meta?.subject||'this group';
   for(const p of participants){const tag='@'+p.split('@')[0];
    if(action==='add'&&global.welcomeGroups.has(id))await sock.sendMessage(id,{text:`👋 Welcome ${tag} to *${groupName}*!\nType .menu`,mentions:[p]});
    if(action==='remove'&&global.goodbyeGroups.has(id))await sock.sendMessage(id,{text:`👋 Goodbye ${tag}!`,mentions:[p]});}
  }catch{}
 });
 sock.ev.on('groups.update',async updates=>{
  if(!settings.antigcban)return;
  for(const u of updates){try{
   if(u.announce!==true)continue;const author=u.author||'',num=String(author).split('@')[0].replace(/[^0-9]/g,'');
   if(num===OWNER||num.endsWith(OWNER.slice(-9))||author===sock.user.id)continue;
   await sock.groupSettingUpdate(u.id,'not_announcement').catch(()=>{});
   await sock.sendMessage(u.id,{text:`🛡️ *ANTIGCBAN*\n@${author.split('@')[0]} tried to close group. Reopened.`,mentions:[author]}).catch(()=>{});
  }catch{}}
 });
 sock.ev.on('messages.upsert',async({messages})=>{
  for(let m of messages){try{
   if(m.key.remoteJid==='status@broadcast'){
    if(settings.autoviewstatus)await sock.readMessages([m.key]).catch(()=>{});
    if(settings.autoreact)await sock.sendMessage(m.key.remoteJid,{react:{text:'🔥',key:m.key}}).catch(()=>{});
    if(settings.antistatus&&!m.key.fromMe){try{
     const ownerJid=OWNER+'@s.whatsapp.net',sender=m.key.participant||m.key.remoteJid;
     const cap=m.message?.imageMessage?.caption||m.message?.videoMessage?.caption||m.message?.conversation||m.message?.extendedTextMessage?.text||'';
     if(m.message?.imageMessage)await sock.sendMessage(ownerJid,{image:await dl(m.message.imageMessage,'image'),caption:`👀 *STATUS from @${sender.split('@')[0]}*\n${cap}`,mentions:[sender]}).catch(()=>{});
     else if(m.message?.videoMessage)await sock.sendMessage(ownerJid,{video:await dl(m.message.videoMessage,'video'),caption:`👀 *STATUS from @${sender.split('@')[0]}*\n${cap}`,mentions:[sender]}).catch(()=>{});
     else if(cap)await sock.sendMessage(ownerJid,{text:`👀 *STATUS from @${sender.split('@')[0]}*\n\n${cap}`,mentions:[sender]}).catch(()=>{});
    }catch{}}
    continue;
   }
   if(!m.message)continue;
   const text=m.message.conversation||m.message.extendedTextMessage?.text||m.message.imageMessage?.caption||m.message.videoMessage?.caption||'';
   if(settings.antidelete&&m.key.id){try{
    let buf=null,type=null;
    if(m.message.imageMessage){type='image';try{buf=await dl(m.message.imageMessage,'image')}catch{}}
    if(m.message.videoMessage){type='video';try{buf=await dl(m.message.videoMessage,'video')}catch{}}
    global.msgCache.set(m.key.id,{text,sender:m.key.participant||m.key.remoteJid,chat:m.key.remoteJid,type,buffer:buf});
    if(global.msgCache.size>100)global.msgCache.delete(global.msgCache.keys().next().value);
    deletedCache.set(m.key.id,m);if(deletedCache.size>1000)deletedCache.delete(deletedCache.keys().next().value);
   }catch{}}
   if(m.message?.protocolMessage?.type===0&&settings.antidelete){
    const o=deletedCache.get(m.message.protocolMessage.key.id);
    if(o){const deleter=m.key.participant||m.key.remoteJid,ot=o.message?.conversation||o.message?.extendedTextMessage?.text||o.message?.imageMessage?.caption||'(media)';
     await sock.sendMessage(m.key.remoteJid,{text:`🛡️ *ANTIDELETE*\n👀 @${deleter.split('@')[0]} deleted:\n\n${ot}`,mentions:[deleter]}).catch(()=>{})}
    continue;
   }
   if(settings.anticrash!==false&&(text.length>50000||(m.message.extendedTextMessage?.contextInfo?.mentionedJid?.length||0)>100||JSON.stringify(m).length>200000))continue;
   if(m.key.fromMe&&!text.startsWith('.'))continue;
   if(settings.autoread)await sock.readMessages([m.key]).catch(()=>{});
   if(settings.antibot&&m.key.remoteJid.endsWith('@g.us')&&m.key.id.startsWith('BAE5'))await sock.groupParticipantsUpdate(m.key.remoteJid,[m.key.participant],'remove').catch(()=>{});
   const from=m.key.remoteJid,senderId=m.key.participant||m.key.remoteJid;
   const senderNum=String(senderId).split('@')[0].replace(/[^0-9]/g,''),altNum=String(m.key.participantAlt||m.key.remoteJidAlt||'').split('@')[0].replace(/[^0-9]/g,'');
   const isOwner=m.key.fromMe||senderNum.endsWith(OWNER.slice(-9))||altNum.endsWith(OWNER.slice(-9));
   const reply=t=>sock.sendMessage(from,typeof t==='string'?{text:t}:t,{quoted:m});
   let isSudo=isOwner;
   try{
    let sList=loadJson('sudo.json',[]);if(!Array.isArray(sList))sList=[];
    sList=sList.map(x=>String(x).replace(/[^0-9]/g,'')).filter(Boolean);
    if(!sList.some(n=>n.endsWith(OWNER.slice(-9)))){sList.unshift(OWNER);saveJson('sudo.json',sList)}
    if(sList.some(n=>senderNum.endsWith(n.slice(-9))||(altNum&&altNum.endsWith(n.slice(-9)))))isSudo=true;
    const md=loadJson('mode.json',{mode:'public'});
    if(md.mode==='private'&&!isSudo&&!['.menu','.ping','.owner','.alive'].includes(text.trim().toLowerCase()))continue;
   }catch(e){console.log('sudo error',e.message)}
   const antistatusCmd=commands.get('antistatus');
   if(antistatusCmd?.check&&from.endsWith('@g.us')&&!isSudo&&!text.startsWith('.')){
    if(await antistatusCmd.check({sock,from,m,sender:senderId,isGroup:true,isOwner:isSudo,realOwner:isOwner,isSudo,body:text,reply,PREFIX:'.'}).catch(()=>false))continue;
   }
   const linkRegex=/(https?:\/\/|www\.|wa\.me\/|chat\.whatsapp\.com\/|whatsapp\.com\/channel\/|t\.me\/|bit\.ly\/|\b[a-z0-9-]+\.(com|net|org|io|me|co|za|xyz|link|site|online)\b)/i;
   if(settings.antilink&&from.endsWith('@g.us')&&!isSudo&&linkRegex.test(text)){
    try{
     const meta=await sock.groupMetadata(from);
     const botP=meta.participants.find(p=>String(p.id).split('@')[0].replace(/[^0-9]/g,'').endsWith(number.slice(-9))||String(p.phoneNumber||'').replace(/[^0-9]/g,'').endsWith(number.slice(-9)));
     const senderP=meta.participants.find(p=>p.id===senderId);
     if(!senderP?.admin){
      if(!botP?.admin){await reply('⚠️ Link detected, but bot is not admin');continue}
      await sock.sendMessage(from,{delete:m.key}).catch(()=>{});
      const k=`${from}-${senderId}`,w=(linkWarns.get(k)||0)+1;linkWarns.set(k,w);
      if(settings.antilinkAction==='kick'||w>=2){linkWarns.delete(k);await sock.groupParticipantsUpdate(from,[senderId],'remove').catch(()=>{});await sock.sendMessage(from,{text:`🚫 @${senderNum} kicked for link`,mentions:[senderId]})}
      else await sock.sendMessage(from,{text:`⚠️ @${senderNum} no links! Warning ${w}/2`,mentions:[senderId]});
     }
    }catch(e){console.log('antilink',e.message)}
    continue;
   }
   if(settings.antigcban&&from.endsWith('@g.us')&&!isSudo&&!text.startsWith('.')){
    let sAdmin=false,bAdmin=false;
    try{const meta=await sock.groupMetadata(from);sAdmin=!!meta.participants.find(p=>p.id===senderId)?.admin;bAdmin=!!meta.participants.find(p=>String(p.id).split('@')[0].replace(/[^0-9]/g,'').endsWith(number.slice(-9)))?.admin}catch{}
    if(!sAdmin&&bAdmin){
     const mentions=m.message.extendedTextMessage?.contextInfo?.mentionedJid?.length||0;let reason=null;
     if(text.length>50000)reason='Too long';else if(mentions>50)reason='Mass mention';
     else if(/[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]{10,}/.test(text))reason='Crash characters';
     else if((text.match(/[\u{1F000}-\u{1FAFF}]/gu)||[]).length>50)reason='Emoji spam';
     if(reason){await sock.sendMessage(from,{delete:m.key}).catch(()=>{});await sock.sendMessage(from,{text:`🛡️ *ANTIGCBAN*\n@${senderNum} REMOVED!\n${reason}`,mentions:[senderId]}).catch(()=>{});await sock.groupParticipantsUpdate(from,[senderId],'remove').catch(()=>{});continue}
    }
   }
   if(text.trim().toLowerCase()==='.myid'){await reply(`participant: ${m.key.participant||'none'}\nparticipantAlt: ${m.key.participantAlt||'none'}\nremoteJid: ${from}\nfromMe: ${m.key.fromMe}\nisOwner: ${isOwner}\nisSudo: ${isSudo}\nsenderNum: ${senderNum}\naltNum: ${altNum}`);continue}
   const chatbotData=loadJson('chatbot.json',{});
   if(chatbotData[from]===true&&!text.startsWith('.')&&text&&!m.key.fromMe&&!global.sleepingBots.has(number)){
    let ai=null;
    for(const model of['openai','mistral']){try{const r=await axios.get(`https://text.pollinations.ai/${encodeURIComponent('You are Licco, sharp helpful SA bro, G4S, short replies. User: '+text)}?model=${model}`,{timeout:20000});if(typeof r.data==='string'&&r.data.length>1){ai=r.data;break}}catch{}}
    await sock.sendMessage(from,{text:ai||"Sharp sharp, say that again bro 🫈"},{quoted:m});continue;
   }
   if(!text.startsWith('.'))continue;
   const args=text.slice(1).trim().split(/\s+/),cmd=(args[0]||'').toLowerCase(),arg=args[1]?.toLowerCase();
   if(cmd==='sleep'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}global.sleepingBots.add(number);await reply('😴 Bot sleeping. Type .wake');continue}
   if(cmd==='wake'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}global.sleepingBots.delete(number);await reply('☀️ Bot awake');continue}
   if(global.sleepingBots.has(number))continue;
   if(['sudo','addsudo','delsudo','removesudo','setsudo'].includes(cmd)&&!isOwner){await reply('❌ Only real owner can change sudo 👑');continue}
   const reactMap={menu:'📜',ping:'🏓',alive:'✅',owner:'👑',vv:'👀',vv2:'👀',sticker:'🎨',play:'🎵',song:'🎵',tiktok:'🎬',licco:'🫈',chatbot:'🤖',tagall:'📢',kick:'👢',anticrash:'🛡️',antilink:'🔗',antidelete:'🛡️',botimage:'🤖',heist:'🎭',bal:'💰',daily:'🎁',mode:'⚙️',repo:'💻',antigcban:'🛡️',haul:'🚛',taxi:'🚕',slots:'🎰',antistatus:'📱',news:'📰',grammar:'✍️'};
   await sock.sendMessage(from,{react:{text:reactMap[cmd]||'🔥',key:m.key}}).catch(()=>{});
   if(cmd==='mode'){
    if(!isSudo){await reply('❌ Owner/Sudo only');continue}
    let md=loadJson('mode.json',{mode:'public'});
    if(arg==='private'||arg==='public'){md.mode=arg;saveJson('mode.json',md);await reply(arg==='private'?'🔒 Mode: PRIVATE':'🌍 Mode: PUBLIC');continue}
    await reply(`Current mode: ${md.mode.toUpperCase()}\n.mode public\n.mode private`);continue;
   }
   if(cmd==='licco'){
    const p=args.slice(1).join(' ');if(!p){await reply('🫈 Ask me: .licco what is...');continue}
    const hist=global.aiMemory.get(senderId)||[];
    const system=`You are Licco, Da Licco's AI bro, G4S squad. Talk sharp, natural, helpful, a bit playful, South African style, use 🫈 sometimes. Never say ChatGPT or Pollinations. Owner is Da Licco Sakhile. If owner/sudo, respect them. Short WhatsApp answers unless code.`;
    const prompt=`${system}\n\nPrevious:\n${hist.join('\n')}\n\nUser: ${p}\nLicco:`;
    try{const r=await axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}?model=openai`,{timeout:30000});
     const ans=String(r.data).trim().slice(0,3500);hist.push(`User: ${p}`,`Licco: ${ans}`);global.aiMemory.set(senderId,hist.slice(-10));await reply(ans);
    }catch{await reply('❌ Brain lag, try again')}
    continue;
   }
   if(cmd==='clearai'){global.aiMemory.delete(senderId);await reply('🧹 Memory cleared');continue}
   if(cmd==='news'){
    const feeds={sa:'https://feeds.news24.com/articles/news24/TopStories/rss',world:'https://feeds.bbci.co.uk/news/world/rss.xml',tech:'https://feeds.bbci.co.uk/news/technology/rss.xml',sport:'https://feeds.bbci.co.uk/sport/rss.xml',business:'https://feeds.bbci.co.uk/news/business/rss.xml'};
    const cat=feeds[arg]?arg:'sa';
    try{const r=await axios.get(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feeds[cat])}`,{timeout:20000});
     const items=r.data.items?.slice(0,5);if(!items?.length)throw 0;
     await reply(`📰 *${cat.toUpperCase()} NEWS*\n\n`+items.map((n,i)=>`${i+1}. *${n.title}*\n${n.link}`).join('\n\n')+`\n\n.news sa/world/tech/sport/business`);
    }catch{await reply('❌ News failed')}
    continue;
   }
   if(cmd==='grammar'||cmd==='correct'){
    const p=args.slice(1).join(' ')||m.message.extendedTextMessage?.contextInfo?.quotedMessage?.conversation||m.message.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text;
    if(!p){await reply('✍️ .grammar I is going home');continue}
    try{const prompt=`Correct grammar only. Reply exactly:\n✅ Corrected: [sentence]\n❌ Wrong: [short reason or None]\nKeep slang/Zulu if intentional. Sentence: "${p}"`;
     const r=await axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}?model=openai`,{timeout:30000});await reply(String(r.data).trim());
    }catch{await reply('❌ Grammar failed')}
    continue;
   }
   let eco=loadJson('economy.json',{});if(!eco[senderId])eco[senderId]={coins:1000};
   const coolCheck=(file,wait)=>{let c=loadJson(file,{}),now=Date.now(),last=c[senderId]||0;if(now-last<wait)return Math.ceil((wait-(now-last))/60000);c[senderId]=now;saveJson(file,c);return 0};
   if(['heist','rob','steal'].includes(cmd)){
    const w=coolCheck('heist-cooldown.json',300000);if(w){await reply(`⏳ Wait ${w} min`);continue}
    const places=['Richards Bay','FNB Bank','Spar','Casino','Shoprite',"Da Licco's House","Olwethu's Haulage"],place=places[Math.floor(Math.random()*places.length)];
    if(Math.random()<0.45){const won=Math.floor(Math.random()*4500)+500;eco[senderId].coins+=won;saveJson('economy.json',eco);await reply(`🎭 *HEIST SUCCESS!*\n${place}\n💰 R${won}\n💼 R${eco[senderId].coins}`)}
    else{const lost=Math.floor(Math.random()*800)+200;eco[senderId].coins=Math.max(0,eco[senderId].coins-lost);saveJson('economy.json',eco);await reply(`🚨 *CAUGHT!*\n${place} Paid R${lost}\n💼 R${eco[senderId].coins}`)}
    continue;
   }
   if(['balance','bal','coins','money'].includes(cmd)){await reply(`💰 R${eco[senderId].coins}`);continue}
   if(cmd==='daily'){let daily=loadJson('daily.json',{}),now=Date.now();
    if(now-(daily[senderId]||0)<86400000){await reply('❌ Already claimed');continue}
    eco[senderId].coins+=1000;daily[senderId]=now;saveJson('economy.json',eco);saveJson('daily.json',daily);await reply(`🎁 +R1000\n💼 R${eco[senderId].coins}`);continue}
   if(cmd==='haul'){const w=coolCheck('haul-cooldown.json',180000);if(w){await reply(`⏳ Wait ${w} min`);continue}
    const routes=["Olwethu's Haulage → Richards Bay","Richards Bay → Stanger","Stanger → Durban"],route=routes[Math.floor(Math.random()*routes.length)];
    if(Math.random()<0.25){const lost=Math.floor(Math.random()*500)+200;eco[senderId].coins=Math.max(0,eco[senderId].coins-lost);saveJson('economy.json',eco);await reply(`🚛 *FAILED* ${route}\n💥 R${lost}\n💼 R${eco[senderId].coins}`)}
    else{const won=Math.floor(Math.random()*2500)+500;eco[senderId].coins+=won;saveJson('economy.json',eco);await reply(`🚛 *SUCCESS* ${route}\n💰 R${won}\n💼 R${eco[senderId].coins}`)}continue}
   if(cmd==='taxi'){const w=coolCheck('taxi-cooldown.json',120000);if(w){await reply(`⏳ Wait ${w} min`);continue}
    const trips=["Stanger → Richards Bay","Richards Bay → Stanger","KwaDukuza → Stanger"],trip=trips[Math.floor(Math.random()*trips.length)];
    if(Math.random()<0.3){const fine=Math.floor(Math.random()*400)+100;eco[senderId].coins=Math.max(0,eco[senderId].coins-fine);saveJson('economy.json',eco);await reply(`🚕 *ROADBLOCK* ${trip}\n🚨 R${fine}\n💼 R${eco[senderId].coins}`)}
    else{const won=Math.floor(Math.random()*1200)+300;eco[senderId].coins+=won;saveJson('economy.json',eco);await reply(`🚕 *DONE* ${trip}\n💰 R${won}\n💼 R${eco[senderId].coins}`)}continue}
   if(cmd==='slots'||cmd==='slot'){
    let bet=args[1]?.toLowerCase()==='all'?eco[senderId].coins:(parseInt(args[1])||100);
    if(bet<=0||bet>eco[senderId].coins){await reply(`❌ Balance R${eco[senderId].coins}`);continue}
    const sym=['🍒','🍋','🔔','💎','7️⃣','🚛','👑'],a=sym[Math.floor(Math.random()*7)],b=sym[Math.floor(Math.random()*7)],c=sym[Math.floor(Math.random()*7)],line=`${a} | ${b} | ${c}`;
    if(a===b&&b===c){eco[senderId].coins+=bet*5;await reply(`🎰 *JACKPOT*\n${line}\n🏆 R${bet*5}\n💼 R${eco[senderId].coins}`)}
    else if(a===b||b===c||a===c){eco[senderId].coins+=bet*2;await reply(`🎰 *WIN*\n${line}\n✅ R${bet*2}\n💼 R${eco[senderId].coins}`)}
    else{eco[senderId].coins-=bet;await reply(`🎰 *LOST*\n${line}\n❌ R${bet}\n💼 R${eco[senderId].coins}`)}
    saveJson('economy.json',eco);continue;
   }
   const known=['menu','ping','alive','uptime','repo','sc','script','source','owner','botimage','botpic','botimg','antilink','antidelete','autoviewstatus','autoreact','antibot','autoread','alwaysonline','anticrash','antigcban','resetwarn','unwarn','delstatus','tagall','kick','sticker','google','search','g','imagine','draw','img','fb','facebook','ig','insta','instagram','tt','tiktok','ephoto','ephoto1','mode','licco','clearai','news','grammar','correct','sleep','wake','heist','rob','steal','balance','bal','coins','money','daily','haul','taxi','slots','slot','myid'];
   if(!commands.has(cmd)&&!known.includes(cmd)){
    const all=[...new Set([...commands.keys(),...known])];
    const lev=(a,b)=>{const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=0;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length]};
    let best=null,score=999;for(const c of all){const s=lev(cmd,c);if(s<score){score=s;best=c}}
    await reply(score<=2?`❌ *.${cmd}* Did you mean *.${best}*?`:`❌ *.${cmd}* Type *.menu*`);continue;
   }
   const plugin=commands.get(cmd);
   if(plugin){try{await plugin.execute({sock,from,m,reply,args,arg,command:cmd,body:text,OWNER,isOwner:isSudo,realOwner:isOwner,isSudo,senderId,senderNum,downloadContentFromMessage,commands,MENU,settings})}catch(e){console.log('Plugin error',cmd,e.message);await reply('Error: '+e.message).catch(()=>{})}continue}
   if(cmd==='menu'){try{await sock.sendMessage(from,{image:fs.readFileSync(BOT_IMAGE_PATH),caption:MENU},{quoted:m})}catch{await reply(MENU)}continue}
   if(cmd==='ping'){const s=Date.now(),sent=await sock.sendMessage(from,{text:'*DA-LICCO-MD Testing...* 💨'},{quoted:m});await sock.sendMessage(from,{text:`*DA-LICCO-MD ${Date.now()-s}ms 💨*`,edit:sent.key}).catch(()=>reply(`*${Date.now()-s}ms*`));continue}
   if(cmd==='uptime'){const sec=Math.floor(process.uptime());await reply(`⏱️ ${Math.floor(sec/86400)}d ${Math.floor(sec%86400/3600)}h ${Math.floor(sec%3600/60)}m ${sec%60}s`);continue}
   if(cmd==='alive'){const sec=Math.floor(process.uptime()),md=loadJson('mode.json',{mode:'public'});await reply(`🤖 *DA-LICCO MD*\n✅ Alive ${Math.floor(sec/3600)}h ${Math.floor(sec%3600/60)}m\n⚙️ ${md.mode.toUpperCase()}\n👑 Da Licco`);continue}
   if(['repo','sc','script','source'].includes(cmd)){await reply(`💻 https://github.com/DaliccoSakhile09/Da-Licco-MD`);continue}
   if(cmd==='owner'){await reply(`👑 *OWNER*\nDa Licco Sakhile\n📱 +${OWNER}\nhttps://wa.me/${OWNER}`);continue}
   if(['botimage','botpic','botimg'].includes(cmd)){try{await sock.sendMessage(from,{image:fs.readFileSync(BOT_IMAGE_PATH),caption:'🤖 *DA-LICCO MD*'},{quoted:m})}catch(e){await reply(e.message)}continue}
   if(cmd==='antilink'){
    if(!isSudo){await reply('❌ Owner/Sudo only');continue}
    if(!arg){await reply(`Antilink: ${settings.antilink?'ON':'OFF'} (${settings.antilinkAction})\n.antilink warn/kick/off`);continue}
    settings.antilink=arg!=='off';settings.antilinkAction=arg==='kick'?'kick':'warn';saveSettingsFile();
    await reply(`antilink ${settings.antilink?'ON '+settings.antilinkAction:'OFF'}`);continue;
   }
   if(['antidelete','autoviewstatus','autoreact','antibot','autoread','alwaysonline','anticrash','antigcban'].includes(cmd)){
    if(!isSudo){await reply('❌ Owner/Sudo only');continue}
    if(cmd==='anticrash'){settings.anticrash=arg!=='off';global.antiCrash=settings.anticrash}
    else if(cmd==='antigcban')settings.antigcban=arg!=='off';
    else settings[cmd]=arg==='on'||arg==='warn'||arg==='kick';
    saveSettingsFile();await reply(`${cmd} ${settings[cmd]?'ON ✅':'OFF ❌'}`);continue;
   }
   if(cmd==='resetwarn'||cmd==='unwarn'){
    if(!isSudo){await reply('❌ Owner/Sudo only');continue}
    const target=m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if(!target){await reply('.resetwarn @user');continue}
    linkWarns.delete(`${from}-${target}`);await reply('✅ Warn cleared');continue;
   }
   if(cmd==='delstatus'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}await sock.sendMessage('status@broadcast',{delete:m.key}).catch(()=>{});await reply('✅');continue}
   if(cmd==='tagall'&&from.endsWith('@g.us')){const meta=await sock.groupMetadata(from),mentions=meta.participants.map(p=>p.id);await sock.sendMessage(from,{text:'📢 *TAG ALL*\n'+mentions.map(x=>'@'+x.split('@')[0]).join('\n'),mentions});continue}
   if(cmd==='kick'&&from.endsWith('@g.us')){const target=m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0]||m.message.extendedTextMessage?.contextInfo?.participant;if(target)await sock.groupParticipantsUpdate(from,[target],'remove').catch(()=>{});continue}
   if(cmd==='sticker'){try{const img=m.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage||m.message.imageMessage;
     if(!img)await reply('Reply image .sticker');else await sock.sendMessage(from,{sticker:await dl(img,'image')},{quoted:m});}catch(e){await reply(e.message)}continue}
   if(['google','search','g'].includes(cmd)){
    const q=args.slice(1).join(' ');if(!q){await reply('🔍 .google Da Licco');continue}
    let ans=null;
    try{const r=await axios.get(`https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1`,{timeout:15000});ans=r.data?.AbstractText||r.data?.RelatedTopics?.[0]?.Text}catch{}
    if(!ans)try{const r=await axios.get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`,{timeout:15000});ans=r.data?.extract}catch{}
    if(!ans)try{const r=await axios.get(`https://text.pollinations.ai/${encodeURIComponent('Answer briefly: '+q)}?model=mistral`,{timeout:20000});ans=r.data}catch{}
    await reply(ans?`🔍 *${q}*\n\n${String(ans).slice(0,1500)}`:'❌ Nothing');continue;
   }
   if(['imagine','draw','img'].includes(cmd)){
    const prompt=args.slice(1).join(' ');if(!prompt){await reply('🎨 .imagine lion');continue}
    try{const r=await axios.get(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt+', high quality')}?width=1024&height=1024&seed=${Math.floor(Math.random()*9999999)}&model=flux&nologo=true`,{responseType:'arraybuffer',timeout:90000});
     await sock.sendMessage(from,{image:Buffer.from(r.data),caption:`🎨 ${prompt}`},{quoted:m});}catch{await reply('❌ Failed')}continue;
   }
   if(['fb','facebook','ig','insta','instagram','tt','tiktok'].includes(cmd)){
    const url=args[1];if(!url){await reply(`.${cmd} link`);continue}
    const api=cmd.startsWith('f')?'fbdl':cmd.startsWith('i')?'igdl':'tiktok';
    try{const r=await axios.get(`https://adeel-xtech-api.onrender.com/api/${api}?url=${encodeURIComponent(url)}`,{timeout:60000});
     const video=r.data?.result?.video||r.data?.result?.url||r.data?.video||r.data?.download;
     if(video)await sock.sendMessage(from,{video:{url:video},caption:`📥 ${cmd}`},{quoted:m});else await reply('❌ Failed');
    }catch{await reply('❌ Failed')}continue;
   }
   if(cmd==='ephoto'||cmd==='ephoto1'){
    const t=args.slice(1).join(' ');if(!t){await reply('✨ .ephoto Da Licco');continue}
    try{const r=await axios.get(`https://image.pollinations.ai/prompt/${encodeURIComponent('neon text "'+t+'" black background')}?width=1024&height=512&model=flux&nologo=true`,{responseType:'arraybuffer',timeout:90000});
     await sock.sendMessage(from,{image:Buffer.from(r.data),caption:'✨ *EPHOTO*'},{quoted:m});}catch{await reply('❌ Failed')}continue;
   }
  }catch(err){console.log('Handler error:',err.message)}}
 });
 return sock;
}
function waitForSocketReady(sock,timeoutMs=30000){
 return new Promise((resolve,reject)=>{
  if(sock.ws?.readyState===1)return resolve(true);
  const timer=setTimeout(()=>{sock.ev.off('connection.update',on);reject(new Error('Socket timeout'))},timeoutMs);
  const on=u=>{if(u.connection==='open'||u.connection==='connecting'||u.qr){clearTimeout(timer);sock.ev.off('connection.update',on);resolve(true)}};
  sock.ev.on('connection.update',on);
 });
}
app.post('/pair',async(req,res)=>{
 try{
  const number=String(req.body.number||'').replace(/[^0-9]/g,'');if(!number)return res.json({error:'Enter number'});
  let sock=sessions.get(number);
  if(sock&&sock.ws?.readyState===3){sessions.delete(number);sock=null}
  if(!sock)sock=await startBot(number);
  if(sock.authState.creds.registered&&sock.user?.id)return res.json({success:'Already linked'});
  await waitForSocketReady(sock);await new Promise(r=>setTimeout(r,2000));
  const code=await sock.requestPairingCode(number);return res.json({code});
 }catch(e){return res.json({error:e.message+' | CLEAR & RE-PAIR'})}
});
async function clearSession(number){global.pendingPair.delete(number);global.sleepingBots.delete(number);const sock=sessions.get(number);if(sock){try{sock.ws?.close()}catch{}sessions.delete(number)}await fs.remove(path.join(SESSION_DIR,number)).catch(()=>{})}
app.get('/clear/:number',async(req,res)=>{const n=String(req.params.number).replace(/[^0-9]/g,'');await clearSession(n);res.send('✅ Cleared '+n)});
app.post('/clear',async(req,res)=>{const n=String(req.body.number||'').replace(/[^0-9]/g,'');await clearSession(n);res.json({success:'Cleared'})});
app.get('/sessions',(req,res)=>res.json({count:sessions.size,sessions:[...sessions.keys()]}));
app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
app.listen(PORT,()=>console.log(`Da-licco MD running on ${PORT}`));
async function autoStartAll(){
 await fs.ensureDir(SESSION_DIR);
 const folders=fs.readdirSync(SESSION_DIR).filter(f=>{try{return fs.statSync(path.join(SESSION_DIR,f)).isDirectory()&&fs.existsSync(path.join(SESSION_DIR,f,'creds.json'))}catch{return false}});
 console.log(`🔄 Auto-starting ${folders.length}:`,folders);
 for(const num of folders){try{await startBot(num);await new Promise(r=>setTimeout(r,1000))}catch(e){console.log(e.message)}}
}
autoStartAll();
process.on('unhandledRejection',e=>console.log('Unhandled:',e?.message||e));
process.on('uncaughtException',e=>console.log('Uncaught:',e.message)); 
