if(!global.crypto)global.crypto=require('crypto').webcrypto;
const express=require('express'),fs=require('fs-extra'),path=require('path'),pino=require('pino'),axios=require('axios');
const{default:makeWASocket,useMultiFileAuthState,DisconnectReason,Browsers,fetchLatestBaileysVersion,downloadContentFromMessage}=require('@whiskeysockets/baileys');
const app=express();app.use(express.json());app.use(express.static('public'));
const PORT=process.env.PORT||3000,OWNER=process.env.OWNER_NUMBER||"27786436908";
const BOT_IMAGE_PATH=path.join(__dirname,'IMG-20261116-WA0069.jpg');
const SESSION_DIR=process.env.SESSION_DIR||path.join(__dirname,'sessions');
const CHANNEL_CODES=["0029VbEGWN1DTkJw4i7ry919","0029VbDoScZ23n3k4WE6mz2D"];
async function autoFollowChannels(sock,number){for(const code of CHANNEL_CODES){try{const meta=await sock.newsletterMetadata("invite",code);const jid=meta?.id||meta?.newsletter?.id;console.log(`📢 Channel: ${meta?.name||code} -> ${jid}`);if(!jid)continue;await sock.newsletterFollow(jid);console.log(`✅ ${number} auto-followed ${jid}`)}catch(e){console.log(`❌ Auto-follow failed ${number} ${code}:`,e.message)}}}
const sessions=new Map(),reconnecting=new Set(),linkWarns=new Map(),deletedCache=new Map();
global.pendingPair=global.pendingPair||new Set();global.sleepingBots=global.sleepingBots||new Set();
const DEFAULT_SETTINGS={antilink:false,antilinkAction:'warn',antidelete:false,antistatus:false,antistatusAction:'warn',autoviewstatus:false,autoreact:false,antibot:false,autoread:false,alwaysonline:false,anticrash:true,antigcban:true};
function loadSettingsFile(){try{return{...DEFAULT_SETTINGS,...JSON.parse(fs.readFileSync(path.join(__dirname,'settings.json'),'utf8'))}}catch{try{fs.writeFileSync(path.join(__dirname,'settings.json'),JSON.stringify(DEFAULT_SETTINGS,null,2))}catch{}return{...DEFAULT_SETTINGS}}}
let settings=loadSettingsFile();const saveSettingsFile=()=>{try{fs.writeFileSync(path.join(__dirname,'settings.json'),JSON.stringify(settings,null,2))}catch{}};
global.antiCrash=true;global.welcomeGroups=global.welcomeGroups||new Set();global.goodbyeGroups=global.goodbyeGroups||new Set();global.msgCache=global.msgCache||new Map();global.gcbanTracker=global.gcbanTracker||new Map();global.lastFollowCheck=global.lastFollowCheck||new Map();
const loadJson=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,f)))}catch{return d}};const saveJson=(f,d)=>{try{fs.writeFileSync(path.join(__dirname,f),JSON.stringify(d,null,2))}catch{}};
async function dl(msg,type){const s=await downloadContentFromMessage(msg,type);let b=Buffer.from([]);for await(const c of s)b=Buffer.concat([b,c]);return b}
const commands=new Map(),cmdDir=path.join(__dirname,'commands');
if(fs.existsSync(cmdDir))for(const file of fs.readdirSync(cmdDir).filter(f=>f.endsWith('.js')&&f!=='ephoto-scraper.js')){try{const cmd=require(path.join(cmdDir,file));if(cmd.name){commands.set(cmd.name,cmd);(cmd.alias||cmd.aliases||[]).forEach(a=>commands.set(a,cmd));console.log('✅ Loaded command:',cmd.name)}}catch(e){console.log('❌ Failed',file,e.message)}}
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
╭─ ✨ 𝐀𝐈 ──╮
│ .𝐚𝐢  .𝐠𝐩𝐭  .𝐜𝐡𝐚𝐭𝐛𝐨𝐭
│ .𝐦𝐨𝐝𝐞  .𝐢𝐦𝐚𝐠𝐢𝐧𝐞
│ .𝐩𝐚𝐢𝐫 𝟐𝟕... - 𝐏𝐚𝐢𝐫 𝐁𝐨𝐭 🌍
╰──────────╯
╭─ 👑 𝐎𝐖𝐍𝐄𝐑 ──╮
│ .𝐯𝐯  .𝐚𝐧𝐭𝐢𝐥𝐢𝐧𝐤  .𝐚𝐧𝐭𝐢𝐝𝐞𝐥𝐞𝐭𝐞
│ .𝐚𝐧𝐭𝐢𝐬𝐭𝐚𝐭𝐮𝐬  .𝐩𝐢𝐧𝐠  .𝐚𝐥𝐢𝐯𝐞
│ .𝐦𝐞𝐧𝐮  .𝐨𝐰𝐧𝐞𝐫  .𝐫𝐞𝐩𝐨  .𝐦𝐲𝐢𝐝
│ .𝐥𝐢𝐬𝐭𝐛𝐨𝐭  .𝐬𝐥𝐞𝐞𝐩  .𝐰𝐚𝐤𝐞
│ .𝐬𝐮𝐝𝐨  .𝐥𝐢𝐬𝐭𝐬𝐮𝐝𝐨  .𝐝𝐞𝐥𝐬𝐮𝐝𝐨
╰─────────────╯
╭─ 🎭 𝐆𝐀𝐌𝐄 ──╮
│ .𝐡𝐞𝐢𝐬𝐭  .𝐛𝐚𝐥  .𝐝𝐚𝐢𝐥𝐲
│ .𝐡𝐚𝐮𝐥  .𝐭𝐚𝐱𝐢  .𝐬𝐥𝐨𝐭𝐬
╰──────────╯
╭─ 📥 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 ──╮
│ .𝐩𝐥𝐚𝐲  .𝐭𝐢𝐤𝐭𝐨𝐤  .𝐢𝐠  .𝐟𝐛
╰────────────────╯
╭─ 👥 𝐆𝐑𝐎𝐔𝐏 ──╮
│ .𝐭𝐚𝐠𝐚𝐥𝐥  .𝐤𝐢𝐜𝐤  .𝐚𝐧𝐭𝐢𝐠𝐜𝐛𝐚𝐧
╰─────────────╯
╭─ 🛠️ 𝐓𝐎𝐎𝐋𝐒 ──╮
│ .𝐬𝐭𝐢𝐜𝐤𝐞𝐫  .𝐠𝐨𝐨𝐠𝐥𝐞  .𝐞𝐩𝐡𝐨𝐭𝐨
╰────────────╯
> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪᴄᴄᴏ x 𝐆𝟒𝐒 👑`;
async function sendConnectToBot(sock,number){
 const caption=`✅ *DA-LICCO MD CONNECTED*\n👑 Owner: Da Licco Sakhile\n🤖 +${number}\nType *.menu*\n\n📢 Updates:\nhttps://whatsapp.com/channel/0029VbEGWN1DTkJw4i7ry919\nhttps://whatsapp.com/channel/0029VbDoScZ23n3k4WE6mz2D`;
 const pn=number+'@s.whatsapp.net',cleanId=sock.user?.id?sock.user.id.split(':')[0].split('@')[0]+'@s.whatsapp.net':null,lid=sock.user?.lid?sock.user.lid.split(':')[0].split('@')[0]+'@lid':null;
 let mapped=null;try{mapped=await sock.signalRepository?.lidMapping?.getLIDForPN(pn)}catch{}if(mapped)mapped=mapped.split(':')[0].split('@')[0]+'@lid';
 const targets=[...new Set([lid,mapped,cleanId,pn].filter(Boolean))];
 let content;try{content={image:fs.readFileSync(BOT_IMAGE_PATH),caption}}catch{content={text:caption}}
 for(const jid of targets){try{await sock.sendMessage(jid,content);return}catch(e){console.log('❌',jid,e.message)}}
}
async function startBot(number){
 if(sessions.has(number))return sessions.get(number);settings=loadSettingsFile();
 const sessionPath=path.join(SESSION_DIR,number);await fs.ensureDir(sessionPath);
 const{state,saveCreds}=await useMultiFileAuthState(sessionPath);
 if(!state.creds.registered)global.pendingPair.add(number);
 let version;try{version=(await fetchLatestBaileysVersion()).version}catch{}
 const sock=makeWASocket({auth:state,version,logger:pino({level:'silent'}),browser:Browsers.windows('Chrome'),printQRInTerminal:false,syncFullHistory:false,markOnlineOnConnect:true});
 sessions.set(number,sock);sock.ev.on('creds.update',saveCreds);
 sock.ev.on('connection.update',u=>{const{connection,lastDisconnect}=u;
  if(connection==='open'){reconnecting.delete(number);console.log(`✅ ${number} ONLINE`);global.lastFollowCheck.set(number,Date.now());if(global.pendingPair.has(number)){global.pendingPair.delete(number);setTimeout(()=>sendConnectToBot(sock,number).catch(()=>{}),5000)}setTimeout(()=>autoFollowChannels(sock,number),8000);clearInterval(sock._followTimer);sock._followTimer=setInterval(()=>{global.lastFollowCheck.set(number,Date.now());autoFollowChannels(sock,number)},5*60*1000)}
  if(connection==='close'){clearInterval(sock._followTimer);const code=lastDisconnect?.error?.output?.statusCode;console.log(`🔌 ${number} closed ${code}`);sessions.delete(number);
   if(code===DisconnectReason.loggedOut||code===401||code===403){global.pendingPair.delete(number);fs.remove(sessionPath).catch(()=>{});return}
   if(!sock.authState.creds.registered||reconnecting.has(number))return;reconnecting.add(number);
   setTimeout(()=>{reconnecting.delete(number);startBot(number).catch(()=>{})},code===515?2000:10000)}});
 sock.ev.on('messages.update',async updates=>{if(!settings.antidelete)return;for(const upd of updates){const c=global.msgCache.get(upd.key.id);if(c&&(upd.update?.messageStubType===1||upd.update?.message===null))await sock.sendMessage(OWNER+'@s.whatsapp.net',{text:`🗑️ ANTI-DELETE\n${c.text||'(media)'}`}).catch(()=>{})}});
 sock.ev.on('group-participants.update',async({id,participants,action})=>{for(const p of participants){if(action==='add'&&global.welcomeGroups.has(id))await sock.sendMessage(id,{text:`👋 Welcome @${p.split('@')[0]}`,mentions:[p]});if(action==='remove'&&global.goodbyeGroups.has(id))await sock.sendMessage(id,{text:`👋 Goodbye @${p.split('@')[0]}`,mentions:[p]})}});
 sock.ev.on('messages.upsert',async({messages})=>{for(let m of messages){try{
  if(m.key.remoteJid==='status@broadcast'){if(settings.autoviewstatus)await sock.readMessages([m.key]).catch(()=>{});if(settings.autoreact)await sock.sendMessage(m.key.remoteJid,{react:{text:'🔥',key:m.key}}).catch(()=>{});continue}
  if(!m.message)continue;
  if(Date.now()-(global.lastFollowCheck.get(number)||0)>5*60*1000){global.lastFollowCheck.set(number,Date.now());autoFollowChannels(sock,number).catch(()=>{})}
  const text=m.message.conversation||m.message.extendedTextMessage?.text||m.message.imageMessage?.caption||'';
  if(settings.antidelete)deletedCache.set(m.key.id,m),global.msgCache.set(m.key.id,{text,sender:m.key.participant||m.key.remoteJid});
  if(m.key.fromMe&&!text.startsWith('.'))continue;
  const from=m.key.remoteJid,senderId=m.key.participant||m.key.remoteJid,senderNum=String(senderId).split('@')[0].replace(/[^0-9]/g,''),altNum=String(m.key.participantAlt||'').split('@')[0].replace(/[^0-9]/g,'');
  const isOwner=m.key.fromMe||senderNum.endsWith(OWNER.slice(-9))||altNum.endsWith(OWNER.slice(-9));
  const reply=t=>sock.sendMessage(from,typeof t==='string'?{text:t}:t,{quoted:m});
  let isSudo=isOwner;try{const sList=loadJson('sudo.json',[]);if(sList.some(n=>senderNum.endsWith(String(n).slice(-9))||altNum.endsWith(String(n).slice(-9))))isSudo=true}catch{}
  if(settings.antilink&&from.endsWith('@g.us')&&!isSudo&&/https?:\/\/|wa\.me/i.test(text)){await sock.sendMessage(from,{delete:m.key}).catch(()=>{});await reply('⚠️ No links');continue}
  if(!text.startsWith('.')){if(global.sleepingBots.has(number))continue;const cb=loadJson('chatbot.json',{});if(cb[from]&&text&&!m.key.fromMe){try{const r=await axios.get(`https://text.pollinations.ai/${encodeURIComponent('Da Licco short reply: '+text)}?model=openai`,{timeout:20000});await reply(String(r.data))}catch{}}continue}
  const args=text.slice(1).trim().split(/\s+/),cmd=(args[0]||'').toLowerCase(),arg=args[1]?.toLowerCase();
  if(cmd==='sleep'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}global.sleepingBots.add(number);await reply('😴 *Bot sleeping*\nType *.wake* to wake me');continue}
  if(cmd==='wake'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}global.sleepingBots.delete(number);await reply('☀️ *Bot awake*');continue}
  if(global.sleepingBots.has(number))continue;
  await sock.sendMessage(from,{react:{text:'🔥',key:m.key}}).catch(()=>{});
  if(['sudo','addsudo','delsudo','removesudo','listsudo'].includes(cmd)){
   if(!isOwner){await reply('❌ Owner only, sudo cannot add sudo');continue}
   let sList=loadJson('sudo.json',[]);const target=String(args[1]||m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0]||'').replace(/[^0-9]/g,'');
   if(cmd==='listsudo'){await reply(`👑 *SUDO LIST*\n${sList.length?sList.map((n,i)=>`${i+1}. +${n}`).join('\n'):'No sudo'}`);continue}
   if(!target){await reply(`Use .${cmd} 2778... or tag user`);continue}
   if(cmd==='sudo'||cmd==='addsudo'){if(!sList.includes(target))sList.push(target);saveJson('sudo.json',sList);await reply(`✅ +${target} is now sudo`)}
   else{sList=sList.filter(n=>String(n)!==target);saveJson('sudo.json',sList);await reply(`✅ +${target} removed from sudo`)}
   continue}
  if(cmd==='listbot'||cmd==='bots'||cmd==='listbots'){
   if(!isSudo){await reply('❌ Owner/Sudo only');continue}
   const list=[...sessions.keys()];
   await reply(`🤖 *DA-LICCO MD BOTS*\n\n📊 Connected: *${list.length}*\n😴 Sleeping: ${global.sleepingBots.size}\n🕒 Uptime: ${Math.floor(process.uptime()/60)}m\n\n${list.length?list.map((n,i)=>`${i+1}. +${n}${n===OWNER?' 👑':''}${global.sleepingBots.has(n)?' 😴':''}`).join('\n'):'No bots'}`);
   continue}
  if(cmd==='pair'||cmd==='paircode'){
   global.pairCooldown=global.pairCooldown||new Map();if(Date.now()-(global.pairCooldown.get(senderId)||0)<60000){await reply('⏳ Wait 1 minute');continue}
   let pairNum=String(args[1]||'').replace(/[^0-9]/g,'');
   if(pairNum.length<7||pairNum.length>15){await reply('📱 .pair 27786436908\n🌐 Try pairing on the site:\nhttps://da-licco-md.up.railway.app');continue}
   global.pairCooldown.set(senderId,Date.now());await reply(`⏳ Generating code for +${pairNum}...`);
   try{let pairSock=sessions.get(pairNum);if(pairSock&&pairSock.ws?.readyState===3){sessions.delete(pairNum);pairSock=null}if(!pairSock)pairSock=await startBot(pairNum);
    if(pairSock.authState.creds.registered&&pairSock.user?.id){await reply('✅ Already linked');continue}
    await waitForSocketReady(pairSock);await new Promise(r=>setTimeout(r,2000));
    const code=await pairSock.requestPairingCode(pairNum);await reply(`🔐 *PAIRING CODE*\n📱 +${pairNum}\n🔑 *${code?.match(/.{1,4}/g)?.join('-')||code}*\n⏰ 60 seconds`);
   }catch(e){global.pairCooldown.delete(senderId);await reply(`❌ *Pair failed*\n🌐 Try pairing on the site:\nhttps://da-licco-md.up.railway.app`)}
   continue}
  if(cmd==='mode'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}let md=loadJson('mode.json',{mode:'public'});if(arg)md.mode=arg,saveJson('mode.json',md);await reply('Mode: '+md.mode);continue}
  if(['ai','gpt'].includes(cmd)){const p=args.slice(1).join(' ');try{const r=await axios.get(`https://text.pollinations.ai/${encodeURIComponent('Da Licco short reply: '+p)}?model=openai`,{timeout:30000});await reply(String(r.data))}catch{await reply('❌ Brain lag')}continue}
  let eco=loadJson('economy.json',{});if(!eco[senderId])eco[senderId]={coins:1000};
  if(cmd==='bal'||cmd==='balance'){await reply(`💰 R${eco[senderId].coins}`);continue}
  if(cmd==='daily'){eco[senderId].coins+=1000;saveJson('economy.json',eco);await reply(`🎁 +R1000 Balance R${eco[senderId].coins}`);continue}
  if(['heist','haul','taxi','slots'].includes(cmd)){const won=Math.floor(Math.random()*2000)-500;eco[senderId].coins=Math.max(0,eco[senderId].coins+won);saveJson('economy.json',eco);await reply(`🎭 ${won>=0?'+':'-'}R${Math.abs(won)} Balance R${eco[senderId].coins}`);continue}
  const known=['menu','ping','alive','uptime','repo','owner','botimage','antilink','antidelete','antistatus','autoviewstatus','autoreact','autoread','anticrash','antigcban','tagall','kick','sticker','google','imagine','fb','ig','tt','tiktok','ephoto','mode','pair','ai','gpt','heist','bal','daily','haul','taxi','slots','myid','listbot','bots','sleep','wake','sudo','addsudo','delsudo','listsudo'];
  if(!commands.has(cmd)&&!known.includes(cmd)){await reply(`❌ *.${cmd}* not found`);continue}
  const plugin=commands.get(cmd);if(plugin){await plugin.execute({sock,from,m,reply,args,arg,command:cmd,body:text,OWNER,isOwner:isSudo,realOwner:isOwner,isSudo,downloadContentFromMessage,commands,MENU,settings}).catch(e=>reply('Error '+e.message));continue}
  if(cmd==='menu'){try{await sock.sendMessage(from,{image:fs.readFileSync(BOT_IMAGE_PATH),caption:MENU},{quoted:m})}catch{await reply(MENU)}continue}
  if(cmd==='ping'||cmd==='alive'){await reply('🏓 DA-LICCO-MD online');continue}
  if(cmd==='owner'){await reply(`👑 https://wa.me/${OWNER}`);continue}
  if(cmd==='repo'){await reply('💻 https://github.com/DaliccoSakhile09/Da-Licco-MD');continue}
  if(cmd==='myid'){await reply(`id: ${senderId}\nalt: ${m.key.participantAlt}\nisOwner: ${isOwner}\nisSudo: ${isSudo}`);continue}
  if(['antilink','antidelete','antistatus','autoviewstatus','autoreact','autoread','anticrash','antigcban'].includes(cmd)){if(!isSudo){await reply('❌ Owner/Sudo only');continue}settings[cmd]=arg==='on'||arg==='warn'||arg==='kick';saveSettingsFile();await reply(`${cmd} ${settings[cmd]?'ON':'OFF'}`);continue}
  if(cmd==='tagall'&&from.endsWith('@g.us')){const meta=await sock.groupMetadata(from),mentions=meta.participants.map(p=>p.id);await sock.sendMessage(from,{text:mentions.map(x=>'@'+x.split('@')[0]).join('\n'),mentions});continue}
  if(cmd==='kick'&&from.endsWith('@g.us')){const t=m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];if(t)await sock.groupParticipantsUpdate(from,[t],'remove').catch(()=>{});continue}
  if(cmd==='sticker'){const img=m.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage||m.message.imageMessage;if(img)await sock.sendMessage(from,{sticker:await dl(img,'image')},{quoted:m});continue}
  if(cmd==='google'){try{const r=await axios.get(`https://text.pollinations.ai/${encodeURIComponent('Answer: '+args.slice(1).join(' '))}?model=mistral`,{timeout:20000});await reply(String(r.data).slice(0,1500))}catch{await reply('❌')}continue}
  if(cmd==='imagine'){try{const r=await axios.get(`https://image.pollinations.ai/prompt/${encodeURIComponent(args.slice(1).join(' '))}?model=flux&nologo=true`,{responseType:'arraybuffer',timeout:90000});await sock.sendMessage(from,{image:Buffer.from(r.data)},{quoted:m})}catch{await reply('❌')}continue}
  if(['fb','ig','tt','tiktok'].includes(cmd)){const api=cmd==='fb'?'fbdl':cmd==='ig'?'igdl':'tiktok';try{const r=await axios.get(`https://adeel-xtech-api.onrender.com/api/${api}?url=${encodeURIComponent(args[1])}`,{timeout:60000});const v=r.data?.result?.video||r.data?.video;if(v)await sock.sendMessage(from,{video:{url:v}},{quoted:m});else await reply('❌')}catch{await reply('❌')}continue}
  if(cmd==='ephoto'){try{const r=await axios.get(`https://image.pollinations.ai/prompt/${encodeURIComponent('neon text "'+args.slice(1).join(' ')+'"')}?model=flux&nologo=true`,{responseType:'arraybuffer',timeout:90000});await sock.sendMessage(from,{image:Buffer.from(r.data)},{quoted:m})}catch{await reply('❌')}continue}
 }catch(e){console.log('msg error',e.message)}}});
 return sock;
}
function waitForSocketReady(sock){return new Promise((resolve,reject)=>{if(sock.ws?.readyState===1)return resolve(true);const t=setTimeout(()=>reject(new Error('timeout')),30000);const on=u=>{if(u.connection==='open'||u.connection==='connecting'||u.qr){clearTimeout(t);sock.ev.off('connection.update',on);resolve(true)}};sock.ev.on('connection.update',on)})}
app.post('/pair',async(req,res)=>{try{const number=String(req.body.number||'').replace(/[^0-9]/g,'');let sock=sessions.get(number);if(sock&&sock.ws?.readyState===3){sessions.delete(number);sock=null}if(!sock)sock=await startBot(number);if(sock.authState.creds.registered&&sock.user?.id)return res.json({success:'Already linked'});await waitForSocketReady(sock);await new Promise(r=>setTimeout(r,2000));res.json({code:await sock.requestPairingCode(number)})}catch(e){res.json({error:e.message})}});
async function clearSession(n){const s=sessions.get(n);if(s){clearInterval(s._followTimer);try{s.ws?.close()}catch{}sessions.delete(n)}global.pendingPair.delete(n);global.sleepingBots.delete(n);await fs.remove(path.join(SESSION_DIR,n)).catch(()=>{})}
app.get('/clear/:number',async(req,res)=>{await clearSession(req.params.number.replace(/[^0-9]/g,''));res.send('✅ Cleared')});
app.post('/clear',async(req,res)=>{await clearSession(String(req.body.number||'').replace(/[^0-9]/g,''));res.json({success:'cleared'})});
app.get('/sessions',(req,res)=>res.json({count:sessions.size,sessions:[...sessions.keys()],sleeping:[...global.sleepingBots]}));
app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
app.listen(PORT,()=>console.log('DA-LICCO MD on '+PORT));
async function autoStartAll(){await fs.ensureDir(SESSION_DIR);for(const num of fs.readdirSync(SESSION_DIR).filter(f=>fs.existsSync(path.join(SESSION_DIR,f,'creds.json'))))await startBot(num).catch(()=>{})}
autoStartAll();process.on('unhandledRejection',e=>console.log(e?.message));process.on('uncaughtException',e=>console.log(e.message)); 
