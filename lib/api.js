import {shops,initialConfig,today,weekday,addDays,service,slots,canReview} from "./model.js";
const id=()=>crypto.randomUUID();
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,"0")).join("");
async function hash(password,salt){
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
 return hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode(salt),iterations:100000,hash:"SHA-256"},key,256));
}
function insist(ok,message,status=400){if(!ok)throw Object.assign(new Error(message),{status});}
const columns="id,shop,user,client,date,start,duration,price,cut,beard,brow,description,photo,status";
async function seed(db){
 if(await db.prepare("SELECT id FROM shops LIMIT 1").first())return;
 const sql=(q,...v)=>db.prepare(q).bind(...v);
 const batch=[];
 const salt=id(),demoHash=await hash("Navalha123",salt);
 const names=["Rafael Costa","Bruno Lima","Caio Martins","Pedro Alves"];
 for(const [i,name] of names.entries())batch.push(sql("INSERT OR IGNORE INTO users VALUES(?,?,?,?,?,NULL)","demo"+i,name,i===0?"cliente@navalha.demo":"cliente"+i+"@navalha.demo",demoHash,salt));
 for(const shop of shops){
  const cfg=initialConfig(shop.id);
  batch.push(sql("INSERT OR IGNORE INTO shops VALUES(?,?,1)",shop.id,JSON.stringify(cfg)),sql("INSERT OR IGNORE INTO users VALUES(?,?,?,?,?,?)","admin"+shop.id,"Gestão · "+shop.name,shop.id+"@navalha.demo",demoHash,salt,shop.id));
  let future=0;
  for(let delta=-10;delta<8;delta++){
   const date=addDays(today(),delta),hours=cfg.hours[weekday(date)]; if(!hours)continue;
   if(delta>0)future++;
   const full=future===2&&delta>0;
   for(let t=hours[0],i=0;t<hours[1];i++){
    let c=cfg.cuts[full?0:i%cfg.cuts.length];
    let duration=full?30:c.duration;
    if(t+duration>hours[1])break;
    const person=(i+Math.abs(delta))%names.length;
    batch.push(sql("INSERT OR IGNORE INTO bookings("+columns+") VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)",shop.id+date+"-"+i,shop.id,"demo"+person,names[person],date,t,duration,c.price,c.name,0,0,"",null,delta<0?"Concluído":"Confirmado"));
    t+=full?duration:(delta<=0?135:225);
   }
  }
 }await db.batch(batch);
}
function sanitizeConfig(cfg){
 const validNum=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
 const checkItem=(x,extra=false)=>x&&validNum(x.price,10000000)&&validNum(x.duration,1440)&&(extra||x.duration>0);
 insist(cfg&&Array.isArray(cfg.hours)&&cfg.hours.length===7&&cfg.hours.every(h=>h===null||(Array.isArray(h)&&h.length===2&&validNum(h[0],1439)&&validNum(h[1],1439)&&h[1]>h[0])),"Confira os horários de atendimento.");
 insist(Array.isArray(cfg.cuts)&&cfg.cuts.length<=100&&cfg.cuts.every(c=>typeof c.name==="string"&&c.name.trim()&&c.name.length<=100&&typeof c.id==="string"&&c.id!=="other"&&checkItem(c))&&new Set(cfg.cuts.map(c=>c.id)).size===cfg.cuts.length,"Confira o catálogo.");
 insist(checkItem(cfg.other)&&cfg.other.name==="Outro"&&checkItem(cfg.beard,true)&&checkItem(cfg.brow,true),"Confira os preços e as durações.");
 return cfg;
}
function decodeImage(value) {
 insist(typeof value==="string" && value.length<=2800000,"A foto deve ter até 2 MB.");
 const match=/^data:image\/(jpeg|webp|png);base64,([A-Za-z0-9+/=]+)$/.exec(value);
 insist(match,"Use uma imagem JPG, PNG ou WebP.");
 let bytes;
 try { bytes=Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0)); }
 catch { insist(false,"Arquivo de imagem inválido."); }
 const signature=Array.from(bytes.slice(0,8)).join(",");
 const valid=match[1]==="jpeg" ? bytes[0]===255&&bytes[1]===216 :
   match[1]==="png" ? signature==="137,80,78,71,13,10,26,10" :
   String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
 insist(valid&&bytes.length<=2097152,"Arquivo de imagem inválido.");
 return {bytes,httpMetadata:{contentType:"image/"+match[1]}};
}
export async function api(req,env){
 const url=new URL(req.url),op=url.pathname.split("/").pop(),db=env.DB;
 const send=(data,headers={},status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store",...headers}});
 try{
  await seed(db);
  const query=(q,...v)=>db.prepare(q).bind(...v);
  const cookie=req.headers.get("cookie")?.match(/(?:^|;\s*)navalha=([\w-]+)/)?.[1]||"";
  const user=cookie?await query("SELECT u.id,u.name,u.email,u.shop FROM users u JOIN sessions s ON s.user=u.id WHERE s.token=? AND s.expires>?",cookie,Date.now()).first():null;
  const post=req.method==="POST";
  if(post&&req.headers.get("origin"))insist(req.headers.get("origin")===url.origin,"Origem inválida.",403);
  const b=post?await req.json():{};
  const shop=String(b.shop||url.searchParams.get("shop")||"");
  const admin=()=>insist(user&&shop===user.shop,"Acesso exclusivo da administração desta barbearia.",403);
  const signed=()=>insist(user,"Entre para continuar.",401);
  const getShop=async()=>{const s=await query("SELECT * FROM shops WHERE id=?",shop).first();insist(s,"Barbearia não encontrada.",404);return {...s,config:JSON.parse(s.config)}};
  const sessionCookie=(token,age)=>"navalha="+token+"; Path=/; HttpOnly; SameSite=Lax; Max-Age="+age+(url.protocol==="https:"?"; Secure":"");
  if(op==="session"&&!post)return send({user});
  if((op==="login"||op==="register")&&post){
   const email=String(b.email||"").trim().toLowerCase(),password=String(b.password||"");
   insist(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&email.length<255&&password.length<=256,"Informe um e-mail e senha válidos.");
   let u;
   if(op==="register"){
    const name=String(b.name||"").trim();insist(name&&name.length<=100&&password.length>=8,"Informe seu nome e uma senha de pelo menos 8 caracteres.");
    const salt=id(),uid=id();
    const saved=await query("INSERT OR IGNORE INTO users VALUES(?,?,?,?,?,NULL)",uid,name,email,await hash(password,salt),salt).run();
    insist(saved.meta.changes,"Este e-mail já está cadastrado.",409);
   }
   u=await query("SELECT * FROM users WHERE email=?",email).first();
   insist(u&&await hash(password,u.salt)===u.hash,"E-mail ou senha incorretos.",401);
   if(b.admin)insist(u.shop===shop,"Esta conta não administra a barbearia selecionada.",403);
   const token=id()+id();await query("INSERT INTO sessions VALUES(?,?,?)",token,u.id,Date.now()+604800000).run();
   return send({user:{id:u.id,name:u.name,email:u.email,shop:u.shop}},{"Set-Cookie":sessionCookie(token,604800)});
  }
  if(op==="logout"&&post){await query("DELETE FROM sessions WHERE token=?",cookie).run();return send({ok:true},{"Set-Cookie":sessionCookie("",0)});}
  if(op==="shop"&&!post){const s=await getShop();const busy=(await query("SELECT date,start,duration FROM bookings WHERE shop=? AND date>=? AND status IN ('Confirmado','Concluído')",shop,today()).all()).results;return send({config:s.config,version:s.version,busy});}
  if(op==="directory"&&!post){
   const date=url.searchParams.get("date");
   insist(!date||(/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&date>=today()),"Escolha uma data válida a partir de hoje.");
   const ratings=(await query("SELECT shop,COUNT(rating) AS count,AVG(rating) AS average FROM bookings WHERE rating IS NOT NULL GROUP BY shop").all()).results;
   const result={};
   for(const item of shops){
    const stats=ratings.find(r=>r.shop===item.id);
    result[item.id]={count:stats?.count||0,average:stats?.average||null};
   }
   if(date){
    const configs=(await query("SELECT id,config FROM shops").all()).results;
    const busy=(await query("SELECT shop,date,start,duration FROM bookings WHERE date=? AND status IN ('Concluído','Confirmado')",date).all()).results;
    for(const item of configs){
     const cfg=JSON.parse(item.config);
     const minutes=Math.min(cfg.other.duration,...cfg.cuts.map(c=>c.duration));
     result[item.id].times=slots(cfg,date,busy.filter(b=>b.shop===item.id),minutes).filter(s=>s.available).map(s=>s.t);
    }
   }
   return send(result);
  }
  if(op==="review"&&post){
   signed();
   insist(Number.isInteger(b.rating)&&b.rating>=1&&b.rating<=5,"Selecione de 1 a 5 estrelas.");
   const booking=await query("SELECT date,start,status,rating FROM bookings WHERE id=? AND user=?",b.id,user.id).first();
   insist(booking,"Agendamento não encontrado.",404);
   insist(canReview(booking),"Avalie uma única vez, após o horário e a conclusão do corte.",409);
   const updated=await query("UPDATE bookings SET rating=? WHERE id=? AND user=? AND status='Concluído' AND rating IS NULL",b.rating,b.id,user.id).run();
   insist(updated.meta.changes,"Este atendimento já foi avaliado.",409);
   return send({rating:b.rating});
  }
  if(op==="mine"&&!post){signed();return send((await query("SELECT * FROM bookings WHERE user=? ORDER BY date DESC,start DESC",user.id).all()).results);}
  if(op==="admin"&&!post){admin();const s=await getShop();return send({config:s.config,version:s.version,rows:(await query("SELECT * FROM bookings WHERE shop=? ORDER BY date,start",shop).all()).results});}
  if(op==="config"&&post){
   admin();
   const cfg=sanitizeConfig(b.config),previous=await getShop(),photos=b.photos||{};
   insist(previous.version===b.version,"A configuração mudou. Reabra a seção para revisar.",409);
   for(const cut of cfg.cuts){
    const old=previous.config.cuts.find(c=>c.id===cut.id);
    insist(!cut.photoKey||cut.photoKey===old?.photoKey,"Referência de catálogo inválida.");
   }
   const added=[];
   try {
    for(const [cutId,value] of Object.entries(photos)){
     const cut=cfg.cuts.find(c=>c.id===cutId);
     insist(cut,"Corte não encontrado.");
     const image=decodeImage(value),key=id();
     await env.BUCKET.put("catalog/"+shop+"/"+key,image.bytes,{httpMetadata:image.httpMetadata});
     added.push(key);
     cut.photoKey=key;
    }
    const saved=await query("UPDATE shops SET config=?,version=version+1 WHERE id=? AND version=?",JSON.stringify(cfg),shop,b.version).run();
    insist(saved.meta.changes,"A configuração mudou. Reabra a seção para revisar.",409);
   } catch(e) {
    await Promise.all(added.map(key=>env.BUCKET.delete("catalog/"+shop+"/"+key)));
    throw e;
   }
   const removed=previous.config.cuts.filter(c=>c.photoKey&&!cfg.cuts.some(n=>n.photoKey===c.photoKey));
   await Promise.allSettled(removed.map(c=>env.BUCKET.delete("catalog/"+shop+"/"+c.photoKey)));
   return send({config:cfg,version:b.version+1});
  }
  if(op==="catalog-photo"&&!post){
   const key=url.searchParams.get("id");
   const s=await getShop();
   insist(key&&s.config.cuts.some(c=>c.photoKey===key),"Foto não encontrada.",404);
   const obj=await env.BUCKET.get("catalog/"+shop+"/"+key);
   insist(obj,"Foto não encontrada.",404);
   return new Response(obj.body,{headers:{"Content-Type":obj.httpMetadata.contentType,"X-Content-Type-Options":"nosniff","Cache-Control":"private, max-age=3600"}});
  }
  if(op==="status"&&post){admin();insist(["Cancelado","Concluído","Não compareceu"].includes(b.status),"Status inválido.");const r=await query("UPDATE bookings SET status=? WHERE id=? AND shop=? AND status='Confirmado'",b.status,b.id,shop).run();insist(r.meta.changes,"Esta reserva já foi atualizada.",409);return send({ok:true});}
  if(op==="photo"&&!post){signed();const row=await query("SELECT photo FROM bookings WHERE id=? AND (user=? OR shop=?)",url.searchParams.get("id"),user.id,user.shop).first();insist(row?.photo,"Foto não encontrada.",404);const o=await env.BUCKET.get(row.photo);insist(o,"Foto não encontrada.",404);return new Response(o.body,{headers:{"content-type":o.httpMetadata.contentType,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});}
  if(op==="book"&&post){
   signed();const s=await getShop(),cfg=s.config;
   const sv=service(cfg,b.cut,b.beard===true,b.brow===true);
   insist(sv&&Number.isInteger(b.start)&&/^\d{4}-\d{2}-\d{2}$/.test(b.date),"Escolha data, horário e corte.");
   insist(b.version===s.version,"O catálogo mudou. Confira os valores e confirme novamente.",409);
   insist(slots(cfg,b.date,[],sv.duration).some(x=>x.t===b.start&&x.available),"O atendimento não cabe neste horário. Escolha outro.",409);
   const description=b.cut==="other"?String(b.description||"").trim():"";insist(description.length<=1000,"Use até 1.000 caracteres na descrição.");
   let photo=null;const bid=id();
   if(b.cut==="other"&&b.photo){
    const image=decodeImage(b.photo);
    photo="refs/"+bid;await env.BUCKET.put(photo,image.bytes,{httpMetadata:image.httpMetadata});
   }
   insist(b.cut!=="other"||description||photo,"Descreva o corte ou envie uma foto de referência.");
   try{
    const r=await query("INSERT INTO bookings("+columns+") SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM shops WHERE id=? AND version=?) AND NOT EXISTS(SELECT 1 FROM bookings WHERE shop=? AND date=? AND status IN ('Confirmado','Concluído') AND start<? AND start+duration>?)",bid,shop,user.id,user.name,b.date,b.start,sv.duration,sv.price,sv.name,+!!b.beard,+!!b.brow,description,photo,"Confirmado",shop,s.version,shop,b.date,b.start+sv.duration,b.start).run();
    insist(r.meta.changes,"O horário ou a agenda mudou. Escolha um horário disponível.",409);
   }catch(e){if(photo)await env.BUCKET.delete(photo);throw e;}
   return send({id:bid});
  }
  return send({error:"Recurso não encontrado."},{},404);
 }catch(e){return send({error:e.status?e.message:"Não foi possível acessar a agenda. Tente novamente."},{},e.status||500);}
}

