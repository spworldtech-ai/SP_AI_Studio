// Read-only official model lookup; no generated content or simulated success.
export async function modelAccessible(model,env=process.env){
 if(!env.GEMINI_API_KEY||!model||! /^[A-Za-z0-9._-]+$/.test(model))return false;
 try{const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model),{headers:{'x-goog-api-key':env.GEMINI_API_KEY},redirect:'error',signal:AbortSignal.timeout(8000)});if(!r.ok)return false;const data=await r.json();return data.name==='models/'+model&&Array.isArray(data.supportedGenerationMethods)&&data.supportedGenerationMethods.includes('generateContent');}catch{return false;}
}
export async function refreshModelCapabilities(capabilities,env=process.env){
 const [text,image]=await Promise.all([modelAccessible(env.GEMINI_MODEL||'gemini-3.5-flash-lite',env),modelAccessible(env.GEMINI_IMAGE_MODEL,env)]);
 capabilities.textReady=text;capabilities.imageReady=image&&capabilities.imageToolsReady===true;return capabilities;
}
