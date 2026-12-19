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
    if(url.includes("myworkdayjobs.com"))return Response.json({jobPostings:[]});
    if(url.includes("careers.moodys.com"))return new Response("");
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
  const rest=Array.from({length:7});
  const early=await Promise.all(rest.map(line));
  assert.deepEqual(early.find(v=>v.source==="ccb").rows,[{id:"CR/ABC0",title:"Credit Analyst"}]);
  unlock();
  assert.deepEqual((await line()).rows,[{id:"/job/Kowloon/Officer_123456",title:"Credit Analyst"}]);
  assert.ok((await reader.read()).done);
  await (await request({"sec-fetch-site":"same-origin"})).text();
  assert.equal(fetch.mock.callCount(),16);
});

test("a stale response or redirect supplies no current vacancy",async t=>{
  t.mock.method(globalThis,"fetch",async url=>url.includes("citi.")
    ? Response.json({jobPostings:[{title:"Credit Analyst",locationsText:"Hong Kong",externalPath:"/job/HK/Officer_5"}]},{headers:{age:"12"}})
    : Response.redirect("https://example.invalid/"));
  const events=await batches();
  assert.equal(events.citi.status,"stale");
  assert.ok(Object.values(events).every(b=>!b.rows.length));
});

async function batches(){
  return Object.fromEntries((await (await request()).text()).trim().split("\n")
    .map(v=>JSON.parse(v)).map(v=>[v.source,v]));
}

test("fixed employer routes require a Hong Kong office, not a keyword or overseas path",async t=>{
  t.mock.method(globalThis,"fetch",async(url,opts)=>{
    if(url.includes("careers.moodys.com"))return new Response(["Hong Kong","London"].map((city,i)=>
      '<li class="search-results-list__item"><a class="search-results-list__job-link" href="/en/job/hong-kong-sar/credit/49841/'+i+'" data-job-id="'+i+'">Credit Analyst</a><li class="job-location">'+city+'</li></li>').join(""));
    if(!url.includes('myworkdayjobs.com'))return new Response("");
    const job=(locationsText,externalPath)=>({locationsText,externalPath,title:"Hong Kong Credit Analyst"});
    return Response.json({jobPostings:[
      job("Mumbai","/job/Mumbai/Analyst_123"),job("Hong Kong","/job/India/Analyst_1"),
      job("Hong Kong","/job/Hong-Kong/Analyst_123-1"),job("Hong Kong","/job/Hong-Kong/Analyst_2?x"),
      job("2 Locations","/job/Central-HK/Analyst_23"),
      job("Singapore","/job/Hong-Kong/Analyst_123"),
    ]});
  });
  const events=await batches();
  assert.deepEqual(Object.keys(events).sort(),["ccb","citi","htsc","mizuhogroup","moodys","smithweb","spgi","troweprice"]);
  for(const [source,value] of Object.entries(events)){
    assert.equal(value.rows.length,["spgi","citi"].includes(source)?2:source==="ccb"?0:1,source);
  }
});

test("Citi retries only transient failures, never a throttle, access denial or Retry-After",async t=>{
  let calls,code;
  t.mock.method(globalThis,"fetch",async url=>{
    if(!url.includes("citi.wd5."))return new Response(null,{status:403});
    if(++calls===1)return new Response(null,{status:code,headers:code===503?{"retry-after":"300"}:{}});
    return Response.json({jobPostings:[]});
  });
  for (const [http,status,n] of [[429,"limit",1],[403,"unavailable",1],[503,"unavailable",1],[502,"empty",2]]) {
    calls=0; code=http;
    assert.equal((await batches()).citi.status,status);
    assert.equal(calls,n);
  }
});

test("Citi Careers independently checks Hong Kong cards if Workday is unavailable",async t=>{
  t.mock.method(globalThis,"fetch",async url=>{
    if(!url.startsWith("https://jobs.citi.com/search-jobs/results?"))return new Response(null,{status:429});
    return Response.json({results:["Hong Kong SAR","Singapore"].map((city,i)=>
      '<a class="sr-job-item__link" href="/job/kowloon/credit-analyst/287/'+i+'" data-job-id="'+i+'"> Officer, Credit Analyst </a><span class="sr-job-location">'+city+'</span>').join("")});
  });
  const events=await batches();
  assert.equal(events.citi.status,"limit");
  assert.deepEqual(events.citijobs.rows,[{id:"/job/kowloon/credit-analyst/287/0",title:"Officer, Credit Analyst"}]);
});
