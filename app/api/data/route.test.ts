import { beforeEach,describe,it,expect,vi } from "vitest";
import { NextRequest } from "next/server";
const mock=vi.hoisted(()=>({user:vi.fn(),single:vi.fn(),from:vi.fn()}));
vi.mock("@supabase/supabase-js",()=>({createClient:()=>({auth:{getUser:mock.user},from:mock.from})}));
vi.mock("@/lib/validation",()=>import("../../../lib/validation"));
vi.mock("@/lib/utils",()=>import("../../../lib/utils"));
import { POST } from "./route";
beforeEach(()=>{
 vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL","https://example.supabase.co");vi.stubEnv("SUPABASE_PUBLISHABLE_KEY","public-key");
 mock.user.mockResolvedValue({data:{user:{id:"account"}},error:null});
 mock.single.mockResolvedValue({data:{id:"mine",name:"Анна",avatar_url:null,created_at:"2026-01-01"}});
 mock.from.mockReturnValue({select:()=>({eq:()=>({single:mock.single})})});
});
const request=(body:object,token?:string)=>new NextRequest("http://localhost/api/data",{method:"POST",headers:{"content-type":"application/json",...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body)});
describe("write authorization",()=>{
 it("rejects anonymous writes",async()=>{expect((await POST(request({action:"read"}))).status).toBe(401);});
 it("rejects invalid sessions",async()=>{mock.user.mockResolvedValueOnce({data:{user:null},error:new Error("invalid")});expect((await POST(request({action:"read"},"invalid"))).status).toBe(401);});
 it("rejects writing on behalf of another member",async()=>{expect((await POST(request({action:"read",memberId:"someone-else"},"valid"))).status).toBe(403);});
});
