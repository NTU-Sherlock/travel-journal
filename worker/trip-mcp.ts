import { journalTool, journalTools } from "./trip-journal";
// Sites authenticates MCP traffic. Only the verified Site owner can invoke
// these write tools. Public itinerary and browser APIs remain unchanged.
const OWNER = 'mia@example.invalid';
const PEOPLE = ['Mia','Kai','Emma','Noah'];
const noStore = {'Cache-Control':'private, no-store'};
const daySchema = {type:'integer',minimum:1,maximum:9};
const toolDefs = [...journalTools,
 {name:'list_trip_expenses',description:'Read the four-person travel ledger.',inputSchema:{type:'object',properties:{},additionalProperties:false}},
 {name:'add_trip_expense',description:'Record a confirmed expense once. Defaults to four equal shares; optional explicit shares allow a two-person or unequal split. Repeated identical source ID is idempotent.',inputSchema:{type:'object',properties:{source_id:{type:'string',maxLength:160},date:{type:'string',format:'date'},title:{type:'string',maxLength:80},currency:{type:'string',enum:['JPY','TWD']},amount:{type:'number',minimum:0.01},payer:{type:'string',enum:PEOPLE},shares:{type:'array',description:'Explicit amounts in Mia, Kai, Emma, Noah order; sum must equal amount. Omit for equal split.',items:{type:'number',minimum:0},minItems:4,maxItems:4},note:{type:'string',maxLength:240}},required:['source_id','date','title','currency','amount','payer'],additionalProperties:false}},
 {name:'append_trip_day_entry',description:'Save one chronological actual event, plan, shopping wish, or discussion outcome to a day. Repeated source ID is idempotent.',inputSchema:{type:'object',properties:{source_id:{type:'string',maxLength:160},day:daySchema,kind:{type:'string',enum:['actual','planned','shopping','discussion']},title:{type:'string',maxLength:100},detail:{type:'string',maxLength:1000}},required:['source_id','day','kind','title','detail'],additionalProperties:false}},
 {name:'add_trip_photo',description:'Add a JPG, PNG or WebP image to the authenticated day album. Base64 image bytes, maximum 1 MB; same source ID is idempotent.',inputSchema:{type:'object',properties:{source_id:{type:'string',maxLength:160},day:daySchema,base64:{type:'string',maxLength:1400000}},required:['source_id','day','base64'],additionalProperties:false}},
 {name:'list_trip_day_entries',description:'Read actual trip-day entries and plans.',inputSchema:{type:'object',properties:{day:daySchema},required:['day'],additionalProperties:false}},
];
function ok(content:unknown){return {content:[{type:'text',text:JSON.stringify(content)}]};}
function fail(message:string){return {isError:true,content:[{type:'text',text:message}]};}
function validId(v:unknown):v is string{return typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,160}$/.test(v);}
function validDay(v:unknown):v is number{return typeof v==='number'&&Number.isInteger(v)&&v>=1&&v<=9;}
function str(v:unknown,max:number):v is string{return typeof v==='string'&&v.trim().length>0&&v.length<=max;}
async function stableUuid(value:string){const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));const h=Array.from(bytes.slice(0,16),b=>b.toString(16).padStart(2,'0')).join('');return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;}
async function entries(env:Cloudflare.Env,day:number|"all"){if(!env.BUCKET)throw new Error('Trip storage unavailable');const list=await env.BUCKET.list({prefix:day==="all"?"trip-updates/":`trip-updates/${day}/`,limit:1000});const all=await Promise.all(list.objects.map(async o=>{const item=await env.BUCKET!.get(o.key);return item?await item.json():null}));return all.filter(Boolean).sort((a:any,b:any)=>String(a.createdAt).localeCompare(String(b.createdAt)));}
export async function tripUpdates(request:Request,env:Cloudflare.Env){
 const email=request.headers.get('oai-authenticated-user-email')?.toLowerCase();
 const allowed=['mia@example.invalid'];
 if(!request.headers.get('oai-authenticated-user-id')||!email||!allowed.includes(email))return Response.json({error:'請先登入旅伴帳號'},{status:401,headers:noStore});
 const rawDay=new URL(request.url).searchParams.get('day');const day=rawDay==='all'?'all':Number(rawDay);if(day!=='all'&&!validDay(day))return Response.json({error:'日期不正確'},{status:400,headers:noStore});
 try{return Response.json({entries:await entries(env,day)},{headers:noStore});}catch{return Response.json({error:'暫時無法讀取'},{status:503,headers:noStore});}
}
export async function tripMcp(request:Request,env:Cloudflare.Env){
 if(request.method!=='POST')return new Response(null,{status:405,headers:noStore});
 let rpc:any;try{const body=await request.text();if(body.length>1500000)return new Response(null,{status:413});rpc=JSON.parse(body);}catch{return Response.json({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Invalid JSON'}});}
 const respond=(result:unknown)=>Response.json({jsonrpc:'2.0',id:rpc?.id??null,result},{headers:noStore});
 if(rpc?.method==='server/discover')return respond({supportedVersions:['2026-07-28'],capabilities:{tools:{}}});
 if(rpc?.method==='initialize')return respond({protocolVersion:'2026-07-28',capabilities:{tools:{}},serverInfo:{name:'Kansai trip',version:'1.0.0'}});
 if(rpc?.method==='notifications/initialized')return new Response(null,{status:202});
 if(rpc?.method==='tools/list')return respond({tools:toolDefs});
 if(rpc?.method!=='tools/call')return Response.json({jsonrpc:'2.0',id:rpc?.id??null,error:{code:-32601,message:'Unknown method'}},{headers:noStore});
 const userId=request.headers.get('oai-authenticated-user-id');
 if(!userId||request.headers.get('oai-authenticated-user-email')?.toLowerCase()!==OWNER)return respond(fail('Only the authenticated Site owner may use these tools.'));
 const a=rpc.params?.arguments??{};
 try{
 if(journalTools.some(t=>t.name===rpc.params?.name))return respond(await journalTool(rpc.params.name,a,env));
 switch(rpc.params?.name){
 case 'list_trip_expenses':{
  if(!env.DB)return respond(fail('Ledger unavailable'));
  const result=await env.DB.prepare('SELECT id,expense_date,title,currency,amount,payer,shares,note FROM expenses WHERE deleted_at IS NULL ORDER BY expense_date,created_at').all();return respond(ok(result.results));}
 case 'add_trip_expense':{
  if(!env.DB)return respond(fail('Ledger unavailable'));
  if(!validId(a.source_id)||!/^2037-(11-(28|29|30)|12-0[1-6])$/.test(a.date)||!str(a.title,80)||!['JPY','TWD'].includes(a.currency)||!PEOPLE.includes(a.payer)||typeof a.amount!=='number'||!Number.isFinite(a.amount)||a.amount<=0||a.amount>100000000||Math.abs(a.amount*100-Math.round(a.amount*100))>1e-5||(a.note!==undefined&&(typeof a.note!=='string'||a.note.length>240)))return respond(fail('Invalid trip expense'));
  const cents=Math.round(a.amount*100);
  if(a.shares!==undefined&&(!Array.isArray(a.shares)||a.shares.length!==4||a.shares.some((v:unknown)=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>a.amount||Math.abs(v*100-Math.round(v*100))>1e-5)||a.shares.reduce((sum:number,v:number)=>sum+Math.round(v*100),0)!==cents))return respond(fail('Invalid explicit shares: four nonnegative amounts must equal the total.'));
  const id=await stableUuid('expense:'+a.source_id), shares=a.shares??PEOPLE.map((_,i)=>(Math.floor(cents/4)+(i<cents%4?1:0))/100);
  const existing=await env.DB.prepare('SELECT id,expense_date,title,currency,amount,payer,shares,note,deleted_at FROM expenses WHERE id=? OR (expense_date=? AND title=? AND currency=? AND amount=? AND payer=? AND deleted_at IS NULL) LIMIT 1').bind(id,a.date,a.title.trim(),a.currency,a.amount,a.payer).first();if(existing){if(existing.deleted_at)return respond(fail('A matching expense was deleted; do not recreate automatically.'));return respond(ok({status:'already_exists',expense:existing}));}
  const now=new Date().toISOString();await env.DB.prepare('INSERT OR IGNORE INTO expenses (id,expense_date,title,currency,amount,payer,shares,note,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(id,a.date,a.title.trim(),a.currency,a.amount,a.payer,JSON.stringify(shares),a.note??'',userId,now,now).run();
  const saved=await env.DB.prepare('SELECT id,expense_date,title,currency,amount,payer,shares,note FROM expenses WHERE id=?').bind(id).first();return respond(ok({status:'saved',expense:saved}));}
 case 'add_trip_photo':{
  if(!env.BUCKET)return respond(fail('Photo storage unavailable'));
  if(!validId(a.source_id)||!validDay(a.day)||typeof a.base64!=='string'||a.base64.length>1400000||!a.base64.match(/^[A-Za-z0-9+/]+={0,2}$/))return respond(fail('Invalid photo'));
  const bytes=Uint8Array.from(atob(a.base64),c=>c.charCodeAt(0));if(!bytes.length||bytes.length>1048576)return respond(fail('Photo too large'));
  const ext=bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpg':bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71?'png':bytes[0]===82&&bytes[1]===73&&bytes[2]===70&&bytes[3]===70&&bytes[8]===87&&bytes[9]===69&&bytes[10]===66&&bytes[11]===80?'webp':null;if(!ext)return respond(fail('Unsupported image type'));
  const key=`photos/${a.day}/0/${await stableUuid('photo:'+a.source_id)}.${ext}`;if(await env.BUCKET.head(key))return respond(ok({status:'already_exists',id:key}));
  await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:ext==='jpg'?'image/jpeg':`image/${ext}`},customMetadata:{uploadedAt:new Date().toISOString(),uploadedBy:userId}});return respond(ok({status:'saved',id:key}));}
 case 'list_trip_day_entries':if(!validDay(a.day))return respond(fail('Invalid day'));return respond(ok(await entries(env,a.day)));
 case 'append_trip_day_entry':{
  if(!env.BUCKET)return respond(fail('Trip storage unavailable'));
  if(!validId(a.source_id)||!validDay(a.day)||!['actual','planned','shopping','discussion'].includes(a.kind)||!str(a.title,100)||!str(a.detail,1000))return respond(fail('Invalid day entry'));
  const key=`trip-updates/${a.day}/${await stableUuid('day:'+a.source_id)}.json`;const old=await env.BUCKET.get(key);if(old)return respond(ok({status:'already_exists',entry:await old.json()}));
  const entry={day:a.day,kind:a.kind,title:a.title.trim(),detail:a.detail.trim(),createdAt:new Date().toISOString()};await env.BUCKET.put(key,JSON.stringify(entry),{httpMetadata:{contentType:'application/json'}});return respond(ok({status:'saved',entry}));}
 default:return respond(fail('Unknown tool'));
 }
 }catch{return respond(fail('Unable to complete request; retry after checking current records.'));}
}
