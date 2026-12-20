import test from "node:test";
import assert from "node:assert/strict";
import { serveOpenings } from "../analytics/functions/v1/hk-openings.js";
const page="https://applymentor-web.pages.dev/v1/hk-openings";
const origin="https://fangnster.github.io";
const request = (headers={origin},path="",method="GET",pauses=new Map())=>serveOpenings({
  request:new Request(page+path,{headers,method}),
},pauses);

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
    if(url.includes("/services/rss/"))return new Response("<channel></channel>");
    if(url.includes("pageuppeople.com"))return new Response("Bank of China (Hong Kong) search-keyword");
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
  const rest=Array.from({length:12});
  const early=await Promise.all(rest.map(line));
  assert.deepEqual(early.find(v=>v.source==="ccb").rows,[{id:"CR/ABC0",title:"Credit Analyst"}]);
  unlock();
  assert.deepEqual((await line()).rows,[{id:"/job/Kowloon/Officer_123456",title:"Credit Analyst"}]);
  assert.ok((await reader.read()).done);
  await (await request({"sec-fetch-site":"same-origin"})).text();
  assert.equal(fetch.mock.callCount(),26);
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
  assert.deepEqual(Object.keys(events).sort(),["boc-list","ccb","citi","dbs","hsbc","htisec","htsc","mizuhogroup","moodys","smithweb","spgi","standard","troweprice"]);
  for(const [source,value] of Object.entries(events)){
    assert.equal(value.rows.length,["spgi","citi","dbs"].includes(source)?2:["ccb","hsbc","standard","boc-list"].includes(source)?0:1,source);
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

test("HK bank feeds require a local posting and identify group brands and DBS offices",async t=>{
  const item=(title,url,body="")=>'<item><title><![CDATA['+title+']]></title><description>'+body+'</description><link>'+url+'</link></item>';
  t.mock.method(globalThis,"fetch",async(url,opts)=>{
    if(url.includes("dbs.wd3.")){
      const country=JSON.parse(opts.body).appliedFacets.locationCountry;
      if(country[0]!=="d4afdeb461d446e4babd204bd102dba8")throw Error("wrong market");
      const job=(locationsText,externalPath)=>({title:"Credit Analyst",locationsText,externalPath});
      return Response.json({jobPostings:[job("The Center","/job/The-Center/Credit_WD901"),
        job("One Island East","/job/Mumbai/Credit_WD902"),job("Mumbai","/job/The-Center/Credit_WD903")]});
    }
    if(!url.includes("/services/rss/"))return new Response("",{status:403});
    const root=new URL(url).origin;
    return new Response("<channel>"+item("Credit Analyst (Central, Hong Kong Island, HK)",root+"/job/Central-Analyst/42/?a=1",root.includes("hsbc")?"Join Hang Seng":"About Mox")+
      item("Hong Kong Credit Analyst (London, UK)",root+"/job/London/2/")+
      item("Analyst (Central, HK)","https://bad.invalid/job/External/9/")+
      item("Analyst (Central, HK)",root+"/job/%2fexample/9/")+"</channel>");
  });
  const d=await batches();
  assert.deepEqual(d.dbs.rows.map(j=>j.id),["/job/The-Center/Credit_WD901"]);
  assert.deepEqual(d.hsbc.rows,[{id:"/job/Central-Analyst/42/",title:"Credit Analyst",brand:"hangseng"}]);
  assert.equal(d.standard.rows[0].brand,"mox");
});

test("BOCHK limits unique detail reads and requires duties, same ID and a current Apply button",async t=>{
  const reads=[];
  const title="Credit Risk Manager (Corporate Credit)";
  const path=n=>"/798/cw/en/job/"+n+"/credit";
  const card=(n,label=title)=>'<a class="job-link" href="'+path(n)+'">'+label+'</a>';
  t.mock.method(globalThis,"fetch",async url=>{
    if(!url.startsWith("https://careers.pageuppeople.com/798/cw/en/"))return new Response("",{status:403});
    if(url.includes("filter/"))return new Response("Bank of China (Hong Kong) search-keyword"+
      card(10000,"Credit Analyst (Macau)")+card(10001)+card(10001)+card(10002)+card(10003)+card(10004)+card(10005)+card(10006));
    const n=Number(url.split("/")[7]);reads.push(n);
    return new Response('<h2>'+title+'</h2><span class="job-externalJobNo">'+n+'</span><div id="job-details">'+
      (n===10002?"Process credit applications": "Perform risk assessment on credit proposals and make credit recommendations")+
      (n===10003?" Applications closed":"")+
      '<a class="apply-link button" href="https://'+(n===10004?"bad.invalid":"secure.dc5.pageuppeople.com")+'/apply/798/gateway/default.aspx?c=apply&lJobID='+(n===10005?9:n)+'&ref=a">Apply Now</a>');
  });
  const rows=(await (await request()).text()).trim().split("\n").flatMap(s=>JSON.parse(s).rows);
  assert.deepEqual(reads.sort(),[10001,10002,10003,10004,10005]);
  assert.deepEqual(rows,[{id:path(10001),title,apply:true}]);
});

test("only signal the exact public gateway found on the current BOCHK detail",async t=>{
  const title="Credit Analyst";
  const jobs=[10001,10002,10003,10004];
  t.mock.method(globalThis,"fetch",async url=>{
    if(!url.startsWith("https://careers.pageuppeople.com/798/cw/en/"))return new Response(null,{status:403});
    if(url.includes("filter/"))return new Response("Bank of China (Hong Kong) search-keyword"+
      jobs.map(n=>'<a class="job-link" href="/798/cw/en/job/'+n+'/credit">'+title+'</a>').join(""));
    const n=Number(url.split("/")[7]);
    const query="c=apply&lJobID="+n+"&lJobSourceTypeID="+(n===10002?111:796)+"&sLanguage=en"+(n===10003?"&session=PRIVATE":"");
    return new Response('<h2>'+title+'</h2><span class="job-externalJobNo">'+n+'</span><div id="job-details">'+
      'Risk assessment on credit proposals and make credit recommendations'+
      '<a class="apply-link button" href="https://secure.dc5.pageuppeople.com/apply/798/gateway/default.aspx?'+
      (n===10004?query.replaceAll("&","&amp;"):query)+'">Apply Now</a>');
  });
  const raw=await (await request()).text();
  assert.ok(!/PRIVATE|secure\.dc5/.test(raw));
  const rows=raw.trim().split("\n").flatMap(s=>JSON.parse(s).rows);
  assert.equal(rows.length,4);
  assert.deepEqual(rows.filter(j=>j.gateway).map(j=>j.id.split("/")[5]).sort(),["10001","10004"]);
});

test("one edge instance respects Citi and DBS cooldowns while other live sources remain fresh", async t=>{
  const calls=new Map(), pauses=new Map();
  t.mock.method(globalThis,"fetch",async url=>{
    const host=new URL(url).hostname;
    calls.set(host,(calls.get(host)||0)+1);
    if(/^(citi|dbs)\.wd/.test(host))return new Response(null,{status:429,headers:{"Retry-After":"180"}});
    return new Response(null,{status:403});
  });
  const run=async()=>JSON.parse("["+ (await (await request({origin},"","GET",pauses)).text()).trim().split("\n").join(",")+"]");
  await run();
  const second=await run();
  for(const key of ["citi","dbs"]){
    assert.equal(second.find(e=>e.source===key).status,"limit");
    assert.ok(pauses.get(key)>Date.now()+170000);
  }
  assert.equal(calls.get("dbs.wd3.myworkdayjobs.com"),1);
  assert.equal(calls.get("citi.wd5.myworkdayjobs.com"),1);
  assert.equal(calls.get("jobs.citi.com"),2);
  assert.equal(calls.get("online.asia.ccb.com"),2);
  pauses.set("dbs",0);await run();
  assert.equal(calls.get("dbs.wd3.myworkdayjobs.com"),2);
});
