import{describe,expect,it}from"vitest";
import{dnsRecordsFor,normalizeDomain,sendingUnlocked,missingStep,parseIdentityStatus,identityState}from"../lib/ses-identity";
import{automationReady,provisionSesIdentity,getSesIdentity,sesSendingGate}from"../lib/ses-identity.server";
import{onboardingSteps}from"../lib/onboarding";
import{validateAlias,forwardingEligibility}from"../lib/forwarding";
import{canTransition,manualActivationRequest}from"../lib/checkout";
import{deliveryRow,dueRetries,shouldAutoDisable}from"../lib/webhook-log";
describe("automation",()=>{
 it("dns set + unlock gate",()=>{const r=dnsRecordsFor("tx.example.com","tok",["a","b","c"]);
  expect(r).toHaveLength(8);expect(r[0]?.value).toBe("replay-verify=tok");
  expect(normalizeDomain("TX.Example.com.")).toBe("tx.example.com");
  expect(sendingUnlocked({ownership:true,dkim:true,mailFrom:false})).toBe(false);
  expect(missingStep({ownership:true,dkim:false,mailFrom:false})).toBe("dkim")});
 it("ses automation default off, no call",async()=>{
  expect(automationReady({})).toBe(false);
  const r=await provisionSesIdentity("tx.example.com",{},async()=>{throw new Error("called")});
  expect(r).toMatchObject({ok:false,name:"automation_not_configured"})});
 it("ses status parse + gate states",async()=>{
  const ok=parseIdentityStatus({VerifiedForSendingStatus:true,DkimAttributes:{Status:"SUCCESS",Tokens:["a","b","c"]},MailFromAttributes:{MailFromDomain:"mail.tx.example.com",MailFromDomainStatus:"SUCCESS"}});
  expect(ok.dkimTokens).toHaveLength(3);
  expect(sendingUnlocked(identityState(true,ok))).toBe(true);
  const pending=parseIdentityStatus({DkimAttributes:{Status:"PENDING",Tokens:["a"]},MailFromAttributes:{MailFromDomainStatus:"PENDING"}});
  expect(missingStep(identityState(true,pending))).toBe("dkim");
  // gate: automation off => allowed (legacy domains untouched), no AWS call
  expect(await sesSendingGate("tx.example.com",{},async()=>{throw new Error("called")})).toEqual({allowed:true,missing:null});
  expect(await getSesIdentity("tx.example.com",{},async()=>{throw new Error("called")})).toBeNull()});
 it("provision returns dkim tokens, idempotent 409",async()=>{
  const env={AWS_REGION:"eu-north-1",AWS_SES_AUTOMATION_ENABLED:"1",AWS_SES_SNS_TOPIC_ARN:"arn:aws:sns:eu-north-1:608744603238:replay-ses-events",AWS_SES_AUTOMATION_ACCESS_KEY_ID:"AKIDEXAMPLE",AWS_SES_AUTOMATION_SECRET_ACCESS_KEY:"secret-example"};
  const calls:string[]=[];
  const fetchFn=async(url:string|URL|Request,init?:RequestInit)=>{
   const u=String(url);calls.push(`${init?.method} ${u}`);
   if(u.endsWith("/v2/email/identities"))return new Response("{}",{status:409});
   if(init?.method==="GET")return Response.json({VerifiedForSendingStatus:false,DkimAttributes:{Status:"PENDING",Tokens:["t1","t2","t3"]},MailFromAttributes:{MailFromDomain:"mail.tx.example.com",MailFromDomainStatus:"PENDING"}});
   return Response.json({})};
  const r=await provisionSesIdentity("tx.example.com",env,fetchFn as typeof fetch);
  expect(r).toMatchObject({ok:true,mailFromOk:true,feedbackOk:true});
  if("ses" in r)expect(r.ses?.dkimTokens).toEqual(["t1","t2","t3"]);
  expect(calls).toHaveLength(4);
  const gate=await sesSendingGate("tx.example.com",env,fetchFn as typeof fetch);
  expect(gate).toEqual({allowed:false,missing:"dkim"})});
 it("provision idempotent on 400 already-exist, other 400 fails",async()=>{
  const env={AWS_REGION:"eu-north-1",AWS_SES_AUTOMATION_ENABLED:"1",AWS_SES_SNS_TOPIC_ARN:"arn:aws:sns:eu-north-1:608744603238:replay-ses-events",AWS_SES_AUTOMATION_ACCESS_KEY_ID:"AKIDEXAMPLE",AWS_SES_AUTOMATION_SECRET_ACCESS_KEY:"secret-example"};
  const calls:string[]=[];
  const fetchFn=async(url:string|URL|Request,init?:RequestInit)=>{
   const u=String(url);calls.push(`${init?.method} ${u}`);
   if(u.endsWith("/v2/email/identities"))return Response.json({__type:"BadRequestException",message:"Email identity tx.artefector.com already exist."},{status:400});
   if(init?.method==="GET")return Response.json({VerifiedForSendingStatus:true,DkimAttributes:{Status:"SUCCESS",Tokens:["t1","t2","t3"]},MailFromAttributes:{MailFromDomain:"mail.tx.artefector.com",MailFromDomainStatus:"SUCCESS"}});
   return Response.json({})};
  const r=await provisionSesIdentity("tx.artefector.com",env,fetchFn as typeof fetch);
  expect(r).toMatchObject({ok:true,identityStatus:400,mailFromOk:true,feedbackOk:true});
  if("ses" in r)expect(r.ses?.dkimTokens).toEqual(["t1","t2","t3"]);
  expect(calls).toHaveLength(4);
  const bad=await provisionSesIdentity("tx.artefector.com",env,(async()=>Response.json({__type:"BadRequestException",message:"Invalid domain"},{status:400})) as typeof fetch);
  expect(bad).toMatchObject({ok:false,name:"ses_identity_failed",status:400})});
 it("provision surfaces SES error detail, no secrets",async()=>{
  const env={AWS_REGION:"eu-north-1",AWS_SES_AUTOMATION_ENABLED:"1",AWS_SES_SNS_TOPIC_ARN:"arn:aws:sns:eu-north-1:608744603238:replay-ses-events",AWS_SES_AUTOMATION_ACCESS_KEY_ID:"AKIDEXAMPLE",AWS_SES_AUTOMATION_SECRET_ACCESS_KEY:"secret-example"};
  const fetchFn=async()=>Response.json({__type:"AccessDeniedException",message:"not authorized to perform ses:CreateEmailIdentity"},{status:403});
  const r=await provisionSesIdentity("tx.artefector.com",env,fetchFn as typeof fetch);
  expect(r).toMatchObject({ok:false,name:"ses_identity_failed",status:403,errorDetail:{status:403,type:"AccessDeniedException"}});
  if("message" in r)expect(r.message).toContain("403 AccessDeniedException");
  expect(JSON.stringify(r)).not.toContain("secret-example")});
 it("onboarding next step",()=>{const o=onboardingSteps({emailVerified:true,verifiedDomains:1,apiKeys:0,webhooks:0,testSent:false,paidActive:false,forwardingAliases:0});
  expect(o.next?.id).toBe("api-key");expect(o.forwardingEligible).toBe(false)});
 it("forwarding guards",()=>{expect(validateAlias("*","example.com",["example.com"])).toMatchObject({name:"catch_all_blocked"});
  expect(validateAlias("hello","example.com",["example.com"])).toMatchObject({ok:true,address:"hello@example.com"});
  expect(forwardingEligibility({plan:"starter",paidActive:true,verifiedDomain:true,activeAliases:5,destinationVerified:true,destination:"a@gmail.com",aliasAddress:"hello@example.com"})).toMatchObject({name:"quota_reached"})});
 it("checkout manual no silent charge",()=>{expect(canTransition("trial","active")).toBe(true);
  expect(canTransition("requested","active")).toBe(false);
  expect(manualActivationRequest({plan:"starter",verifiedDomains:0,alreadyPaid:false})).toMatchObject({name:"domain_required"})});
 it("webhook log durable row + due",()=>{const row=deliveryRow({eventId:"e",webhookId:"w",userId:"u",type:"email.sent",attempt:2,status:500,outcome:"retry",nextAttemptAt:"2026-01-01T00:00:00Z"});
  expect(row).not.toHaveProperty("body");expect(dueRetries([row],new Date("2026-01-02"))).toHaveLength(1);
  expect(shouldAutoDisable(3)).toBe(true)})});
