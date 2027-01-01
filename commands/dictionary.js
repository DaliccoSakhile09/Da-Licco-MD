const axios = require('axios');

const OFFLINE = {
  hello:{af:'hallo',zu:'sawubona',xh:'molo',nso:'thobela',st:'dumela',tn:'dumela',ts:'avuxeni',ve:'ndo',nr:'lotjhani',ss:'sawubona'},
  love:{af:'liefde',zu:'uthando',xh:'uthando',nso:'lerato',st:'lerato',tn:'lorato',ts:'rirhandzu',ve:'lufuno',nr:'uthando',ss:'lutsandvo'},
  water:{af:'water',zu:'amanzi',xh:'amanzi',nso:'meetse',st:'metsi',tn:'metsi',ts:'mati',ve:'madi',nr:'amanzi',ss:'emanti'},
  food:{af:'kos',zu:'ukudla',xh:'ukutya',nso:'dijo',st:'dijo',tn:'dijo',ts:'swakudya',ve:'zwiliwa',nr:'ukudla',ss:'kudla'},
  friend:{af:'vriend',zu:'umngane',xh:'umhlobo',nso:'mogwera',st:'motswalle',tn:'tsala',ts:'munghana',ve:'khonani',nr:'umngani',ss:'umngani'},
  money:{af:'geld',zu:'imali',xh:'imali',nso:'tšhelete',st:'tjhelete',tn:'madi',ts:'mali',ve:'tshelede',nr:'imali',ss:'imali'},
  house:{af:'huis',zu:'indlu',xh:'indlu',nso:'ntlo',st:'ntlo',tn:'ntlo',ts:'yindlu',ve:'nndu',nr:'indlu',ss:'indlu'},
  mother:{af:'ma',zu:'umama',xh:'umama',nso:'mme',st:'mme',tn:'mme',ts:'manana',ve:'mme',nr:'umma',ss:'make'},
  father:{af:'pa',zu:'ubaba',xh:'utata',nso:'papa',st:'ntate',tn:'rre',ts:'tatana',ve:'khotsi',nr:'ubaba',ss:'babe'},
  thank:{af:'dankie',zu:'ngiyabonga',xh:'enkosi',nso:'ke a leboga',st:'ke a leboha',tn:'ke a leboga',ts:'ndza khensa',ve:'ndo livhuwa',nr:'ngiyabonga',ss:'ngiyabonga'},
  good:{af:'goed',zu:'kuhle',xh:'kuhle',nso:'botse',st:'monate',tn:'monate',ts:'kahle',ve:'vhudi',nr:'kuhle',ss:'kuhle'},
  bad:{af:'sleg',zu:'kubi',xh:'kubi',nso:'mpe',st:'mpe',tn:'maswe',ts:'ku biha',ve:'khavhi',nr:'kubi',ss:'kubhi'},
  king:{af:'koning',zu:'inkosi',xh:'ukumkani',nso:'kgoši',st:'morena',tn:'kgosi',ts:'hosi',ve:'khosi',nr:'ikosi',ss:'inkhosi'},
  brother:{af:'broer',zu:'umfowethu',xh:'umzalwana',nso:'morwarre',st:'moena',tn:'morwarre',ts:'makwavo',ve:'murathu',nr:'umfowethu',ss:'umfowetfu'},
  sister:{af:'suster',zu:'udadewethu',xh:'udadewethu',nso:'kgaetšedi',st:'kgaitsedi',tn:'kgaitsadi',ts:'makwavo wa xisati',ve:'murathu wa musadzi',nr:'udadewethu',ss:'dzadze'},
  sun:{af:'son',zu:'ilanga',xh:'ilanga',nso:'letšatši',st:'letsatsi',tn:'letsatsi',ts:'dyambu',ve:'duvha',nr:'ilanga',ss:'lilanga'},
  moon:{af:'maan',zu:'inyanga',xh:'inyanga',nso:'kgwedi',st:'kgwedi',tn:'kgwedi',ts:'nwedzi',ve:'nwedzi',nr:'inyanga',ss:'inyanga'},
  dog:{af:'hond',zu:'inja',xh:'inja',nso:'mpša',st:'ntja',tn:'ntša',ts:'mbyana',ve:'mmbwa',nr:'inja',ss:'inja'},
  cat:{af:'kat',zu:'ikati',xh:'ikati',nso:'katse',st:'katse',tn:'katse',ts:'xikatsi',ve:'katsi',nr:'ikati',ss:'likati'},
  school:{af:'skool',zu:'isikole',xh:'isikolo',nso:'sekolo',st:'sekolo',tn:'sekolo',ts:'xikolo',ve:'tshikolo',nr:'isikolo',ss:'sikolo'}
};
const LANGS={english:'en',en:'en',afrikaans:'af',af:'af',zulu:'zu',isizulu:'zu',zu:'zu',xhosa:'xh',isixhosa:'xh',xh:'xh',sepedi:'nso',pedi:'nso',nso:'nso',sesotho:'st',sotho:'st',st:'st',setswana:'tn',tswana:'tn',tn:'tn',tsonga:'ts',xitsonga:'ts',ts:'ts',venda:'ve',tshivenda:'ve',ve:'ve',ndebele:'nr',isindebele:'nr',nr:'nr',swati:'ss',siswati:'ss',ss:'ss',french:'fr',fr:'fr',portuguese:'pt',pt:'pt',spanish:'es',es:'es',german:'de',de:'de',italian:'it',it:'it',hindi:'hi',hi:'hi',arabic:'ar',ar:'ar',chinese:'zh',zh:'zh',japanese:'ja',ja:'ja',korean:'ko',ko:'ko',russian:'ru',ru:'ru',swahili:'sw',sw:'sw',shona:'sn',sn:'sn',sasl:'sasl',sign:'sasl'};
const NAMES={en:'English',af:'Afrikaans',zu:'isiZulu',xh:'isiXhosa',nso:'Sepedi',st:'Sesotho',tn:'Setswana',ts:'Xitsonga',ve:'Tshivenda',nr:'isiNdebele',ss:'siSwati',sasl:'SASL 🇿🇦',fr:'French',pt:'Portuguese',es:'Spanish',de:'German',it:'Italian',hi:'Hindi',ar:'Arabic',zh:'Chinese',ja:'Japanese',ko:'Korean',ru:'Russian',sw:'Swahili',sn:'Shona'};

