import {mkdir, copyFile, rm, readdir} from 'node:fs/promises';
import {resolve, dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const publicFiles=['index.html','terms.html','privacy.html','style.css','legal.css','app.js','daily-ui.js','legal-links.js','client-http.js','shared/plan.js','assets/robot-preview.jpg','health.json'];
export async function build(output=join(root,'dist')){
 await rm(output,{recursive:true,force:true});
 for(const file of publicFiles){const dest=join(output,file);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,file),dest);}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){await build();console.log('Static frontend ready in dist/; private configuration excluded.');}
