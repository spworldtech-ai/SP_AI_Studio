import {mkdir, copyFile, rm, readFile} from 'node:fs/promises';
import {resolve, dirname, join} from 'node:path';
import {loadEnvFile} from 'node:process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const publicFiles=['install-app.css','install-app.js','service-worker.js','assets/icon-maskable-512.png','page-bootstrap.js','admin.html','admin.js','admin.css','dashboard.html','user-dashboard.js','login.html','register.html','login.js','portal.css','portal-session.js','studio.html','studio-redirect.js','global-ui.js','global-ui.css','creator.css','creator.js','admin-commerce.js','index.html','auth-ui.js','terms.html','privacy.html','style.css','legal.css','app.js','daily-ui.js','legal-links.js','client-http.js','shared/plan.js','health.json','manifest.webmanifest','assets/app-logo.png','assets/icon-512.png','assets/icon-192.png','assets/favicon.png','assets/david.webp','assets/faith.webp','assets/hero.webp','assets/python.webp','assets/robot.webp','assets/satellite.webp','assets/tile-bible.webp','assets/tile-business.webp','assets/tile-education.webp','assets/tile-gospel.webp','assets/tile-programming.webp','assets/tile-robotics.webp','assets/tile-science.webp'];
export async function build(output=join(root,'dist')){
 if(process.env.VERCEL==='1'){if(process.env.BACKEND_URL){const u=new URL(process.env.BACKEND_URL);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('BACKEND_URL must be HTTPS origin');const {writeFile}=await import('node:fs/promises');const path=join(root,'vercel.json');const c=JSON.parse(await readFile(path,'utf8'));for(const r of c.rewrites){if(r.source==='/api/:path*')r.destination=u.origin+'/api/:path*';}await writeFile(path,JSON.stringify(c,null,2));}const cfg=await readFile(join(root,'vercel.json'),'utf8');if(cfg.includes('REPLACE-WITH-BACKEND'))throw Error('Configure the actual backend origin before deploying frontend: npm run configure:backend -- https://YOUR-BACKEND.vercel.app');}
 await rm(output,{recursive:true,force:true});
 for(const file of publicFiles){const dest=join(output,file);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,file),dest);}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){if(existsSync(join(root,'.env')))loadEnvFile(join(root,'.env'));await build();console.log('Static frontend ready in dist/; private configuration excluded.');}