async function translate(word,code){
  if(code==='en')return word;
  if(OFFLINE[word]?.[code])return OFFLINE[word][code];
  try{
    const g=await axios.get(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${code}&dt=t&q=${encodeURIComponent(word)}`,{timeout:8000});
    if(g.data?.[0]?.[0]?.[0])return g.data[0][0][0];
  }catch{}
  try{
    const t=await axios.get(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|${code}`,{timeout:8000});
    const tr=t.data?.responseData?.translatedText;
    if(tr&&!/MYMEMORY WARNING/i.test(tr))return tr;
  }catch{}
  return word;
}

module.exports={
  name:'dictionary',
  alias:['dict','dic','word','translate','define','meaning','def'],
  category:'tools',
  desc:'Dictionary - SA languages + popular world languages',
  async execute({reply,args}){
    let parts=[...(args||[])];
    if(['dictionary','dict','dic','word','translate','define','meaning','def'].includes(parts[0]?.toLowerCase()))parts.shift();
    if(!parts.length)return reply(`📖 *DICTIONARY*\n\nUsage:\n.dictionary hello\n.dictionary hello zulu\n.dictionary love french\n.dictionary hello all\n\n🇿🇦 *SA:* Afrikaans, isiZulu, isiXhosa, Sepedi, Sesotho, Setswana, Xitsonga, Tshivenda, isiNdebele, siSwati, SASL\n🌍 *Popular:* French, Portuguese, Spanish, German, Italian, Hindi, Arabic, Chinese, Japanese, Korean, Russian, Swahili, Shona\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪ𝗰𝗰𝗼 👑`);

    let target='en',showAll=false;
    const last=parts[parts.length-1].toLowerCase();
    if(last==='all'){showAll=true;parts.pop()}
    else if(parts.length>1&&LANGS[last]){target=LANGS[last];parts.pop()}
    const word=parts.join(' ').trim().toLowerCase();
    if(!word)return reply('📖 What word? Example: `.dictionary hello zulu`');

    if(target==='sasl')return reply(`📖 *DICTIONARY*\n\nWord: ${word}\nLanguage: SASL 🇿🇦\n\nSASL is visual sign language, no written word for "${word}".\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪ𝗰𝗰𝗼 👑`);

    let meaning='';
    try{
      const r=await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,{timeout:8000});
      const d=r.data?.[0];
      const phonetic=d?.phonetic||d?.phonetics?.find(p=>p.text)?.text||'';
      meaning=(d?.meanings||[]).slice(0,2).map(m=>`*${m.partOfSpeech}*\n${m.definitions.slice(0,2).map((x,i)=>`${i+1}. ${x.definition}${x.example?`\n_"${x.example}"_`:''}`).join('\n')}`).join('\n\n');
      if(phonetic)meaning=`Pronunciation: ${phonetic}\n\n${meaning}`;
    }catch{}

    if(showAll){
      const codes=['af','zu','xh','nso','st','tn','ts','ve','nr','ss'];
      const lines=await Promise.all(codes.map(async c=>`${NAMES[c]}: ${await translate(word,c)}`));
      return reply(`📖 *DICTIONARY - ALL SA*\n\nWord: ${word}\n${meaning?`\n${meaning}\n`:''}\n🇿🇦 *SA Languages:*\n${lines.join('\n')}\nSASL: Sign language 🇿🇦\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪ𝗰𝗰𝗼 👑`);
    }

    const translated=await translate(word,target);
    if(!meaning&&translated===word&&target==='en')return reply(`❌ No meaning found for *${word}*`);
    return reply(`📖 *DICTIONARY*\n\nWord: ${word}\nLanguage: ${NAMES[target]||target}\nTranslation: ${translated}\n${meaning?`\n${meaning}\n`:''}\n🇿🇦 Try: .dictionary ${word} all\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪ𝗰𝗰𝗼 👑`);
  }
};
