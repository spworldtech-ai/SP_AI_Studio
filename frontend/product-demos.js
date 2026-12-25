import {demoTitles} from './product-demo-data.js';
// A single active player per product saves bandwidth; all three clips are selectable.
export function mountProductDemos(parent,id){
 if(!Object.hasOwn(demoTitles,id))return;
 const group=document.createElement('section');group.className='sp-demo-group';
 const title=document.createElement('p');title.className='sp-demo-label';title.textContent='Product demonstrations · 3 playable clips';
 const player=document.createElement('video');player.className='sp-product-video';player.controls=true;player.playsInline=true;player.preload='none';player.setAttribute('aria-label','Product demonstration');
 const tabs=document.createElement('div');tabs.className='sp-demo-tabs';
 const names=['Product overview',...demoTitles[id]];const buttons=[];
 function choose(i){player.pause();player.src='./assets/demos/'+id+(i?'-'+(i+1):'')+'.mp4';player.setAttribute('aria-label',names[i]);buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));}
 names.forEach((name,i)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-pressed','false');b.onclick=()=>{choose(i);player.play().catch(()=>{});};buttons.push(b);tabs.append(b);});
 group.append(title,player,tabs);parent.append(group);choose(0);
 // Stop other demo players on playback; never autoplay on initial load.
 player.addEventListener('play',()=>{for(const v of document.querySelectorAll('.sp-product-video'))if(v!==player)v.pause();});
}
