const axios = require('axios');
const cheerio = require('cheerio');

async function ephoto(url, text) {
  // Get the form token from ephoto360
  const { data: html } = await axios.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const $ = cheerio.load(html);
  const token = $('input[name="token"]').val();
  const build_server = $('input[name="build_server"]').val();
  const build_server_id = $('input[name="build_server_id"]').val();

  const form = new URLSearchParams();
  form.append('text[]', text);
  form.append('token', token);
  form.append('build_server', build_server);
  form.append('build_server_id', build_server_id);
  form.append('submit', 'GO');

  const { data: res } = await axios.post(url, form, { headers: { 'User-Agent': 'Mozilla/5.0', 'Content-Type': 'application/x-www-form-urlencoded' } });
  const $2 = cheerio.load(res.data || res);
  let image = $2('div.btn-group a').attr('href') || $2('#link-image').attr('href');
  if (!image) image = $2('img').attr('src');
  if (image && !image.startsWith('http')) image = 'https://en.ephoto360.com' + image;
  return image;
}

module.exports = { ephoto };
