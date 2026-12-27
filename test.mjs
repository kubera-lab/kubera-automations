import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const raw=readFileSync(new URL('./n8n-property-intake.workflow.json',import.meta.url),'utf8');
const flow=JSON.parse(raw);
let pass=0;
function check(name,fn){fn();pass++;console.log('PASS '+name);}
const map=new Map(flow.nodes.map(n=>[n.name,n]));
const run=(name,json,context={})=>new Function('$input','$',map.get(name).parameters.jsCode)({first:()=>({json})},key=>({first:()=>({json:context[key]})}))[0].json;
const validate=body=>run('Validate postcode',{body});
const codeGeo=(response,input)=>run('Check postcode result',response,{'Validate postcode':input});
const codeFlood=(response,p)=>run('Build evidence response',response,{'Check postcode result':p});
const sample=validate({postcode:'cr4 4nn'});
check('JSON graph, inactive, no credential objects or embedded keys',()=>{
  assert.equal(flow.active,false);
  assert.equal(map.size,9);
  assert.ok(map.has('Respond'));
  for(const [from,edges] of Object.entries(flow.connections)){assert.ok(map.has(from));for(const branch of edges.main)for(const edge of branch)assert.ok(map.has(edge.node));}
  assert.equal(flow.settings.saveDataSuccessExecution,'none');
  assert.equal(flow.settings.saveDataErrorExecution,'none');
  assert.equal(flow.settings.saveManualExecutions,false);
  for(const n of flow.nodes) assert.equal(n.credentials,undefined);
  assert.ok(!/(?:gh[pousr]_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16}|AIza[0-9A-Za-z_-]{30,}|sk-[A-Za-z0-9_-]{25,}|Bearer\s+[A-Za-z0-9._-]{16,})/.test(raw));
});
check('input normalization and strict schema',()=>{
  assert.equal(sample.postcode,'CR44NN');
  assert.equal(sample.postcodeUrl,'https://api.postcodes.io/postcodes/CR44NN');
  for(const bad of [undefined,{},[],{postcode:null},{postcode:'https://evil.example'},{postcode:'CR4 4NN',email:'fake@example.invalid'}])assert.equal(validate(bad).status,400);
});
check('postcode upstream failures, mismatch and scope fail closed',()=>{
  assert.equal(codeGeo({statusCode:404},sample).status,404);
  assert.equal(codeGeo({statusCode:500},sample).status,502);
  assert.equal(codeGeo({},sample).status,502);
  assert.equal(codeGeo({statusCode:200,body:{status:200,result:{country:'England',postcode:'BAD'}}},sample).status,502);
  assert.equal(codeGeo({statusCode:200,body:{status:200,result:{country:'Scotland',postcode:'CR4 4NN'}}},sample).status,422);
  assert.equal(codeGeo({statusCode:200,body:{status:200,result:{country:'England',postcode:'CR4 4NN',longitude:null,latitude:1}}},sample).status,502);
});
const mockGeo=codeGeo({statusCode:200,body:{status:200,result:{postcode:'CR4 4NN',admin_district:'Merton',country:'England',longitude:-0.165912,latitude:51.402959}}},sample);
check('generated CQL2 point uses longitude latitude and fixed official host',()=>{
  const u=new URL(mockGeo.floodUrl);assert.equal(u.hostname,'environment.data.gov.uk');
  assert.equal(u.searchParams.get('filter'),'S_INTERSECTS(shape, POINT(-0.165912 51.402959))');
  assert.equal(u.searchParams.get('filter-lang'),'cql2-text');
});
const fc=features=>({statusCode:200,body:{type:'FeatureCollection',features,numberMatched:features.length,numberReturned:features.length}});
check('flood empty, zone hits and incomplete/errors fail closed',()=>{
  assert.equal(codeFlood(fc([]),mockGeo).body.flood.matches,0);
  const hit=codeFlood(fc([{properties:{flood_zone:'FZ3'}},{properties:{flood_zone:'Flood Zone 2'}}]),mockGeo);
  assert.deepEqual(hit.body.flood.mappedZonesIntersectingCentroid,[2,3]);
  assert.equal(codeFlood(fc([{properties:{flood_zone:'unexpected'}}]),mockGeo).status,502);
  const incomplete=fc([]);incomplete.body.numberMatched=1;
  assert.equal(codeFlood(incomplete,mockGeo).status,502);
  const more=fc([]);more.body.links=[{rel:'next'}];
  assert.equal(codeFlood(more,mockGeo).status,502);
  assert.equal(codeFlood({statusCode:503},mockGeo).status,502);
});
async function get(url,host){
  assert.equal(new URL(url).hostname,host);
  const response=await fetch(url,{headers:{Accept:'application/json, application/geo+json'},signal:AbortSignal.timeout(20000),redirect:'error'});
  return {statusCode:response.status,body:await response.json()};
}
if(process.argv.includes('--live')){
  const post=await get(sample.postcodeUrl,'api.postcodes.io');
  const geo=codeGeo(post,sample);
  check('live Postcodes.io HTTP 200, CR4 4NN district Merton',()=>{assert.equal(post.statusCode,200);assert.equal(geo.ok,true);assert.equal(geo.district,'Merton');});
  const ea=await get(geo.floodUrl,'environment.data.gov.uk');
  const report=codeFlood(ea,geo);
  check('live EA OGC/CQL2 HTTP 200 complete evidence response',()=>{assert.equal(ea.statusCode,200);assert.equal(report.status,200);assert.equal(report.body.verdict,'checked');assert.equal(report.body.sources.length,2);});
  console.log('LIVE '+JSON.stringify(report.body,null,2));
  const control=validate({postcode:'SW1A 0AA'});
  const controlPost=await get(control.postcodeUrl,'api.postcodes.io');
  const controlGeo=codeGeo(controlPost,control);
  check('live control postcode returned valid England centroid',()=>assert.equal(controlGeo.ok,true));
  const controlEa=await get(controlGeo.floodUrl,'environment.data.gov.uk');
  const controlReport=codeFlood(controlEa,controlGeo);
  check('live positive control EA FZ3 response parsed',()=>{assert.equal(controlEa.statusCode,200);assert.equal(controlReport.status,200);assert.equal(controlReport.body.verdict,'checked');assert.ok(controlReport.body.flood.mappedZonesIntersectingCentroid.includes(3));});
  console.log('LIVE CONTROL '+JSON.stringify({postcode:controlReport.body.postcode,flood:controlReport.body.flood}));
}
console.log('RESULT '+pass+'/'+pass+' PASS; n8n engine NOT executed');
