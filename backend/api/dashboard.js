import {authorized,userSession,origin,redirect} from '../lib/auth.js';
export default async function handler(req,res){res.setHeader('Cache-Control','private, no-store');if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});return redirect(res,origin()+(authorized(req)?'/admin.html':userSession(req)?'/dashboard.html':'/admin.html?error=login'));}
