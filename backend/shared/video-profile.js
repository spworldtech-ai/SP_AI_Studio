export const orientations={vertical:[1080,1920],landscape:[1920,1080],square:[1080,1080]};
export const resolutions=['720p','1080p'];
export function videoProfile(input={}){
 const duration=Number(input.duration??30),orientation=input.orientation??'vertical',resolution=input.resolution??'720p';
 if(!Number.isInteger(duration)||duration<15||duration>7200||!Object.hasOwn(orientations,orientation)||!resolutions.includes(resolution))throw Error('Invalid duration, orientation or resolution');
 const [w,h]=orientations[orientation],scale=resolution==='720p'?2/3:1;
 return {duration,orientation,resolution,width:Math.round(w*scale),height:Math.round(h*scale),format:orientation==='vertical'&&duration<=180?'short':'standard'};
}
export function compatibleDestinations(input={}){
 const {duration,orientation}=videoProfile(input);
 // Intentionally conservative adapter limits, not the full limits of each service.
 // Long or nonvertical videos remain downloadable; YouTube supports regular video uploads.
 const list=orientation==='vertical'&&duration<=180?['youtube']:[];
 if(orientation==='vertical'&&duration>=15&&duration<=90)list.unshift('facebook','instagram','tiktok');
 return list;
}
export function visibility(value){return ['private','public','unlisted'].includes(value)?value:'private';}
export function promotionDraft(job){const title=String(job.brief?.title||job.topic||'').slice(0,100);return {headline:title,caption:`Watch ${title} — explore the complete video from SP WorldTech AI Studio. AI-generated illustration.`,status:'draft-only',paid:false};}
