/** Onboarding automation checklist. Pure. */
export type OnboardingInput={emailVerified:boolean;verifiedDomains:number;apiKeys:number;webhooks:number;testSent:boolean;paidActive:boolean;forwardingAliases:number};
export function onboardingSteps(i:OnboardingInput){
 const steps=[
  {id:"verify-email",done:i.emailVerified,label:"Verify email"},
  {id:"add-domain",done:i.verifiedDomains>0,label:"Verify sending domain (DKIM/SPF/DMARC)"},
  {id:"api-key",done:i.apiKeys>0,label:"Create API key"},
  {id:"test-send",done:i.testSent,label:"Send test email"},
  {id:"webhook",done:i.webhooks>0,label:"Add webhook (delivered/bounced/complained)"},
  {id:"activate",done:i.paidActive,label:"Activate paid plan (coupon/manual/checkout)"}];
 const next=steps.find(s=>!s.done)??null;
 return{steps,next,complete:!next,percent:Math.round(steps.filter(s=>s.done).length/steps.length*100),
  forwardingEligible:i.paidActive&&i.verifiedDomains>0}}
