// Read-only pre-push guard. Reports filenames and variable names, never values.
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const git=(args)=>execFileSync('git',args,{cwd:root,maxBuffer:32*1024*1024});
const paths=git(['ls-files','-z']).toString().split('\0').filter(Boolean);
const secrets=[];
const sensitive=/(?:TOKEN|SECRET|KEY|PASSWORD|MONGODB_URI|CLIENT_ID|APP_ID)$/;
for(const file of ['frontend/.env','backend/.env','worker/.env'])if(existsSync(resolve(root,file))){
 const env=parseEnv(readFileSync(resolve(root,file),'utf8'));
 for(const [key,value] of Object.entries(env))if(sensitive.test(key)&&value.length>=12){secrets.push([key,value]);if(key==='MONGODB_URI'){try{const password=decodeURIComponent(new URL(value).password);if(password.length>=8)secrets.push(['MONGODB_PASSWORD',password]);}catch{}}}
}
const problems=[];
for(const p of paths){
 if(/(^|\/)\.env(?:$|\.)/.test(p)&&!(/\.env\.(?:sample|example)$/.test(p))){problems.push(`${p}: private configuration is tracked`);continue;}
 if(/(^|\/)(node_modules|\.vercel|worker-data|dist)(\/|$)|\.zip$/i.test(p)){problems.push(`${p}: local artifact is tracked`);continue;}
 if(!/\.(?:js|mjs|cjs|ts|json|txt|md|html|css|sample|example|yml|yaml|toml|conf|ini|ps1|sh|webmanifest)$/i.test(p))continue;
 const blob=git(['show',':'+p]).toString('utf8');
 if(/\.env\.(?:sample|example)$/.test(p))for(const [key,value] of Object.entries(parseEnv(blob)))if(sensitive.test(key)&&value)problems.push(`${p}: ${key} must be empty`);
 for(const [key,value] of secrets)if(blob.includes(value))problems.push(`${p}: matches private ${key}`);
}
if(problems.length){console.error('STOP: potential private data in Git index:');for(const p of [...new Set(problems)])console.error(p);process.exitCode=1;}
else console.log('Git index passed the local credential and artifact checks. Review any other hardcoded secrets before pushing.');
