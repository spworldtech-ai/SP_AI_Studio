import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build as frontendBuild,publicFiles} from '../frontend/scripts/build.js';
export {publicFiles};
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export async function build(output=join(root,'dist')){if(process.env.VERCEL==='1')throw Error('Deploy frontend/ and backend/ as separate Vercel projects; the repository root is not a deployment target.');await frontendBuild(output);}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){await build();console.log('Canonical frontend preview built in dist/. Use frontend/ for production deployment.');}
