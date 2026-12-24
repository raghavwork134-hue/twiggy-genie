import { describe,it,expect } from 'vitest';
import { assertDishAllowed } from '../src/services/policy.js';
describe('backend food guardrails',()=>{
 const base={veg_type:'veg' as const,jain_friendly:true,allergens:[] as string[]};
 it('blocks an allergen regardless of diet',()=>expect(()=>assertDishAllowed({...base,allergens:['peanut']},'veg',['peanut'])).toThrow(/allergen/));
 it('blocks meat for vegetarian users',()=>expect(()=>assertDishAllowed({...base,veg_type:'nonveg'},'veg',[])).toThrow(/diet/));
 it('blocks non-Jain dish for Jain users',()=>expect(()=>assertDishAllowed({...base,jain_friendly:false},'jain',[])).toThrow(/diet/));
 it('allows egg for eggetarian users',()=>expect(()=>assertDishAllowed({...base,veg_type:'egg'},'eggetarian',[])).not.toThrow());
 it('blocks egg for vegetarian users',()=>expect(()=>assertDishAllowed({...base,veg_type:'egg'},'veg',[])).toThrow(/diet/));
});
