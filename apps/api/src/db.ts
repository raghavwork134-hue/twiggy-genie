import pg from 'pg';
import { env } from './config.js';
const {Pool}=pg;
export const pool=new Pool({connectionString:env.DATABASE_URL,ssl:env.NODE_ENV==='production'?{rejectUnauthorized:false}:undefined,max:10,idleTimeoutMillis:30000});
pool.on('error',(err)=>console.error('Unexpected PostgreSQL pool error',err));
export async function query<T extends pg.QueryResultRow=any>(text:string,params:unknown[]=[]){return pool.query<T>(text,params as any[]);}
