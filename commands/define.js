const axios=require('axios');

module.exports={
 name:'define',
 alias:['definition','meaning'],
 category:'tools',
 desc:'Word definition',
 async execute({reply,args}){
  const word=(args[1]||'').trim().toLowerCase();
  if(!word){
   return reply('╭─「 DA-LICCO MD 👑 」\n│ 📖 *DEFINE*\n│ Usage: .define courage\n│ Example: .define resilience\n╰────────────────\n> Powered by DA-LICCO MD');
  }
  try{
   const r=await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,{timeout:20000});
   const entry=r.data?.[0];
   const meaning=entry?.meanings?.[0];
   const def=meaning?.definitions?.[0];
   if(!def)throw new Error('not found');
   const lines=[
    '╭─「 DA-LICCO MD 👑 」',
    `│ 📖 *${entry.word.toUpperCase()}*`,
    entry.phonetic?`│ 🔊 ${entry.phonetic}`:null,
    meaning.partOfSpeech?`│ 📌 ${meaning.partOfSpeech}`:null,
    `│ ${def.definition}`,
    def.example?`│ 💬 "${def.example}"`:null,
    '╰────────────────',
    '> Powered by DA-LICCO MD'
   ].filter(Boolean);
   await reply(lines.join('\n'));
  }catch(e){
   console.log('define error:',e.message);
   await reply(`❌ No definition found for *${word}*`);
  }
 }
};
