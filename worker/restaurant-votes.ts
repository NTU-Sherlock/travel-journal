// Each authorized Site visitor has one vote per restaurant. No names or IDs exposed.
const candidates = new Set(['uwosei','ito','nanao','kikusui','yamayoshi','tamagoya','ekisoba','kupu','ishida-hanare']);
const choices = new Set(['yes','maybe','no']);
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const prefix='restaurant-votes/v1/';
const allowed = new Set(['mia@example.invalid']);
async function voter(req:Request) {
  const id=req.headers.get('oai-authenticated-user-id');
  const email=req.headers.get('oai-authenticated-user-email')?.toLowerCase();
  if(!id||!email||!allowed.has(email))return null;
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function restaurantVotes(req:Request,env:Cloudflare.Env){
  const user=await voter(req);
  if(!user)return json({error:'請使用受邀的 ChatGPT 帳號登入旅站'},401);
  if(!env.BUCKET)return json({error:'投票儲存暫時不可用'},503);
  try{
    if(req.method==='POST'){
      if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'來源不符'},403);
      if(!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'格式錯誤'},415);
      const raw=await req.text();if(raw.length>1000)return json({error:'內容太長'},413);
      let a:any;try{a=JSON.parse(raw)}catch{return json({error:'格式錯誤'},400)}
      if(!candidates.has(a.id)||!choices.has(a.choice))return json({error:'投票選項不正確'},400);
      await env.BUCKET.put(prefix+a.id+'/'+user,JSON.stringify({choice:a.choice}));
    }else if(req.method!=='GET')return json({error:'不支援操作'},405);
    const totals:Record<string,{yes:number,maybe:number,no:number,mine:string|null}>={};
    for(const id of candidates)totals[id]={yes:0,maybe:0,no:0,mine:null};
    const listing=await env.BUCKET.list({prefix,limit:100});
    await Promise.all(listing.objects.map(async o=>{
      const [id,key]=o.key.slice(prefix.length).split('/');
      if(!candidates.has(id)||!key||!/^[a-f0-9]{64}$/.test(key))return;
      const obj=await env.BUCKET!.get(o.key);if(!obj)return;
      const value=await obj.json<{choice:'yes'|'maybe'|'no'}>();if(!choices.has(value.choice))return;
      totals[id][value.choice]++;if(key===user)totals[id].mine=value.choice;
    }));
    return json({totals});
  }catch{return json({error:'暫時無法儲存或讀取，請重試'},503)}
}
