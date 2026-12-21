// Production never uses sandbox balances or credentials. Tests retain isolated collections.
export function paymentMode(env=process.env){
 const production=env.VERCEL_ENV==='production'||(env.NODE_ENV==='production'&&!['preview','development'].includes(env.VERCEL_ENV));
 const raw=String(env.PAYSTACK_MODE||'').trim();
 const mode=raw.replace(/^(['"])(test|live)\1$/,'$2')||(production?'live':'test');
 if(!['test','live'].includes(mode))throw Error('Invalid Paystack mode');
 if(production&&mode!=='live')throw Error('Paystack production requires live mode');
 return mode;
}
export function commerceCollection(db,name,env=process.env){return db.collection(paymentMode(env)==='live'?'studio_live_'+name:'studio_'+name);}
