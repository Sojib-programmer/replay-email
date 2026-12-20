import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLANS } from "@/lib/site-content";
const read=(p:string)=>readFileSync(new URL(p,import.meta.url),"utf8");
describe("premium motion + pricing trim",()=>{
 it("only $0/$9/$19/$49 plans, no Business/Custom",()=>{
   expect(PLANS.map(p=>p.price)).toEqual(["$0","$9","$19","$49"]);
   expect(JSON.stringify(PLANS)).not.toMatch(/Business|Custom/);
   // $0 is the managed free trial; self-hosting must read roadmap, never ready today.
   expect(PLANS[0].name).toBe("Free trial");
   expect(JSON.stringify(PLANS)).not.toMatch(/Community Self-hosted|\$0 self-hosted/);
   expect(JSON.stringify(PLANS)).toContain("Open source AGPL repo public; Docker self-host pack roadmap");
 });
 it("reveal is reduced-motion safe and SSR-visible",()=>{
   const css=read("../styles.css"); const comp=read("../components/reveal.tsx");
   expect(css).toContain(".premium-reveal-armed");
   expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.premium-reveal-armed/);
   expect(comp).toContain("prefers-reduced-motion: reduce");
   expect(comp).toContain("IntersectionObserver");
 });
 it("motion applied homepage/features/pricing/case-studies",()=>{
   for(const f of ["../routes/index.tsx","../routes/features.tsx","../routes/pricing.tsx","../routes/case-studies.index.tsx"])
     expect(read(f)).toContain("Reveal");
 });
});
