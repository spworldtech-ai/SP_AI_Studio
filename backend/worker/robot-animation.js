// SP WorldTech original procedural 3D robot renderer. No network, external assets or native JS dependencies.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const palette={lab:[10,27,43],road:[47,57,69],build:[36,48,60],stage:[25,13,53],space:[8,16,39],classroom:[20,41,50],studio:[10,30,48]};
export function robotScene(text=''){
 const s=String(text).toLowerCase();
 const environment=/satellite|space|orbit|signal|ground station/.test(s)?'space':/music|dance|rhythm|instrument|song|ambient/.test(s)?'stage':/build|foundation|construct|house/.test(s)?'build':/ruth|naomi|traveler|samaritan|shepherd|journey|road|flock|kindness|neighbor|david|loyalty/.test(s)?'road':/class|learn|education|function|coding|python|teach|student/.test(s)?'classroom':/robot|sensor|engineer|lab|experiment|technology/.test(s)?'lab':'studio';
 const action=/dance|rhythm|instrument|music|song|ambient/.test(s)?'dance':/help|care|offer|compassion|neighbor|samaritan|kindness/.test(s)?'assist':/build|foundation|construct/.test(s)?'build':/walk|journey|travel|ruth|naomi|road|loyalty/.test(s)?'walk':/greet|welcome|introduc|dialogue/.test(s)?'greet':/flock|shepherd|search/.test(s)?'search':'explain';
 return {environment,action,actors:['walk','assist','greet','build'].includes(action)?2:1};
}
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const norm=a=>Math.hypot(...a)||1;
const unit=a=>a.map(v=>v/norm(a));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rotY=(p,a)=>[p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a)];
const rgb=(v,k)=>v.map(x=>clamp(Math.round(x*k),0,255));
const WHITE=[186,207,218],DARK=[40,65,79],TEAL=[26,201,194],GOLD=[233,166,74],BLACK=[12,24,38];
export function robotFrame(scene,t,w=480,h=270){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<64||h<64||w>960||h>960)throw Error('Invalid robot frame size');
 const frame=Buffer.allocUnsafe(w*h*3),bg=palette[scene.environment]||palette.studio;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=(1-y/h)*0.55+0.33+0.22*Math.max(0,1-Math.hypot((x-w*.55)/w,(y-h*.4)/h)*2);const o=(y*w+x)*3;frame[o]=bg[0]*v;frame[o+1]=bg[1]*v;frame[o+2]=bg[2]*v;}
 function poly(points,col){let min=clamp(Math.floor(Math.min(...points.map(p=>p[1]))),0,h-1),max=clamp(Math.ceil(Math.max(...points.map(p=>p[1]))),0,h-1);for(let y=min;y<=max;y++){let xs=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));}xs.sort((a,b)=>a-b);for(let j=0;j+1<xs.length;j+=2){const start=Math.max(0,Math.ceil(xs[j])),end=Math.min(w-1,Math.floor(xs[j+1]));for(let x=start;x<=end;x++){const o=(y*w+x)*3;frame[o]=col[0];frame[o+1]=col[1];frame[o+2]=col[2];}}}}
 const theta=.23+.07*Math.sin(t*.7)+(scene.variant||0)*.09,scale=Math.min(w/7.8,h/4.65),faces=[];
 function proj(p){const q=rotY(p,theta);const z=q[2],pers=1/(1-z*.045);return [w*.5+q[0]*scale*pers,h*.80-(q[1]-z*.14)*scale*pers,z];}
 function face(points,color,emissive=false){const p=points.map(proj);const normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));const shade=emissive?1:clamp(.56+.44*Math.abs(dot(normal,unit([-1,2,1]))),.50,1.06);faces.push({p,z:p.reduce((n,a)=>n+a[2],0)/p.length,c:rgb(color,shade)});}
 // Solid cuboids, with shaded 3D faces; limbs use independent joint transforms.
 function box(c,size,color,yaw=0,basis=null,emissive=false){const d=size.map(v=>v/2);const points=[];for(const z of [-1,1])for(const y of [-1,1])for(const x of [-1,1]){let p=[x*d[0],y*d[1],z*d[2]];if(basis===true){emissive=true;basis=null;}if(basis)p=add(add(basis[0].map(v=>v*p[0]),basis[1].map(v=>v*p[1])),basis[2].map(v=>v*p[2]));else p=rotY(p,yaw);points.push(add(c,p));}for(const f of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])face(f.map(i=>points[i]),color,emissive);}
 function limb(a,b,width,color){const v=sub(b,a),axis=unit(v),side=unit(cross(axis,[0,0,1]));const basis=[side,axis,unit(cross(side,axis))];box(a.map((x,i)=>(x+b[i])/2),[width,norm(v),width*.84],color,0,basis);}
 function flat(points,color){poly(points.map(proj),color);}
 // Floor and environment props establish distinct scene geography.
 flat([[-22,0,-12],[22,0,-12],[22,0,15],[-22,0,15]],rgb(bg,1.4));
 if(scene.environment==='road'){flat([[-2.1,0,-9],[2.1,0,-9],[2.8,0,8],[-2.8,0,8]],[91,91,83]);for(let z=-7;z<5;z+=2)flat([[-.06,.015,z],[.06,.015,z],[.06,.015,z+.8],[-.06,.015,z+.8]],[196,172,102]);for(let x of [-4.3,4.3])for(let z of [-4,-1,2]){box([x,.65,z],[.22,1.3,.22],[94,75,55]);box([x,1.65,z],[.95,1.4,.95],[65,106,83],.45);}}
 else {for(let z=-6;z<6;z++)flat([[-12,.015,z],[12,.015,z],[12,.015,z+.018],[-12,.015,z+.018]],rgb(bg,2.1));for(let x=-10;x<10;x++)flat([[x,.016,-10],[x+.018,.016,-10],[x+.018,.016,9],[x,.016,9]],rgb(bg,2.1));}
 if(scene.environment==='space'){for(let i=0;i<65;i++){const x=(i*97+19)%w,y=(i*53+11)%Math.floor(h*.52);poly([[x,y],[x+1,y],[x+1,y+1],[x,y+1]],[150,180,205]);}box([2.6,2.15,-2],[.8,.7,.7],WHITE,.3);for(let x of [1.7,3.5]){box([x,2.15,-2],[.95,.55,.09],[44,95,175]);for(let k=-1;k<=1;k++)box([x+k*.25,2.15,-1.94],[.025,.55,.02],TEAL);}}
 if(scene.environment==='lab'||scene.environment==='classroom'||scene.environment==='studio'){for(let x of [-3,3]){box([x,.65,-2.1],[1.4,1.3,.9],DARK);box([x,1.6,-2.1],[1.25,.75,.15],BLACK);box([x,1.6,-2],[1.1,.6,.025],[25,95,111],0,true);for(let k=0;k<4;k++)box([x-.37+k*.24,1.5+.12*Math.sin(t+k),-1.97],[.10,.24,.025],TEAL,0,true);}}
 if(scene.environment==='build'){for(let i=0;i<5;i++)box([2.1+(i%2)*.65,.24+Math.floor(i/2)*.39,-.7],[.61,.36,.55],[145,111,83]);box([-2.7,.35,-1],[1.6,.7,1.4],[104,122,132]);}
 if(scene.environment==='stage'){for(let x of [-3.1,3.1]){box([x,1.2,-1.4],[.65,2.4,.65],DARK);for(let j=0;j<5;j++)box([x,.3+j*.44,-1.05],[.48,.18,.03],rgb([133,72,220],.75+.25*Math.sin(t*3+j)),0,true);}}
 function robot(x,z,offset,accent,second=false){const a=scene.action,p=t*2*Math.PI/(2.5+(scene.variant||0)*.24)+offset,walk=a==='walk'||a==='search',dance=a==='dance',help=a==='assist',build=a==='build',greet=a==='greet';const shift=walk?.55*Math.sin(t*Math.PI/3):dance?.18*Math.sin(p):help?.18*Math.sin(p*.5):0;const bob=(walk||dance)?.085*Math.abs(Math.sin(p)):help?-.12*(1+Math.sin(p*.5)):0;const yaw=(second?-.22:.17)+(walk?.27*Math.cos(p*.5):dance?.32*Math.sin(p):.08*Math.sin(p));const root=[x+shift,0,z];const P=p=>add(root,rotY(p,yaw));const B=(p,s,c,e=false)=>box(P(p),s,c,yaw,null,e);const L=(a,b,s,c)=>limb(P(a),P(b),s,c);const y=1.42+bob;
 // Segmented legs and boots.
 for(const sign of [-1,1]){const swing=(walk||dance)?Math.sin(p+sign*Math.PI*.5):0;const hip=[sign*.25,y-.12,0],knee=[sign*.26,.72+bob*.45,swing*.24],foot=[sign*.28,.18,walk?swing*.48:dance?swing*.14:.03];L(hip,knee,.28,WHITE);B(knee,[.3,.26,.3],DARK);L(knee,foot,.25,WHITE);B([foot[0],.12,foot[2]+.13],[.38,.24,.55],DARK);B([foot[0],.15,foot[2]+.39],[.31,.10,.035],accent,true);}
 B([0,y,0],[.78,.43,.48],DARK);B([0,y+.49,0],[1.0,.83,.56],WHITE);B([0,y+.50,.30],[.65,.48,.055],BLACK);B([0,y+.64,.34],[.43,.10,.04],accent,true);B([0,y+.41,.34],[.25,.06,.04],accent,true);B([0,y+.96,0],[.27,.23,.27],DARK);
 const hy=y+1.31;B([0,hy,0],[.77,.65,.63],WHITE);B([0,hy+.35,0],[.52,.10,.47],DARK);B([0,hy+.03,.33],[.68,.30,.065],BLACK);for(const s of [-1,1]){B([s*.17,hy+.06,.37],[.17,.075,.04],accent,true);B([s*.43,hy,0],[.10,.31,.25],DARK);B([s*.43,hy,.12],[.11,.12,.07],accent,true);}B([0,hy-.20,.34],[.22,.035+.02*Math.abs(Math.sin(t*12)),.04],accent,true);
 for(const s of [-1,1]){const shoulder=[s*.65,y+.68,0];let elbow=[s*.83,y+.23,walk?-.35*Math.sin(p+s*Math.PI*.5):.08],hand=[s*.88,y-.15,walk?-.53*Math.sin(p+s*Math.PI*.5):.13];if(dance){elbow=[s*(.9+.13*Math.sin(p)),y+.52+.25*Math.sin(p+s),.17];hand=[s*1.15,y+.88+.34*Math.sin(p+s),.22];}else if((greet&&!second&&s===1)||(!walk&&!help&&!build&&s===1)){elbow=[s*.95,y+.58,.1];hand=[s*(greet?.92+.14*Math.sin(p*2):1.12),y+(greet?1.12:.70+.15*Math.sin(p)),.35];}else if(help||build){elbow=[s*.68,y+.38,.36];hand=[s*.40,y+.32+.12*Math.sin(p),.69];}B(shoulder,[.32,.34,.34],DARK);L(shoulder,elbow,.28,WHITE);B(elbow,[.27,.25,.27],DARK);L(elbow,hand,.24,WHITE);B(hand,[.24,.28,.23],DARK);B([hand[0],hand[1],hand[2]+.12],[.16,.10,.025],accent,true);}
 if(build&&!second)B([0,y+.32+.12*Math.sin(p),.74],[.40,.24,.30],[178,134,79]);
 }
 // Shadows stay beneath the articulated actors.
 for(const x of scene.actors===2?[-1.23,1.23]:[0])flat([[x-.7,.025,-.4],[x+.7,.025,-.4],[x+.9,.025,.5],[x-.9,.025,.5]],rgb(bg,.55));
 if(scene.actors===2){robot(-1.23,.25,0,TEAL);robot(1.23,-.05,1.2,GOLD,true);}else robot(0,.25,0,(scene.variant===1||scene.environment==='stage')?GOLD:scene.variant===2?[132,171,255]:TEAL);
 faces.sort((a,b)=>a.z-b.z);for(const f of faces)poly(f.p,f.c);
 return frame;
}
// Short, repeatable motion loop. FFmpeg receives raw RGB; no SVG/Blender installation needed.
export async function renderRobotLoop(scene,out,{width=480,height=270,fps=12,duration=5}={}){
 const ff=process.env.FFMPEG_PATH||'ffmpeg';const child=spawn(ff,['-v','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',`${width}x${height}`,'-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','ultrafast','-crf','20','-pix_fmt','yuv420p',out],{stdio:['pipe','ignore','pipe'],windowsHide:true});let err='';child.stderr.on('data',b=>{err=(err+b).slice(-3000);});child.stdin.on('error',()=>{});const done=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',code=>code===0?resolve():reject(Error('Robot render failed: '+err)));});done.catch(()=>{});const timer=setTimeout(()=>child.kill(),120000);try{for(let i=0;i<fps*duration;i++){if(child.exitCode!==null)break;if(!child.stdin.write(robotFrame(scene,i/fps,width,height)))await Promise.race([once(child.stdin,'drain'),done.then(()=>{throw Error('Robot renderer closed early');})]);}child.stdin.end();await done;}finally{clearTimeout(timer);if(child.exitCode===null)child.kill();}
}
