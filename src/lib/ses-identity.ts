/** SES identity automation rules. Pure; I/O in ses-identity.server.ts.
 * Sending unlocks only ownership + DKIM + MAIL FROM all verified. */
export type DnsRecord={type:"TXT"|"CNAME"|"MX";name:string;value:string;priority?:number;purpose:string};
export const domainRe=/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
export function normalizeDomain(d:string){const v=d.trim().toLowerCase().replace(/\.$/,"");return domainRe.test(v)?v:null}
export function dnsRecordsFor(domain:string,ownershipToken:string,dkimTokens:string[]=[]):DnsRecord[]{
 const r:DnsRecord[]=[
  {type:"TXT",name:`_replay.${domain}`,value:`replay-verify=${ownershipToken}`,purpose:"ownership"},
  {type:"TXT",name:domain,value:"v=spf1 include:amazonses.com -all",purpose:"spf"},
  {type:"TXT",name:`_dmarc.${domain}`,value:"v=DMARC1; p=none;",purpose:"dmarc"},
  {type:"MX",name:`mail.${domain}`,value:"feedback-smtp.eu-north-1.amazonses.com",priority:10,purpose:"mail-from"},
  {type:"TXT",name:`mail.${domain}`,value:"v=spf1 include:amazonses.com ~all",purpose:"mail-from-spf"}];
 for(const t of dkimTokens) r.push({type:"CNAME",name:`${t}._domainkey.${domain}`,value:`${t}.dkim.amazonses.com`,purpose:"dkim"});
 return r}
export type IdentityState={ownership:boolean;dkim:boolean;mailFrom:boolean};
export const sendingUnlocked=(s:IdentityState)=>s.ownership&&s.dkim&&s.mailFrom;
export function missingStep(s:IdentityState){return !s.ownership?"ownership":!s.dkim?"dkim":!s.mailFrom?"mail-from":null}
export function createIdentityPayload(domain:string){return{EmailIdentity:domain,DkimSigningAttributes:{NextSigningKeyLength:"RSA_2048_BIT"}}}
export function mailFromPayload(domain:string){return{MailFromDomain:`mail.${domain}`,BehaviorOnMxFailure:"USE_DEFAULT_VALUE"}}
export function feedbackPayload(topicArn:string){return{BounceTopicArn:topicArn,ComplaintTopicArn:topicArn,DeliveryTopicArn:topicArn,IncludeOriginalHeaders:false}}
