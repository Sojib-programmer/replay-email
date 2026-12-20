import { describe, expect, it } from "vitest";
import { groupThreads, inboundFolder, isValidInboundSecret, matchesSearch, replySubject, threadKeyFor, type MailboxMessage } from "@/lib/mailbox";
const m=(p:Partial<MailboxMessage>):MailboxMessage=>({id:"1",folder:"inbox",thread_key:"subj:hi",message_id:null,from_address:"a@b.co",to_addresses:["hello@x.co"],subject:"Hi",body_text:"hello world",snippet:"hello",is_read:false,is_starred:false,created_at:"2026-12-21T00:00:00Z",...p});
describe("mailbox",()=>{
 it("secret check",()=>{expect(isValidInboundSecret("abc","abc")).toBe(true);expect(isValidInboundSecret("abd","abc")).toBe(false);expect(isValidInboundSecret(null,"abc")).toBe(false);expect(isValidInboundSecret("abc",undefined)).toBe(false)});
 it("thread key reply chain + subject normalize",()=>{expect(threadKeyFor("Re: Hi","<m1@x>")).toBe("ref:m1@x");expect(threadKeyFor("Re: Fwd: Hi")).toBe("subj:hi")});
 it("spam/virus verdict folder",()=>{expect(inboundFolder({spamVerdict:"FAIL"})).toBe("spam");expect(inboundFolder({virusVerdict:"FAIL"})).toBe("spam");expect(inboundFolder({spamVerdict:"PASS"})).toBe("inbox")});
 it("group threads + search + reply subject",()=>{const g=groupThreads([m({}),m({id:"2",created_at:"2026-12-21T01:00:00Z",is_read:true})]);expect(g).toHaveLength(1);expect(g[0]!.messages).toHaveLength(2);expect(g[0]!.unread).toBe(1);expect(matchesSearch(m({}),"world")).toBe(true);expect(matchesSearch(m({}),"nope")).toBe(false);expect(replySubject("Hi")).toBe("Re: Hi");expect(replySubject("Re: Hi")).toBe("Re: Hi")});
});
