import type { Response,NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { createHash } from 'node:crypto';
import { env } from '../config.js';
import { query } from '../db.js';
import type { AuthRequest,AuthUser } from '../types.js';
import { HttpError } from '../utils/http.js';
export async function authenticate(req:AuthRequest,_res:Response,next:NextFunction){
 try{
  const header=req.header('authorization'); if(!header?.startsWith('Bearer ')) throw new HttpError(401,'Bearer token required','UNAUTHORIZED');
  const token=header.slice(7); let userId:string;
  try { const decoded=jwt.verify(token,env.JWT_SECRET) as jwt.JwtPayload; userId=String(decoded.sub); }
  catch { const hash=createHash('sha256').update(token).digest('hex'); const found=await query<{user_id:string}>(`SELECT user_id FROM eval_tokens WHERE token_hash=$1 AND (expires_at IS NULL OR expires_at>now())`,[hash]); if(!found.rowCount) throw new HttpError(401,'Invalid or expired token','UNAUTHORIZED'); userId=found.rows[0].user_id; }
  const result=await query<AuthUser>(`SELECT id,email,full_name,city,diet,allergens,default_budget,address_line,latitude,longitude FROM users WHERE id=$1`,[userId]);
  if(!result.rowCount) throw new HttpError(401,'User not found','UNAUTHORIZED'); req.user=result.rows[0]; next();
 }catch(e){next(e);}
}
