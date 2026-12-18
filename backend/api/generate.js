import {authorized} from '../lib/auth.js';
export default async function handler(req,res){
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
 if(!authorized(req))return res.status(401).json({error:'Google sign-in required'});
 if(!process.env.GEMINI_API_KEY)return res.status(503).json({error:'Configure GEMINI_API_KEY'});
 const topic=String(req.body?.topic||'Humanoid robotics').slice(0,500);
 const duration=[45,60,90,120].includes(Number(req.body?.duration))?Number(req.body.duration):45; const language=['English','French','Spanish','Portuguese','Yoruba','Hausa'].includes(req.body?.language)?req.body.language:'English';
 try{const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(process.env.GEMINI_MODEL||'gemini-2.5-pro')}:generateContent`,{method:'POST',headers:{'x-goog-api-key':process.env.GEMINI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:`Create a ${duration}-second original educational video production brief for SP WORLDTECH about ${topic}. Write in ${language}. Include title, narration, scene prompts, captions for Facebook, Instagram, TikTok and YouTube, and hashtags. Clearly label speculative visuals as concepts. Put SP WORLDTECH branding on robot bodies. Do not invent current news. Include a scene-by-scene narration plan.`}]}]})}); if(!r.ok)return res.status(502).json({error:`AI provider returned ${r.status}`});const data=await r.json();return res.json({text:data.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('\n')||'No content returned'});}catch{return res.status(502).json({error:'AI request failed'});}
}
