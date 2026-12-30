// Explicit local production build. Hosted Vercel builds still use the hosting environment.
import {readFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {build} from './build.js';
const local=parseEnv(readFileSync(new URL('../.env',import.meta.url),'utf8'));
if(local.PAYSTACK_MODE!=='live')throw Error('Run the root configure:live command before building locally.');
if(!/^pk_live_[A-Za-z0-9]+$/.test(local.PAYSTACK_PUBLIC_KEY||''))throw Error('Configure the authorized matching live public key in the private frontend environment.');
Object.assign(process.env,{NODE_ENV:'production',VERCEL_ENV:'production',PAYSTACK_MODE:local.PAYSTACK_MODE,PAYSTACK_PUBLIC_KEY:local.PAYSTACK_PUBLIC_KEY});
await build();console.log('Production frontend compiled from the private local configuration. Deployment and live services are not verified.');
