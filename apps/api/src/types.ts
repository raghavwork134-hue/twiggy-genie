import type { Request } from 'express';
export type Diet='veg'|'nonveg'|'jain'|'eggetarian';
export interface AuthUser { id:string; email:string; full_name:string; city:string; diet:Diet; allergens:string[]; default_budget:number; address_line:string|null; latitude:number|null; longitude:number|null }
export interface AuthRequest extends Request { user?:AuthUser }
