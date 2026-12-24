import { HttpError } from '../utils/http.js';
import type { Diet } from '../types.js';
export type DishPolicy={veg_type:'veg'|'egg'|'nonveg';jain_friendly:boolean;allergens:string[]};
export function assertDishAllowed(dish:DishPolicy,diet:Diet,allergens:string[]){
 const blocked=dish.allergens.filter(a=>allergens.map(x=>x.toLowerCase()).includes(a.toLowerCase()));
 if(blocked.length) throw new HttpError(422,`Dish conflicts with allergen profile: ${blocked.join(', ')}`,'ALLERGEN_CONFLICT');
 const allowed=diet==='veg'?dish.veg_type==='veg':diet==='jain'?dish.veg_type==='veg'&&dish.jain_friendly:diet==='eggetarian'?dish.veg_type!=='nonveg':true;
 if(!allowed) throw new HttpError(422,`Dish is not compatible with ${diet} diet`,'DIET_CONFLICT');
}
