import {readFileSync,existsSync} from 'node:fs';
import {parseEnv} from 'node:util';
const host={...process.env};
const local={};
for(const file of [new URL('../.env',import.meta.url),new URL('../worker/.env',import.meta.url)])if(existsSync(file))for(const [k,v] of Object.entries(parseEnv(readFileSync(file,'utf8'))))if(v||!(k in local))local[k]=v;
for(const [k,v] of Object.entries(local))if(host[k]===undefined)process.env[k]=v;
if(!process.env.CONNECTION_ENCRYPTION_SECRET&&process.env.CONNECTION_SECRET)process.env.CONNECTION_ENCRYPTION_SECRET=process.env.CONNECTION_SECRET;
await import(process.argv.includes('--check-db')?'../worker/db-check.js':'../worker/server.js');
