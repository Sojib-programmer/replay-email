import{createIdentityPayload,feedbackPayload,mailFromPayload,normalizeDomain}from"./ses-identity";
import{sesConfig,type SesEnv}from"./ses.server";
/** SES identity automation API. Default OFF: requires
 * AWS_SES_AUTOMATION_ENABLED=1 + AWS_SES_SNS_TOPIC_ARN. Existing send-only
 * IAM key cannot call these — provision a separate scoped key first. */
export type SesIdentityEnv=SesEnv&{AWS_SES_AUTOMATION_ENABLED?:string;AWS_SES_SNS_TOPIC_ARN?:string};
export function automationReady(env:SesIdentityEnv=process.env){
 return Boolean(sesConfig(env)&&env.AWS_SES_AUTOMATION_ENABLED==="1"&&env.AWS_SES_SNS_TOPIC_ARN?.startsWith("arn:aws:sns:"))}
async function signed(env:SesIdentityEnv,method:string,path:string,body?:unknown,fetchFn:typeof fetch=fetch){
 const c=sesConfig(env)!;const payload=body?JSON.stringify(body):"";
 const host=`email.${c.region}.amazonaws.com`;const amz=new Date().toISOString().replace(/[:-]|\.\d{3}/g,"");
 const hex=(b:ArrayBuffer)=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
 const sha=async(s:string)=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
 const canon=[method,path,"",`content-type:application/json\nhost:${host}\nx-amz-date:${amz}\n`,"content-type;host;x-amz-date",await sha(payload)].join("\n");
 const scope=`${amz.slice(0,8)}/${c.region}/ses/aws4_request`;
 const sts=["AWS4-HMAC-SHA256",amz,scope,await sha(canon)].join("\n");
 let key:ArrayBuffer|Uint8Array=new TextEncoder().encode(`AWS4${c.secretAccessKey}`);
 for(const p of[amz.slice(0,8),c.region,"ses","aws4_request"]){
  const k=await crypto.subtle.importKey("raw",key as BufferSource,{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  key=await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(p))}
 const k=await crypto.subtle.importKey("raw",key as BufferSource,{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const sig=hex(await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(sts)));
 const res=await fetchFn(`https://${host}${path}`,{method,headers:{"content-type":"application/json","x-amz-date":amz,authorization:`AWS4-HMAC-SHA256 Credential=${c.accessKeyId}/${scope}, SignedHeaders=content-type;host;x-amz-date, Signature=${sig}`},...(payload?{body:payload}:{}),signal:AbortSignal.timeout(15000)});
 const json=await res.json().catch(()=>({}));
 return{ok:res.ok,status:res.status,json}}
export async function provisionSesIdentity(domainRaw:string,env:SesIdentityEnv=process.env,fetchFn:typeof fetch=fetch){
 const domain=normalizeDomain(domainRaw);
 if(!domain)return{ok:false as const,name:"domain_invalid"};
 if(!automationReady(env))return{ok:false as const,name:"automation_not_configured",message:"SES automation off or SNS topic missing; manual onboarding."};
 const id=await signed(env,"POST","/v2/email/identities",createIdentityPayload(domain),fetchFn);
 if(!id.ok&&id.status!==409)return{ok:false as const,name:"ses_identity_failed",status:id.status};
 const mf=await signed(env,"PUT",`/v2/email/identities/${domain}/mail-from`,mailFromPayload(domain),fetchFn);
 const fb=await signed(env,"PUT",`/v2/email/identities/${domain}/feedback`,feedbackPayload(env.AWS_SES_SNS_TOPIC_ARN!),fetchFn);
 return{ok:mf.ok&&fb.ok,domain,identityStatus:id.status,mailFromOk:mf.ok,feedbackOk:fb.ok}}
