import handler from '../auth.js';
export default (req,res)=>{req.query={...req.query,action:'callback'};return handler(req,res);};
