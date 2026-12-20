/** Forwarding self-serve rules. Pure; Cloudflare I/O is phase-2 proposal.
 * Paid only, verified domain, Gmail click-verify, no catch-all/loops. */
import{normalizeDomain}from"./ses-identity";
export const FORWARDING_QUOTA={trial:0,launch:2,starter:5,growth:25}as const;
const reserved=new Set(["admin","billing","support","postmaster","abuse","security"]);
export function validateAlias(alias:string,domain:string,ownedDomains:readonly string[]){
 const a=alias.trim().toLowerCase(),d=normalizeDomain(domain);
 if(!d||!ownedDomains.map(x=>x.toLowerCase()).includes(d))return{ok:false as const,name:"domain_not_owned"};
 if(a==="*"||a==="catch-all")return{ok:false as const,name:"catch_all_blocked"};
 if(!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(a))return{ok:false as const,name:"alias_invalid"};
 if(reserved.has(a))return{ok:false as const,name:"alias_reserved"};
 return{ok:true as const,address:`${a}@${d}`}}
export function forwardingEligibility(p:{plan:keyof typeof FORWARDING_QUOTA;paidActive:boolean;verifiedDomain:boolean;activeAliases:number;destinationVerified:boolean;destination:string;aliasAddress:string}){
 if(!p.paidActive||p.plan==="trial")return{ok:false,name:"paid_required"};
 if(!p.verifiedDomain)return{ok:false,name:"domain_required"};
 if(p.activeAliases>=FORWARDING_QUOTA[p.plan])return{ok:false,name:"quota_reached"};
 if(!p.destinationVerified)return{ok:false,name:"destination_unverified"};
 if(p.destination.toLowerCase()===p.aliasAddress.toLowerCase())return{ok:false,name:"loop_blocked"};
 return{ok:true,name:"ready"}}
