/** Checkout/manual activation state machine. Pure. No silent charge:
 * manual = written confirmation before payment; coupon = plan.ts. */
export type ActivationState="trial"|"requested"|"confirmed"|"active"|"expired"|"cancelled";
const next:Record<ActivationState,ActivationState[]>={trial:["requested","active"],requested:["confirmed","cancelled"],confirmed:["active","cancelled"],active:["expired","cancelled"],expired:["requested","active"],cancelled:["requested"]};
export const canTransition=(from:ActivationState,to:ActivationState)=>next[from].includes(to);
export function manualActivationRequest(p:{plan:"launch"|"starter"|"growth";verifiedDomains:number;alreadyPaid:boolean}){
 if(p.alreadyPaid)return{ok:false,name:"already_paid"};
 if(!p.verifiedDomains)return{ok:false,name:"domain_required"};
 return{ok:true,name:"requested",plan:p.plan,nextStep:"Written confirmation with price/tax/period before any payment; activation only after payment proof."}}
export const PRICES={launch:{usd:9,quota:10000},starter:{usd:19,quota:50000},growth:{usd:49,quota:200000}}as const;
