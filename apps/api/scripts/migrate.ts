import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pool } from '../src/db.js';
try{const schema=await readFile(resolve(process.cwd(),'../../database/schema.sql'),'utf8');await pool.query(schema);await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION; ALTER TABLE users ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;`);console.log('Database schema applied.');}catch(e){console.error(e);process.exitCode=1;}finally{await pool.end();}
