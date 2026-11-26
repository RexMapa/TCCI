import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
let errors = 0;
for (const file of readdirSync('public').filter(f => f.endsWith('.html'))) {
  const html = readFileSync(`public/${file}`, 'utf8');
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
    const url = match[1];
    if (/^(?:[a-z]+:|\/\/|#)/i.test(url)) continue;
    const name = decodeURI(url.split(/[?#]/)[0]).replace(/^\//,'') || 'index.html';
    if (!existsSync(resolve('public',name)) && !existsSync(resolve('public', `${name}.html`))) {
      console.error(`${file}: missing local reference ${url}`); errors++;
    }
  }
  if (html.includes('send_mail.php')) { console.error(`${file}: legacy PHP handler`); errors++; }
}
if (errors) process.exit(1);
console.log('All HTML pages have valid local links and assets.');
