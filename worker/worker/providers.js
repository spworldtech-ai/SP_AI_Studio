import {independentMode,localBrief} from './local-brief.js';
const base='https://generativelanguage.googleapis.com/v1beta/';
export async function brief(job,{forceGemini=false}={}){
 if(independentMode()&&!forceGemini)return localBrief(job);
 if(!process.env.GEMINI_API_KEY)throw Error('GEMINI_API_KEY missing');
 const duration=job.duration||30;const count=Math.min(240,Math.max(1,Math.ceil(duration/30)));
 const prompt=`Write an original English educational or fictional animated story for a ${duration} second video. Category: ${job.category}. Topic: ${job.topic}. Return JSON {title,caption,scenes:[{title,narration}]}, exactly ${count} scenes, each with narration of at most ${Math.max(15,Math.floor(duration/count*1.6))} words. No dangerous instructions, invented news, impersonation, or copyrighted characters. Label fictional or illustrated content accurately. Keep titles concise. Narration is rendered as captions and speech. No promotional logos.`;
 const r=await fetch(base+'models/'+encodeURIComponent(process.env.GEMINI_MODEL||'gemini-3.5-flash-lite')+':generateContent',{method:'POST',headers:{'x-goog-api-key':process.env.GEMINI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json'}}),signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error(`Text provider HTTP ${r.status}; check model access, credentials or quota`);const j=await r.json();const b=JSON.parse(j.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'null');if(!b||typeof b.title!=='string'||typeof b.caption!=='string'||!Array.isArray(b.scenes)||!b.scenes.length||b.scenes.length>240||b.scenes.some(s=>typeof s.title!=='string'||typeof s.narration!=='string'))throw Error('Invalid Gemini scene plan');return {title:b.title.slice(0,75),caption:b.caption.slice(0,150),scenes:b.scenes,source:"gemini"};
}
export {publish,readiness,caption,youtubeMetadata} from './social.js';
