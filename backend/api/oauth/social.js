// A single Vercel entry point for the three existing social OAuth callbacks.
import connect from '../connect.js';
const providers = new Set(['meta', 'tiktok', 'youtube']);
export default function socialCallback(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const provider = req.query?.spProvider;
  if (req.method !== 'GET' || typeof provider !== 'string' || !providers.has(provider)) {
    return res.status(400).json({error: 'Invalid social callback'});
  }
  // Never allow the caller to override the action or provider through the query.
  // connect still checks the authenticated session and signed state bound to the provider and owner.
  req.query = {...req.query, action: 'callback', provider};
  return connect(req, res);
}
