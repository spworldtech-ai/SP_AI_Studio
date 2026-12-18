import handler from '../connect.js';
export default (req,res)=>{req.query={...req.query,action:'callback',provider:'youtube'};return handler(req,res);};
