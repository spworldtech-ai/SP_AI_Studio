// Live commerce is isolated from pre-existing sandbox balances. Both API and worker use this namespace.
export function paymentMode(env=process.env){const mode=env.PAYSTACK_MODE||'test';if(!['test','live'].includes(mode))throw Error('Invalid Paystack mode');return mode;}
export function commerceCollection(db,name,env=process.env){return db.collection(paymentMode(env)==='live'?'studio_live_'+name:'studio_'+name);}
