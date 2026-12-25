import {mkdir, copyFile, rm, readFile, writeFile} from 'node:fs/promises';
import {resolve, dirname, join} from 'node:path';
import {loadEnvFile} from 'node:process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const publicFiles=['revenue-ui.js','product-demos.js','product-demo-data.js','assets/demos/advert-2.mp4','assets/demos/advert-3.mp4','assets/demos/bible-2.mp4','assets/demos/bible-3.mp4','assets/demos/drama-2.mp4','assets/demos/drama-3.mp4','assets/demos/image-2.mp4','assets/demos/image-3.mp4','assets/demos/long-2.mp4','assets/demos/long-3.mp4','assets/demos/music-2.mp4','assets/demos/music-3.mp4','assets/demos/narrated-2.mp4','assets/demos/narrated-3.mp4','assets/demos/photo-voice-2.mp4','assets/demos/photo-voice-3.mp4','assets/demos/script-2.mp4','assets/demos/script-3.mp4','assets/demos/text-2.mp4','assets/demos/text-3.mp4','assets/demos/voice-2.mp4','assets/demos/voice-3.mp4','assets/demos/faith.mp4','assets/demos/david.mp4','assets/demos/robot.mp4','assets/demos/python.mp4','assets/demos/satellite.mp4','assets/demos/script.mp4','assets/demos/voice.mp4','assets/demos/bible.mp4','assets/demos/long.mp4','assets/demos/text.mp4','assets/demos/image.mp4','assets/demos/photo-voice.mp4','assets/demos/music.mp4','assets/demos/drama.mp4','assets/demos/advert.mp4','assets/demos/narrated.mp4','social-buttons.css','social-buttons.js','install-app.css','install-app.js','service-worker.js','assets/icon-maskable-512.png','page-bootstrap.js','admin.html','admin.js','admin.css','dashboard.html','user-dashboard.js','login.html','register.html','login.js','portal.css','portal-session.js','studio.html','studio-redirect.js','global-ui.js','global-ui.css','creator.css','creator.js','admin-commerce.js','index.html','auth-ui.js','terms.html','privacy.html','data-deletion.html','data-deletion.css','data-deletion.js','style.css','legal.css','app.js','daily-ui.js','legal-links.js','client-http.js','shared/plan.js','health.json','manifest.webmanifest','assets/app-logo.png','assets/icon-512.png','assets/icon-192.png','assets/favicon.png','assets/david.webp','assets/faith.webp','assets/hero.webp','assets/python.webp','assets/robot.webp','assets/satellite.webp','assets/tile-bible.webp','assets/tile-business.webp','assets/tile-education.webp','assets/tile-gospel.webp','assets/tile-programming.webp','assets/tile-robotics.webp','assets/tile-science.webp'];
export function publicPaymentConfig(env=process.env){
 const publicKey=(env.PAYSTACK_PUBLIC_KEY||'').trim();
 const production=env.VERCEL_ENV==='production'||(env.NODE_ENV==='production'&&!['preview','development'].includes(env.VERCEL_ENV));
 const mode=(env.PAYSTACK_MODE||(production?'live':'')).trim().replace(/^(['"])(test|live)\1$/,'$2');
 if(mode&&!['test','live'].includes(mode))throw Error('Frontend PAYSTACK_MODE must be test or live');
 if(publicKey&&!/^pk_(test|live)_[A-Za-z0-9]+$/.test(publicKey))throw Error('Frontend PAYSTACK_PUBLIC_KEY must be a public pk_ key, never a secret key');
 if(production&&mode!=='live')throw Error('Frontend production PAYSTACK_MODE must be live');
 if(publicKey&&mode&&!publicKey.startsWith('pk_'+mode+'_'))throw Error('Frontend Paystack public key does not match PAYSTACK_MODE');
 return {mode:mode||(publicKey?publicKey.split('_')[1]:null),publicKey};
}
export async function build(output=join(root,'dist')){
 if(process.env.VERCEL==='1'){
  const cfg=JSON.parse(await readFile(join(root,'vercel.json'),'utf8'));
  const proxy=cfg.rewrites.find(r=>r.source==='/api/:path*');
  if(!proxy || !/^https:\/\/[^/]+\/api\/:path\*$/.test(proxy.destination) || proxy.destination.includes('REPLACE-WITH-BACKEND'))throw Error('Configure the HTTPS backend rewrite before deployment.');
  if(process.env.BACKEND_URL){
   const u=new URL(process.env.BACKEND_URL);
   if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('BACKEND_URL must be an HTTPS origin');
   if(proxy.destination!==u.origin+'/api/:path*')throw Error('BACKEND_URL differs from the committed frontend/vercel.json rewrite. Run npm run configure:backend locally and commit the updated rewrite before deploying.');
  }
 }
 const home=await readFile(join(root,'index.html'),'utf8');
 const head=home.match(/<head\b[^>]*>[\s\S]*?<\/head>/i)?.[0]||'';
 if(!head.includes('<meta name="facebook-domain-verification" content="g4qyiqqqeg24eejf9kbr4650whco2v" />'))throw Error('Static Meta verification tag missing from homepage head');
 const payment=publicPaymentConfig();
 await rm(output,{recursive:true,force:true});
 for(const file of publicFiles){const dest=join(output,file);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,file),dest);}
 await writeFile(join(output,'payment-config.json'),JSON.stringify(payment)+'\n');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){if(existsSync(join(root,'.env')))loadEnvFile(join(root,'.env'));await build();console.log('Static frontend ready in dist/; private configuration excluded.');}
