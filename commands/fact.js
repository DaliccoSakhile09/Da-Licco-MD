const facts=[
'Honey never spoils. Archaeologists found 3000 year old honey in Egyptian tombs, still edible.',
'Octopuses have three hearts and blue blood.',
'Bananas are berries, strawberries are not.',
'Sharks existed before trees.',
'Wombat poop is cube shaped.',
'Sea otters hold hands while sleeping so they do not drift apart.',
'A day on Venus is longer than a year on Venus.',
'Hot water can freeze faster than cold water. It is called the Mpemba effect.',
'Your nose can remember 50000 different scents.',
'Cows have best friends and get stressed when separated.',
'The Eiffel Tower grows about 15cm taller in summer from heat expansion.',
'Penguins propose to their mates with a pebble.',
'There are more possible chess games than atoms in the observable universe.',
'Koalas have fingerprints almost identical to humans.',
'A group of flamingos is called a flamboyance.',
'Mantis shrimp can punch with the force of a bullet.',
'Scotland national animal is the unicorn.',
'Avocados are fruit, not vegetables.',
'The heart of a blue whale is the size of a small car.',
'Sloths can hold their breath longer than dolphins.',
'Human teeth are the only part of the body that cannot heal itself.',
'The first oranges were green, not orange.',
'Sea turtles can breathe through their butts.',
'A bolt of lightning is five times hotter than the surface of the sun.',
'Butterflies taste with their feet.',
'The unicorn is mentioned in the Bible 9 times in old translations.',
'Peanuts are one of the ingredients in dynamite.',
'Your body produces 25 million new cells every second.',
'Crocodiles cannot stick their tongue out.',
'The Great Wall of China is held together with sticky rice mortar.',
];
const bags=new Map();
function nextFact(chat){
 let bag=bags.get(chat);
 if(!bag||!bag.length){
  bag=[...facts.keys()];
  for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
  bags.set(chat,bag);
 }
 return facts[bag.pop()];
}
module.exports={
 name:'fact',
 alias:['facts','didyouknow'],
 category:'fun',
 desc:'Random fact, no repeat',
 async execute({from,reply}){
  await reply(`╭─「 DA-LICCO MD 👑 」\n│ 🧠 *DID YOU KNOW?*\n│ ${nextFact(from)}\n╰────────────────\n> Powered by DA-LICCO MD`);
 }
};
