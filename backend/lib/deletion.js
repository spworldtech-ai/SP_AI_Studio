import { randomUUID } from 'node:crypto';
import { userSession } from './auth.js';
import { database } from './commerce.js';

// This is a request register, not an automatic destructive operation. The
// operator must verify ownership, reconcile payments and remove eligible data.
export async function deletionRequest(req, res, openDatabase = database) {
  const reply = (status, body) => res.status(status).json(body);
  const user = userSession(req);
  if (!user) return reply(401, {error:'Sign in required'});
  const action = req.query?.action;
  const admin = action === 'deletion-admin' || action === 'deletion-complete';
  if (admin && user.role !== 'admin') return reply(403, {error:'Administrator access required'});
  if (req.method !== (action === 'deletion-admin' ? 'GET' : 'POST')) return reply(405, {error:'Method not allowed'});
  const body = req.body || {};
  if (action === 'deletion-request' && (!['account','meta','media'].includes(body.scope) || body.confirm !== true)) return reply(400, {error:'Select a deletion scope and confirm your request'});
  if (action === 'deletion-complete' && (typeof body.reference !== 'string' || !/^[0-9a-f-]{36}$/.test(body.reference) || body.confirm !== true)) return reply(400, {error:'Confirm manual processing and provide the request reference'});
  try {
    const {db} = await openDatabase();
    const requests = db.collection('studio_deletion_requests');
    if (action === 'deletion-request') {
      // A deterministic identifier deduplicates concurrent submissions per account and scope.
      const id = JSON.stringify([user.sub, body.scope]);
      const reference = randomUUID();
      const now = new Date();
      await requests.updateOne({_id:id}, {$setOnInsert:{reference,owner:user.sub,email:user.email,scope:body.scope,state:'pending',created:now}}, {upsert:true});
      const row = await requests.findOne({_id:id});
      return reply(200,{reference:row.reference,state:row.state});
    }
    if (action === 'deletion-admin') {
      const pending = await requests.find({state:'pending'},{projection:{_id:0,reference:1,email:1,owner:1,scope:1,created:1}}).sort({created:1}).limit(100).toArray();
      return reply(200,{requests:pending});
    }
    if (action === 'deletion-complete') {
      // After the operator has completed the manual workflow and notified the
      // requester, remove the identifying request record atomically.
      const result = await requests.deleteOne({reference:body.reference,state:'pending'});
      if (!result.deletedCount) return reply(404,{error:'Pending request not found'});
      return reply(200,{ok:true});
    }
    return reply(404,{error:'Unknown request'});
  } catch { return reply(503,{error:'Request service unavailable. Please use the support email on the deletion page.'}); }
}
