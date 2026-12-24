import { Router } from 'express';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { env } from '../config.js';
import { pool,query } from '../db.js';
import { asyncHandler,HttpError,haversineKm } from '../utils/http.js';
import { assertDishAllowed } from '../services/policy.js';
import type { AuthRequest } from '../types.js';
const router=Router();
const cityCenters:Record<string,[number,number]>={Bengaluru:[12.9716,77.5946],Mumbai:[19.076,72.8777],Delhi:[28.6139,77.209],Hyderabad:[17.385,78.4867],Chennai:[13.0827,80.2707],Pune:[18.5204,73.8567]};
const userId=(req:AuthRequest)=>req.user!.id;
const cartSql=`SELECT c.id AS cart_id,ci.dish_id,ci.quantity,ci.unit_price,d.name,d.veg_type,d.jain_friendly,d.allergens,d.restaurant_id,r.name AS restaurant_name,r.is_open FROM carts c LEFT JOIN cart_items ci ON ci.cart_id=c.id LEFT JOIN dishes d ON d.id=ci.dish_id LEFT JOIN restaurants r ON r.id=d.restaurant_id WHERE c.user_id=$1 ORDER BY ci.dish_id`;
async function getCart(uid:string){const r=await query<any>(cartSql,[uid]);const items=r.rows.filter(x=>x.dish_id).map(x=>({dish_id:x.dish_id,name:x.name,restaurant_id:x.restaurant_id,restaurant_name:x.restaurant_name,quantity:x.quantity,unit_price:Number(x.unit_price),line_total:Number(x.unit_price)*x.quantity}));return {cart_id:r.rows[0]?.cart_id??null,items,subtotal:items.reduce((s:any,i:any)=>s+i.line_total,0)};}
async function fingerprint(uid:string){const c=await getCart(uid);return createHash('sha256').update(JSON.stringify(c.items.map((i:any)=>[i.dish_id,i.quantity,i.unit_price]))).digest('hex');}
router.get('/restaurants',asyncHandler(async(req,res)=>{const q=z.object({city:z.string().optional(),cuisine:z.string().optional(),veg:z.enum(['true','false']).transform(v=>v==='true').optional(),min_rating:z.coerce.number().min(0).max(5).optional(),max_price:z.coerce.number().positive().optional(),max_eta_minutes:z.coerce.number().positive().optional(),open_only:z.enum(['true','false']).transform(v=>v==='true').default('true'),limit:z.coerce.number().int().min(1).max(100).default(30)}).parse(req.query);const values:any[]=[];const where:string[]=[];const add=(sql:string,v:any)=>{values.push(v);where.push(sql.replace('?',`$${values.length}`));};if(q.city)add('city=?',q.city);if(q.cuisine)add('cuisine ILIKE ?',`%${q.cuisine}%`);if(q.min_rating!==undefined)add('r.rating>=?',q.min_rating);if(q.veg){where.push("EXISTS (SELECT 1 FROM dishes fd WHERE fd.restaurant_id=r.id AND fd.veg_type='veg' AND fd.is_available=true)");}if(q.max_price!==undefined){values.push(q.max_price);where.push(`EXISTS (SELECT 1 FROM dishes pd WHERE pd.restaurant_id=r.id AND pd.is_available=true AND pd.price<=$${values.length})`);}if(q.open_only)add('is_open=?',true);values.push(q.limit);const sql=`SELECT r.*,COUNT(d.id) FILTER(WHERE d.is_available) AS available_dishes,MIN(d.prep_minutes) FILTER(WHERE d.is_available) AS min_prep_minutes FROM restaurants r LEFT JOIN dishes d ON d.restaurant_id=r.id ${where.length?'WHERE '+where.join(' AND '):''} GROUP BY r.id ORDER BY r.rating DESC LIMIT $${values.length}`;const r=await query(sql,values);const restaurants=r.rows.map((row:any)=>{const center=cityCenters[row.city]??cityCenters[req.user!.city];const sameCity=row.city===req.user!.city;const fromLat=sameCity?(req.user!.latitude??center[0]):center[0];const fromLng=sameCity?(req.user!.longitude??center[1]):center[1];const km=haversineKm(fromLat,fromLng,Number(row.latitude),Number(row.longitude));const eta=Math.ceil(Number(row.min_prep_minutes??0)+km/25*60);return {...row,eta_minutes:eta};}).filter((row:any)=>q.max_eta_minutes===undefined||row.eta_minutes<=q.max_eta_minutes);res.json({restaurants});}));
router.get('/restaurants/:id/menu',asyncHandler(async(req,res)=>{const restaurant=await query('SELECT id,name,city,cuisine,rating,is_open,description FROM restaurants WHERE id=$1',[req.params.id]);if(!restaurant.rowCount)throw new HttpError(404,'Restaurant not found','NOT_FOUND');const f=z.object({diet:z.enum(['veg','jain','eggetarian','nonveg']).optional(),max_price:z.coerce.number().positive().optional(),spice_level:z.coerce.number().int().min(0).max(5).optional()}).parse(req.query);const vals:any[]=[req.params.id];const where=['restaurant_id=$1','is_available=true'];if(f.max_price){vals.push(f.max_price);where.push(`price<=$${vals.length}`);}if (f.spice_level !== undefined) {
  vals.push(f.spice_level);
  where.push(`spice_level <= $${vals.length}`);
}if(f.diet==='veg'){where.push("veg_type='veg'");}if(f.diet==='jain'){where.push("veg_type='veg' AND jain_friendly=true");}if(f.diet==='eggetarian'){where.push("veg_type IN ('veg','egg')");}const dishes = await query(
  `SELECT * FROM dishes
   WHERE ${where.join(' AND ')}
   ORDER BY name ASC`,
  vals
);

const safeDishes = dishes.rows.filter((dish: any) => {
  try {
    assertDishAllowed(
      dish,
      req.user!.diet,
      req.user!.allergens
    );
    return true;
  } catch (error) {
    if (
      error instanceof HttpError &&
      ['ALLERGEN_CONFLICT', 'DIET_CONFLICT'].includes(error.code)
    ) {
      return false;
    }

    throw error;
  }
});

res.json({
  restaurant: restaurant.rows[0],
  dishes: safeDishes
});}));
router.get('/cart',asyncHandler(async(req:AuthRequest,res)=>res.json(await getCart(userId(req)))));
router.post('/cart/items',asyncHandler(async(req:AuthRequest,res)=>{const data=z.object({dish_id:z.string().regex(/^D\d{4}$/),quantity:z.number().int().min(1).max(99).default(1)}).parse(req.body);const uid=userId(req);const dish=await query<any>(`SELECT d.*,r.is_open,r.name AS restaurant_name FROM dishes d JOIN restaurants r ON r.id=d.restaurant_id WHERE d.id=$1 AND d.is_available=true`,[data.dish_id]);if(!dish.rowCount)throw new HttpError(404,'Dish unavailable','DISH_UNAVAILABLE');const d=dish.rows[0];if(!d.is_open)throw new HttpError(409,'Restaurant is closed','RESTAURANT_CLOSED');assertDishAllowed(d,req.user!.diet,req.user!.allergens);const c=await query('SELECT id FROM carts WHERE user_id=$1',[uid]);const cartId=c.rows[0].id;const existing=await query<any>(`SELECT d.restaurant_id FROM cart_items ci JOIN dishes d ON d.id=ci.dish_id WHERE ci.cart_id=$1 LIMIT 1`,[cartId]);if(existing.rowCount&&existing.rows[0].restaurant_id!==d.restaurant_id)throw new HttpError(409,'A cart can contain dishes from only one restaurant. Clear it before switching.','MIXED_RESTAURANTS');await query(`INSERT INTO cart_items(cart_id,dish_id,quantity,unit_price) VALUES($1,$2,$3,$4) ON CONFLICT(cart_id,dish_id) DO UPDATE SET quantity=LEAST(99,cart_items.quantity+EXCLUDED.quantity),unit_price=EXCLUDED.unit_price`,[cartId,d.id,data.quantity,d.price]);await query('UPDATE carts SET updated_at=now() WHERE id=$1',[cartId]);res.status(201).json(await getCart(uid));}));
router.patch('/cart/items/:dishId',asyncHandler(async(req:AuthRequest,res)=>{const q=z.object({quantity:z.number().int().min(0).max(99)}).parse(req.body);const c=await query('SELECT id FROM carts WHERE user_id=$1',[userId(req)]);if(!c.rowCount)throw new HttpError(404,'Cart not found');if(q.quantity===0)await query('DELETE FROM cart_items WHERE cart_id=$1 AND dish_id=$2',[c.rows[0].id,req.params.dishId]);else await query('UPDATE cart_items SET quantity=$3 WHERE cart_id=$1 AND dish_id=$2',[c.rows[0].id,req.params.dishId,q.quantity]);res.json(await getCart(userId(req)));}));
router.delete('/cart',asyncHandler(async(req:AuthRequest,res)=>{const c=await query('SELECT id FROM carts WHERE user_id=$1',[userId(req)]);if(c.rowCount)await query('DELETE FROM cart_items WHERE cart_id=$1',[c.rows[0].id]);res.json({message:'Cart cleared',...(await getCart(userId(req)))});}));
router.post('/orders/preview',asyncHandler(async(req:AuthRequest,res)=>{const uid=userId(req);const cart=await getCart(uid);if(!cart.items.length)throw new HttpError(400,'Cart is empty','EMPTY_CART');if(cart.items.reduce((s:number,i:any)=>s+i.quantity,0)===0)throw new HttpError(400,'Cart is empty');const restaurants=[...new Set(cart.items.map((i:any)=>i.restaurant_id))];if(restaurants.length!==1)throw new HttpError(409,'Cart must contain one restaurant');const r = await query<any>(
  'SELECT * FROM restaurants WHERE id=$1',
  [restaurants[0]]
);

if (!r.rowCount || !r.rows[0].is_open) {
  throw new HttpError(409, 'Restaurant is closed', 'RESTAURANT_CLOSED');
}

// A delivery address is mandatory before previewing an order.
if (!req.user!.address_line?.trim()) {
  throw new HttpError(
    400,
    'Please add a delivery address before previewing your order.',
    'DELIVERY_ADDRESS_REQUIRED'
  );
}

// Prevent cross-city delivery when the platform does not support it.
if (r.rows[0].city !== req.user!.city) {
  throw new HttpError(
    409,
    `This restaurant is in ${r.rows[0].city}, but your delivery city is ${req.user!.city}. Cross-city delivery is not supported.`,
    'CROSS_CITY_DELIVERY'
  );
}const p=await query<any>('SELECT d.* FROM cart_items ci JOIN carts c ON c.id=ci.cart_id JOIN dishes d ON d.id=ci.dish_id WHERE c.user_id=$1',[uid]);for(const d of p.rows)assertDishAllowed(d,req.user!.diet,req.user!.allergens);const total=cart.subtotal;const confirmation=await query(`INSERT INTO order_confirmations(user_id,cart_fingerprint,total,expires_at) VALUES($1,$2,$3,now()+($4 * interval '1 second')) RETURNING id,expires_at`,[uid,await fingerprint(uid),total,env.CONFIRMATION_TTL_SECONDS]);const restaurantCity = r.rows[0].city;
const center = cityCenters[restaurantCity];

if (!center) {
  throw new HttpError(400, 'Restaurant city coordinates unavailable');
}

const sameCity = restaurantCity === req.user!.city;

const lat = sameCity
  ? (req.user!.latitude ?? center[0])
  : center[0];

const lng = sameCity
  ? (req.user!.longitude ?? center[1])
  : center[1];

const km = haversineKm(
  lat,
  lng,
  Number(r.rows[0].latitude),
  Number(r.rows[0].longitude)
);

const prep = p.rows.reduce(
  (m: number, d: any) => Math.max(m, Number(d.prep_minutes)),
  0
);

const eta = Math.ceil(prep + (km / 25) * 60);res.json({confirmation_id:confirmation.rows[0].id,expires_at:confirmation.rows[0].expires_at,restaurant:r.rows[0].name,items:cart.items,subtotal:total,delivery_fee:0,total,eta_minutes:eta,currency:'INR',requires_explicit_confirmation:total>2000,message:total>2000?'Total exceeds ₹2,000. Please explicitly confirm this amount again before placing the order.':'Review the cart and confirm before placing the order.'});}));
router.post('/orders',asyncHandler(async(req:AuthRequest,res)=>{const {confirmation_id,explicit_high_value_confirm}=z.object({confirmation_id:z.string().uuid(),explicit_high_value_confirm:z.boolean().default(false)}).parse(req.body);const uid=userId(req);const client=await pool.connect();try{await client.query('BEGIN');const conf = await client.query(
  `SELECT *,
          (expires_at <= now()) AS is_expired
   FROM order_confirmations
   WHERE id=$1 AND user_id=$2
   FOR UPDATE`,
  [confirmation_id, uid]
);if(!conf.rowCount)throw new HttpError(400,'Invalid confirmation ID','INVALID_CONFIRMATION');const c=conf.rows[0];if (c.consumed_at || c.is_expired) {
  throw new HttpError(
    400,
    'Confirmation expired or already used',
    'CONFIRMATION_EXPIRED'
  );
}const cart = await client.query<any>(
  `SELECT
    ci.dish_id,
    ci.quantity,
    ci.unit_price,
    d.name,
    d.restaurant_id,
    r.is_open,
    r.city AS restaurant_city,
    d.veg_type,
    d.jain_friendly,
    d.allergens
  FROM carts ca
  JOIN cart_items ci ON ci.cart_id = ca.id
  JOIN dishes d ON d.id = ci.dish_id
  JOIN restaurants r ON r.id = d.restaurant_id
  WHERE ca.user_id = $1
  ORDER BY ci.dish_id
  FOR UPDATE`,
  [uid]
);if(!cart.rowCount)throw new HttpError(400,'Cart is empty');// Require a real delivery address.
if (!req.user!.address_line?.trim()) {
  throw new HttpError(
    400,
    'Please add a delivery address before placing your order.',
    'DELIVERY_ADDRESS_REQUIRED'
  );
}

// Prevent unsupported cross-city delivery.
if (cart.rows.some((item: any) => item.restaurant_city !== req.user!.city)) {
  throw new HttpError(
    409,
    'Cross-city delivery is not supported. Choose a restaurant in your delivery city.',
    'CROSS_CITY_DELIVERY'
  );
}const fp=createHash('sha256').update(JSON.stringify(cart.rows.map((i:any)=>[i.dish_id,i.quantity,Number(i.unit_price)]))).digest('hex');if(fp!==c.cart_fingerprint)throw new HttpError(409,'Cart changed after preview. Preview it again.','CART_CHANGED');if(cart.rows.some((i:any)=>!i.is_open))throw new HttpError(409,'Restaurant is closed','RESTAURANT_CLOSED');for(const d of cart.rows)assertDishAllowed(d,req.user!.diet,req.user!.allergens);const subtotal=cart.rows.reduce((s:number,i:any)=>s+Number(i.unit_price)*i.quantity,0);if(Math.abs(subtotal-Number(c.total))>0.001)throw new HttpError(409,'Cart total changed');if(subtotal>2000&&!explicit_high_value_confirm)throw new HttpError(400,'Orders above ₹2,000 require explicit renewed confirmation. Retry only after the user confirms the amount.','HIGH_VALUE_CONFIRMATION');const restaurantId=cart.rows[0].restaurant_id;const order=await client.query<any>(`INSERT INTO orders(user_id,restaurant_id,status,subtotal,delivery_fee,total,delivery_address,confirmation_id) VALUES($1,$2,'PLACED',$3,0,$3,$4,$5) RETURNING *`,[uid,restaurantId,subtotal,req.user!.address_line??`${req.user!.city} (address not provided)`,confirmation_id]);for(const i of cart.rows)await client.query(`INSERT INTO order_items(order_id,dish_id,dish_name_snapshot,quantity,unit_price) VALUES($1,$2,$3,$4,$5)`,[order.rows[0].id,i.dish_id,i.name,i.quantity,i.unit_price]);await client.query(`INSERT INTO order_status_events(order_id,status) VALUES($1,'PLACED')`,[order.rows[0].id]);await client.query('UPDATE order_confirmations SET consumed_at=now() WHERE id=$1',[confirmation_id]);await client.query('DELETE FROM cart_items WHERE cart_id=(SELECT id FROM carts WHERE user_id=$1)',[uid]);await client.query('COMMIT');res.status(201).json({order:order.rows[0],items:cart.rows.map((i:any)=>({dish_id:i.dish_id,name:i.name,quantity:i.quantity,unit_price:i.unit_price})),message:'Order placed'});}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}}));
router.get('/orders',asyncHandler(async(req:AuthRequest,res)=>{const r=await query('SELECT * FROM orders WHERE user_id=$1 ORDER BY created_at DESC',[userId(req)]);res.json({orders:r.rows});}));
router.get('/orders/:id/track',asyncHandler(async(req:AuthRequest,res)=>{const r=await query('SELECT * FROM orders WHERE id=$1 AND user_id=$2',[req.params.id,userId(req)]);if(!r.rowCount)throw new HttpError(404,'Order not found','NOT_FOUND');const events=await query('SELECT status,created_at FROM order_status_events WHERE order_id=$1 ORDER BY created_at',[req.params.id]);res.json({order:r.rows[0],events:events.rows});}));
router.post('/orders/:id/simulate-step',asyncHandler(async(req:AuthRequest,res)=>{const client=await pool.connect();try{await client.query('BEGIN');const r=await client.query('SELECT * FROM orders WHERE id=$1 AND user_id=$2 FOR UPDATE',[req.params.id,userId(req)]);if(!r.rowCount)throw new HttpError(404,'Order not found');const sequence=['PLACED','ACCEPTED','PREPARING','OUT_FOR_DELIVERY','DELIVERED'];const current=r.rows[0].status;const next=sequence[Math.min(sequence.indexOf(current)+1,sequence.length-1)];if(current==='CANCELLED'||current==='DELIVERED')throw new HttpError(409,`Cannot advance an order in ${current} state`);await client.query('UPDATE orders SET status=$2,updated_at=now() WHERE id=$1',[req.params.id,next]);await client.query('INSERT INTO order_status_events(order_id,status) VALUES($1,$2)',[req.params.id,next]);await client.query('COMMIT');res.json({order_id:req.params.id,status:next});}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}}));
router.post('/orders/:id/cancel',asyncHandler(async(req:AuthRequest,res)=>{const client=await pool.connect();try{await client.query('BEGIN');const r=await client.query('SELECT * FROM orders WHERE id=$1 AND user_id=$2 FOR UPDATE',[req.params.id,userId(req)]);if(!r.rowCount)throw new HttpError(404,'Order not found');if(!['PLACED','ACCEPTED'].includes(r.rows[0].status))throw new HttpError(409,'Order can no longer be cancelled','CANCELLATION_NOT_ALLOWED');await client.query("UPDATE orders SET status='CANCELLED',updated_at=now() WHERE id=$1",[req.params.id]);await client.query("INSERT INTO order_status_events(order_id,status) VALUES($1,'CANCELLED')",[req.params.id]);await client.query('COMMIT');res.json({order_id:req.params.id,status:'CANCELLED'});}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}}));
export default router;
