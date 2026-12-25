export const SOCIAL_CONNECT_PRICE=5000;
export function socialAccess(user,role){return role==='admin'||!!(user&&!user.suspended&&user.socialAccessPaidAt);}
