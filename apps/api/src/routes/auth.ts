import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomBytes,createHash } from 'node:crypto';
import { z } from 'zod';
import { env } from '../config.js';
import { query } from '../db.js';
import { asyncHandler,HttpError } from '../utils/http.js';
import { authenticate } from '../middleware/auth.js';
const router=Router();
const cities=['Bengaluru','Mumbai','Delhi','Hyderabad','Chennai','Pune'] as const;
const profile = z.object({
  diet: z.enum(['veg', 'jain', 'eggetarian', 'nonveg']),
  allergens: z.array(z.string().min(1)).default([]),
  city: z.enum(cities),
  budget: z.number().nonnegative().default(500),
  address_line: z.string().trim().min(5).optional()
});
const registerSchema=z.object({email:z.string().email(),password:z.string().min(8),full_name:z.string().min(2),phone:z.string().optional(),address_line:z.string().optional(),city:z.enum(cities),diet:z.enum(['veg','jain','eggetarian','nonveg']),allergens:z.array(z.string()).default([]),default_budget:z.number().nonnegative().default(500),latitude:z.number().min(-90).max(90).optional(),longitude:z.number().min(-180).max(180).optional()});
function sign(id:string){return jwt.sign({},env.JWT_SECRET,{subject:id,expiresIn:env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn']});}
router.post('/register',asyncHandler(async(req,res)=>{const data=registerSchema.parse(req.body);const hash=await bcrypt.hash(data.password,12);const r=await query(`INSERT INTO users(email,password_hash,full_name,phone,address_line,city,diet,allergens,default_budget,latitude,longitude) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id,email,full_name,city,diet,allergens,default_budget,address_line,latitude,longitude`,[data.email.toLowerCase(),hash,data.full_name,data.phone??null,data.address_line??null,data.city,data.diet,data.allergens,data.default_budget,data.latitude??null,data.longitude??null]);const user=r.rows[0];await query('INSERT INTO carts(user_id) VALUES($1)',[user.id]);res.status(201).json({token:sign(user.id),user});}));
router.post('/login',asyncHandler(async(req,res)=>{const data=z.object({email:z.string().email(),password:z.string().min(1)}).parse(req.body);const r=await query('SELECT * FROM users WHERE email=$1',[data.email.toLowerCase()]);if(!r.rowCount||!(await bcrypt.compare(data.password,r.rows[0].password_hash)))throw new HttpError(401,'Invalid email or password','INVALID_CREDENTIALS');const u=r.rows[0];res.json({token:sign(u.id),user:{id:u.id,email:u.email,full_name:u.full_name,city:u.city,diet:u.diet,allergens:u.allergens,default_budget:u.default_budget,address_line:u.address_line,latitude:u.latitude,longitude:u.longitude}});}));
router.post('/token',asyncHandler(async(req,res)=>{const p=profile.parse(req.body);const email=`eval-${randomBytes(12).toString('hex')}@twiggy.local`;const password= randomBytes(32).toString('hex');const hash=await bcrypt.hash(password,10);const u = await query(
  `INSERT INTO users(
    email,
    password_hash,
    full_name,
    city,
    diet,
    allergens,
    default_budget,
    address_line
  )
  VALUES($1,$2,'Evaluation User',$3,$4,$5,$6,$7)
  RETURNING id`,
  [
    email,
    hash,
    p.city,
    p.diet,
    p.allergens,
    p.budget,
    p.address_line ?? null
  ]
);await query('INSERT INTO carts(user_id) VALUES($1)',[u.rows[0].id]);const token=randomBytes(32).toString('base64url');const tokenHash=createHash('sha256').update(token).digest('hex');await query('INSERT INTO eval_tokens(user_id,token_hash,expires_at) VALUES($1,$2,now()+($3 * interval \'1 day\'))',[u.rows[0].id,tokenHash,env.EVAL_TOKEN_TTL_DAYS]);res.status(201).json({token});}));

// Get the authenticated user's profile
router.get('/me', authenticate, asyncHandler(async (req, res) => {
  res.json({ user: req.user });
}));

// Update the authenticated user's delivery profile
const updateProfileSchema = z.object({
  city: z.enum(cities).optional(),
  address_line: z.string().trim().min(5).max(300).optional()
}).refine(
  data => Object.keys(data).length > 0,
  { message: 'At least one profile field is required' }
).refine(
  data => !data.city || !!data.address_line,
  { message: 'Provide the delivery address when changing city' }
);

router.patch('/me', authenticate, asyncHandler(async (req, res) => {
  const data = updateProfileSchema.parse(req.body);

  const result = await query(
    `UPDATE users
     SET city = COALESCE($1, city),
         address_line = COALESCE($2, address_line)
     WHERE id = $3
     RETURNING id, email, full_name, city, diet, allergens,
               default_budget, address_line, latitude, longitude`,
    [
      data.city ?? null,
      data.address_line ?? null,
      req.user.id
    ]
  );

  if (!result.rowCount) {
    throw new HttpError(404, 'User not found', 'USER_NOT_FOUND');
  }

  res.json({ user: result.rows[0] });
}));

export default router;
