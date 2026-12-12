const axios = require('axios');
module.exports = {
  name: 'news',
  alias: ['sanews', 'sanew'],
  category: 'search',
  desc: 'SA news for whole South Africa',
  async execute({ reply, args }) {
    // .news / .news sport / .news Durban / .news Cape Town / .news Gauteng
    const q = args.slice(1).join(' ') || 'South Africa';
    const isProvince = ['gauteng','kzn','kwazulu','western cape','eastern cape','limpopo','mpumalanga','north west','free state','northern cape','durban','johannesburg','cape town','pretoria','polokwane','bloemfontein','gqeberha','port elizabeth','east london','nelspruit','pietermaritzburg','richards bay','stanger'].includes(q.toLowerCase());
    try {
      const searchQ = isProvince ? `${q} news today South Africa` : `${q} news today`;
      const res = await axios.get(`https://api.duckduckgo.com/?q=${encodeURIComponent(searchQ)}&format=json&no_html=1`, { timeout: 12000 });
      let out = '';
      if (res.data?.RelatedTopics?.length) {
        out = res.data.RelatedTopics.slice(0, 5).map((t, i) => `${i+1}. ${t.Text || t.Name || ''}`).join('\n\n');
      }
      if (!out) out = `No live news found for "${q}". Try .news sport / .news Durban / .news Gauteng`;
      await reply(`📰 *SA NEWS | G4S - SOUTH AFRICA*\n\n🔍 ${q} | 🇿🇦 South Africa\n\n${out.slice(0, 1500)}\n\nTry: .news sport | .news Durban | .news Cape Town | .news Gauteng | .news KZN\n\nTry .help for more info.\n\n> _Powered by Da Licco x G4S - South Africa_`);
    } catch {
      await reply(`❌ News busy, try again.\n\nTry .help for more info.`);
    }
  }
};
