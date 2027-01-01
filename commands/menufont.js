function offsetFont(text,upper,lower,digit){
 return [...text].map(c=>{
  if(c>='A'&&c<='Z')return String.fromCodePoint(upper+c.charCodeAt(0)-65);
  if(c>='a'&&c<='z')return String.fromCodePoint(lower+c.charCodeAt(0)-97);
  if(c>='0'&&c<='9'&&digit)return String.fromCodePoint(digit+c.charCodeAt(0)-48);
  return c;
 }).join('');
}
const smallCaps={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ꜰ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
const fonts=[
 {name:'Bold Sans',fn:t=>offsetFont(t,0x1D5D4,0x1D5EE,0x1D7EC)},
 {name:'Italic Sans',fn:t=>offsetFont(t,0x1D608,0x1D622,0)},
 {name:'Monospace',fn:t=>offsetFont(t,0x1D670,0x1D68A,0x1D7F6)},
 {name:'Fullwidth',fn:t=>offsetFont(t,0xFF21,0xFF41,0xFF10)},
 {name:'Circled',fn:t=>[...t].map(c=>{
   if(c>='A'&&c<='Z')return String.fromCodePoint(0x24B6+c.charCodeAt(0)-65);
   if(c>='a'&&c<='z')return String.fromCodePoint(0x24D0+c.charCodeAt(0)-97);
   if(c==='0')return '⓪';
   if(c>='1'&&c<='9')return String.fromCodePoint(0x2460+c.charCodeAt(0)-49);
   return c}).join('')},
 {name:'Small Caps',fn:t=>[...t.toLowerCase()].map(c=>smallCaps[c]||c).join('')},
 {name:'Bold Serif',fn:t=>offsetFont(t,0x1D400,0x1D41A,0x1D7CE)},
];
function style(text,index=1){
 const font=fonts[index-1]||fonts[0];
 return font.fn(String(text||''));
}
module.exports={
 name:'menufont',
 alias:['menufonts','fontlist'],
 category:'tools',
 desc:'Font list',
 style,
 fonts,
 async execute({reply,args}){
  const sample=args.slice(1).join(' ')||'Da Licco 123';
  const lines=fonts.map((f,i)=>`│ ${i+1}. ${f.name}: ${f.fn(sample)}`);
  await reply(['╭─「 DA-LICCO MD 👑 」','│ ✨ *FONT LIST*',...lines,'│ Usage: .fancy 2 '+sample,'╰────────────────','> Powered by DA-LICCO MD'].join('\n'));
 }
};
