import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('public legal pages include static content and reciprocal navigation',()=>{
 for(const [file,title] of [['terms.html','Terms of Service'],['privacy.html','Privacy Policy']]){
  const html=read(file);
  assert.ok(html.includes(`<h1>${title}</h1>`));
  assert.ok(html.includes('href="/terms.html"'));
  assert.ok(html.includes('href="/privacy.html"'));
  assert.ok(html.includes('href="/legal.css"'));
  assert.doesNotMatch(html,/<script\b|<form\b/);
 }
 const dashboard=read('frontend/admin.html');
 for(const id of ['termsUrl','privacyUrl'])assert.ok(dashboard.includes(`id="${id}" readonly`));
 for(const url of ['/terms.html','/privacy.html'])assert.ok(dashboard.includes(`href="${url}"`));
 const config=JSON.parse(read('frontend/vercel.json'));
 assert.deepEqual(config.rewrites.filter(r=>['/terms','/privacy'].includes(r.source)),[{source:'/terms',destination:'/terms.html'},{source:'/privacy',destination:'/privacy.html'}]);
 assert.ok(JSON.parse(read('backend/vercel.json')).crons.some(c=>c.path==='/api/daily'));
});
