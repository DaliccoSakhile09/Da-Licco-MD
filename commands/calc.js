module.exports = {
  name: 'calc',
  alias: ['calculator', 'calculate', 'math'],
  description: 'Calculate maths',
  category: 'tools',

  async execute({ reply, args, body }) {
    let expr = '';
    if (Array.isArray(args) && args.length > 1) {
      expr = args.slice(1).join(' ');
    } else if (body) {
      expr = String(body).replace(/^\.?\w+\s*/, '');
    }
    expr = expr.trim().replace(/,/g, '').replace(/x/gi, '*').replace(/÷/g, '/');

    if (!expr) return reply('Usage: .calc 250*4+100');
    if (!/^[0-9+\-*/().%\s^]+$/.test(expr)) {
      return reply('❌ Numbers only: + - * / % ^ ( )');
    }

    try {
      const safe = expr.replace(/\^/g, '**');
      const result = Function(`"use strict"; return (${safe})`)();
      if (typeof result !== 'number' || !isFinite(result)) {
        return reply('❌ Invalid calculation');
      }
      const clean = Number.isInteger(result)
        ? result.toLocaleString('en-US')
        : parseFloat(result.toFixed(8)).toLocaleString('en-US');

      return reply(
        `🧮 *CALCULATOR*\n\n` +
        `📝 ${expr}\n` +
        `✅ *= ${clean}*\n\n` +
        `> _Powered by Da Licco_`
      );
    } catch {
      return reply('❌ Invalid calculation\nExample: .calc (50+25)*2');
    }
  }
};
