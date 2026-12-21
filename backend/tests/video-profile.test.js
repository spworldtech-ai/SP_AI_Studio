import test from 'node:test';
import assert from 'node:assert/strict';
import {videoProfile,compatibleDestinations,visibility,promotionDraft} from '../shared/video-profile.js';
import {youtubeMetadata,publish} from '../worker/social.js';
import {validateMedia} from '../lib/commerce.js';
import {readFile,readdir} from 'node:fs/promises';
import {build} from '../../frontend/scripts/build.js';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('profile validates short and long formats and conservatively routes social destinations',()=>{
 assert.deepEqual([videoProfile({orientation:'vertical',resolution:'1080p'}).width,videoProfile({orientation:'vertical',resolution:'1080p'}).height],[1080,1920]);
 assert.equal(videoProfile({orientation:'landscape',duration:600}).format,'standard');
 assert.deepEqual(compatibleDestinations({duration:600,orientation:'landscape'}),['youtube']);
 assert.deepEqual(compatibleDestinations({duration:30}),['facebook','instagram','tiktok','youtube']);
 for(const input of [{orientation:'bad'},{resolution:'4k'},{duration:1},{duration:7201}])assert.throws(()=>videoProfile(input));
 assert.equal(validateMedia({product:'narrated',duration:300,text:'Original story',consent:true,orientation:'landscape'}).width,1280);
});
test('privacy choices and false audience override work; invalid visibility fails closed',()=>{
 const job={brief:{title:'Example',caption:'Original'}};for(const v of ['private','unlisted','public'])assert.equal(youtubeMetadata({...job,youtubeVisibility:v}).status.privacyStatus,v);
 assert.equal(visibility('invalid'),'private');assert.equal(youtubeMetadata({...job,madeForKids:false}).status.selfDeclaredMadeForKids,false);
 assert.equal(youtubeMetadata({...job,madeForKids:true}).status.selfDeclaredMadeForKids,true);
 assert.deepEqual(promotionDraft(job).paid,false);assert.equal(promotionDraft(job).status,'draft-only');
});
test('built homepage retains static Meta verification in head and public deletion route',async()=>{const d=await mkdtemp(join(tmpdir(),'sp-meta-'));try{await build(d);const html=await readFile(join(d,'index.html'),'utf8');assert.match(html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i)[0],/<meta name="facebook-domain-verification" content="g4qyiqqqeg24eejf9kbr4650whco2v" \/>/);assert.ok((await readdir(d)).includes('data-deletion.html'));}finally{await rm(d,{recursive:true,force:true});}});
