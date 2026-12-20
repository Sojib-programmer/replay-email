const box = "rounded-xl border bg-card px-4 py-3 text-center text-sm font-medium shadow-sm";
const arrow = "text-muted-foreground";
export function EcosystemDiagram() {
  const apps = ["Kyify · verification","AffiLayer · SaaS activation","Resale.bd · marketplace","Marketplaces.bd · operators","Cyber.bd · enquiries","Labour.bd · DropShop · Partners.bd"];
  return (<figure aria-label="MarketSync ecosystem diagram" className="rounded-2xl border bg-secondary/40 p-6">
    <figcaption className="mb-4 text-sm font-semibold">One shared email layer, many real products</figcaption>
    <div className="mx-auto max-w-xs"><div className={box}>MarketSync Global ecosystem</div><div className={`${arrow} text-center`}>↓</div>
    <div className={`${box} border-primary/50 text-primary`}>Replay — shared email infrastructure</div></div>
    <div className={`${arrow} text-center`}>↓</div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{apps.map(a=><div key={a} className={box}>{a}</div>)}</div>
    <p className="mt-4 text-center text-xs text-muted-foreground">Shared delivery logs · signed delivery events · API + MCP automation</p></figure>);
}
export function ArchitectureDiagram() {
  const steps = ["Your app / AI agent (MCP)","Replay HTTP API","Email queue","Amazon SES","AWS SNS events","Email activity + signed webhook"];
  return (<figure aria-label="Replay architecture diagram" className="rounded-2xl border bg-secondary/40 p-6">
    <figcaption className="mb-4 text-sm font-semibold">How a message flows</figcaption>
    <div className="flex flex-wrap items-center justify-center gap-2">{steps.map((s,i)=>(<span key={s} className="flex items-center gap-2"><span className={box}>{s}</span>{i<steps.length-1&&<span className={arrow}>→</span>}</span>))}</div>
    <p className="mt-4 text-center text-xs text-muted-foreground">Accepted messages are stored for inspection; one-click replay action is roadmap.</p></figure>);
}
