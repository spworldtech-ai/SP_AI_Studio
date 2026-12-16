const base='https://generativelanguage.googleapis.com/v1beta/';
export default async function handler(req,res){
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
 if(!process.env.STUDIO_PASSWORD||req.headers.authorization!==`Bearer ${process.env.STUDIO_PASSWORD}`)return res.status(401).json({error:'Unauthorized'});
 const key=process.env.GEMINI_API_KEY;if(!key)return res.status(503).json({error:'Configure GEMINI_API_KEY'});
 const headers={'x-goog-api-key':key,'Content-Type':'application/json'};
 const model=process.env.GEMINI_VIDEO_MODEL||'veo-3.1-generate-preview';
 try{
 const action=req.body?.action;
 if(action==='start'){
 const prompt=String(req.body.prompt||'').trim().slice(0,3000);if(!prompt)return res.status(400).json({error:'Enter a video prompt'});
 const r=await fetch(base+'models/'+encodeURIComponent(model)+':predictLongRunning',{method:'POST',headers,body:JSON.stringify({instances:[{prompt:prompt+' Vertical educational technology concept video. Include legible SP WORLDTECH branding on robot bodies where applicable.'}],parameters:{aspectRatio:'9:16',durationSeconds:8}})});
 if(!r.ok)return res.status(502).json({error:'Video provider returned '+r.status});const j=await r.json();return res.json({operation:j.name});
 }
 const operation=String(req.body?.operation||'');if(!/^models\/[a-zA-Z0-9._-]+\/operations\/[a-zA-Z0-9._-]+$/.test(operation))return res.status(400).json({error:'Invalid operation'});
 const r=await fetch(base+operation,{headers});if(!r.ok)return res.status(502).json({error:'Operation lookup failed: '+r.status});const j=await r.json();if(j.error)return res.status(502).json({error:'Video generation failed'});
 if(action==='status')return res.json({done:!!j.done,available:!!j.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri});
 if(action!=='download')return res.status(400).json({error:'Invalid action'});
 const uri=j.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;if(!uri)return res.status(409).json({error:'Video not available'});
 const u=new URL(uri);if(u.protocol!=='https:'||u.hostname!=='generativelanguage.googleapis.com')return res.status(502).json({error:'Unexpected video host'});
 const video=await fetch(u,{headers,redirect:'error'});if(!video.ok)return res.status(502).json({error:'Video download failed'});
 res.setHeader('Content-Type','video/mp4');res.setHeader('Content-Disposition','attachment; filename="sp-worldtech.mp4"');
 const {Readable}=await import('node:stream');const {pipeline}=await import('node:stream/promises');await pipeline(Readable.fromWeb(video.body),res);
 }catch{if(!res.headersSent)return res.status(502).json({error:'Video provider request failed'});res.end();}
}
