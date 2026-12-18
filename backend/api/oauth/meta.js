import handler from '../connect.js';
export default (req,res)=>{req.query={...req.query,action:'callback',provider:'meta'};return handler(req,res);};
