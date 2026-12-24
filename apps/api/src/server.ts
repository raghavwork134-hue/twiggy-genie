import { app } from './app.js';
import { env } from './config.js';
import { pool } from './db.js';
const server=app.listen(env.PORT,()=>console.log(`Twiggy Commerce API listening on :${env.PORT}`));
async function shutdown(){server.close(async()=>{await pool.end();process.exit(0);});}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
