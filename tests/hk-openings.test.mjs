import test from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../analytics/functions/v1/hk-openings.js";
const page="https://applymentor-web.pages.dev/v1/hk-openings";
const origin="https://fangnster.github.io";
const request = (headers={origin},path="",method="GET")=>onRequest({
  request:new Request(page+path,{headers,method}),
});

test("fixed HK lists never accept arbitrary destinations, queries or visitor credentials",async t=>{
  let unlock;
  const gate=new Promise(resolve=>{unlock=resolve;});
  const fetch=t.mock.method(globalThis,"fetch",async(url,opts)=>{
    assert.equal(opts.redirect,"manual");
    assert.equal(opts.cache,"no-store");
    assert.ok(!JSON.stringify(opts).includes("PRIVATE"));
    if(url.startsWith("https://citi.wd5.myworkdayjobs.com/")){
      await gate;
      return Response.json({jobPostings:[
        {locationsText:"Kowloon Hong Kong",externalPath:"/job/Kowloon/Officer_123456",title:"Credit Analyst"},
        {locationsText:"Singapore",externalPath:"/job/Singapore/Officer_2",title:"Credit Analyst"},
        {locationsText:"Hong Kong",externalPath:"https://example.invalid/3",title:"Fake"},
      ]});
    }
    assert.equal(url,"https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/webForm/actShowList.do");
    return new Response(["Hong Kong","Macau"].map((place,i)=>
      '<tr><td><a href="javascript:OpenDetailWindow(\'CR/ABC'+i+'\');">Credit Analyst</a></td><td>DisplayValue("'+place+'")</td></tr>').join(""));
  });
  assert.equal((await request({origin},"?term=private")).status,400);
  assert.equal((await request({origin},"","POST")).status,405);
  assert.equal((await request({origin:"https://example.invalid"})).status,403);
  assert.equal((await request({})).status,403);
  assert.equal(fetch.mock.callCount(),0);
  const r=await request({origin,cookie:"PRIVATE",authorization:"PRIVATE"});
  assert.equal(r.headers.get("cache-control"),"no-store");
  assert.equal(r.headers.get("access-control-allow-origin"),origin);
  const reader=r.body.getReader(),decoder=new TextDecoder();
  const line=async()=>JSON.parse(decoder.decode((await reader.read()).value));
  assert.deepEqual((await line()).rows,[{id:"CR/ABC0",title:"Credit Analyst"}]);
  unlock();
  assert.deepEqual((await line()).rows,[{id:"/job/Kowloon/Officer_123456",title:"Credit Analyst"}]);
  assert.ok((await reader.read()).done);
  await (await request({"sec-fetch-site":"same-origin"})).text();
  assert.equal(fetch.mock.callCount(),4);
});

test("a stale response or redirect supplies no current vacancy",async t=>{
  t.mock.method(globalThis,"fetch",async url=>url.includes("citi.")
    ? Response.json({jobPostings:[{title:"Credit Analyst",locationsText:"Hong Kong",externalPath:"/job/HK/Officer_5"}]},{headers:{age:"12"}})
    : Response.redirect("https://example.invalid/"));
  assert.equal(await (await request()).text(),"");
});
