import assert from "node:assert/strict";
import fs from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {api} from "../lib/api.js";
import {today,addDays,slots} from "../lib/model.js";
import {metrics} from "../lib/metrics.js";

// Exercise the real API and SQL with an isolated database and object store.
const sqlite=new DatabaseSync(":memory:");
for(const file of fs.readdirSync(new URL("../drizzle/",import.meta.url)).filter(f=>f.endsWith(".sql")).sort())sqlite.exec(fs.readFileSync(new URL("../drizzle/"+file,import.meta.url),"utf8"));
class Statement{
 constructor(sql,values=[]){this.sql=sql;this.values=values;}
 bind(...values){return new Statement(this.sql,values);}
 first(){return sqlite.prepare(this.sql).get(...this.values)||null;}
 all(){return {results:sqlite.prepare(this.sql).all(...this.values)};}
 run(){const r=sqlite.prepare(this.sql).run(...this.values);return {meta:{changes:Number(r.changes)}};}
}
const objects=new Map();
const env={DB:{prepare:sql=>new Statement(sql),batch:async statements=>{sqlite.exec("BEGIN");try{const rows=statements.map(s=>s.run());sqlite.exec("COMMIT");return rows;}catch(e){sqlite.exec("ROLLBACK");throw e;}}},BUCKET:{put:async(key,bytes,metadata)=>objects.set(key,{body:bytes,...metadata}),get:async key=>objects.get(key),delete:async key=>objects.delete(key)}};
async function call(op,body,cookie){
 const response=await api(new Request("http://localhost/api/"+op,{method:body?"POST":"GET",headers:{"Content-Type":"application/json",...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})}),env);
 const type=response.headers.get("content-type");
 return {status:response.status,data:type?.includes("json")?await response.json():new Uint8Array(await response.arrayBuffer()),cookie:response.headers.get("set-cookie")?.split(";")[0]};
}
const ok=(r)=>{assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
const shop="oficina",photo="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZQAAAABJRU5ErkJggg==";
let snapshot=ok(await call("shop?shop="+shop));
assert.equal(snapshot.barbers.length,1);assert(snapshot.busy.every(b=>b.barber==="adminoficina"),"legacy bookings keep their original barber");
const owner=(await call("login",{email:"oficina@navalha.demo",password:"Navalha123",shop,admin:true})).cookie;
assert(owner);
assert.equal((await call("admin?shop=estudio",null,owner)).status,403);
const client=(await call("register",{name:"Cliente",email:"client@test.dev",password:"Password123"})).cookie;
assert.equal((await call("config",{shop,config:snapshot.config,version:snapshot.version},client)).status,403);
ok(await call("team",{shop,action:"add",name:"João",email:"joao@test.dev",password:"Password123"},owner));
const staffLogin=ok(await call("login",{email:"joao@test.dev",password:"Password123",admin:true,shop}));
const staff=(await call("login",{email:"joao@test.dev",password:"Password123",admin:true,shop})).cookie;
const barber=staffLogin.user.id;
assert.equal((await call("team",{shop,action:"add"},staff)).status,403);
assert.equal((await call("config",{shop},staff)).status,403);
for(let i=0;i<4;i++)ok(await call("team",{shop,action:"add",name:"Profissional "+i,email:`barber${i}@test.dev`,password:"Password123"},owner));
assert.equal(ok(await call("shop?shop="+shop)).barbers.length,6,"teams can exceed five barbers");
const profile=ok(await call("profile",{shop,name:"João Silva",photoPreset:"avatar2",photo,id:"adminoficina"},staff)).profile;
assert(profile.photoKey);assert.equal(profile.id,barber,"profile changes only affect current account");
assert.equal(ok(await call("profile-photo?shop=oficina&kind=barber&id="+profile.photoKey)).length,Buffer.from(photo.split(",")[1],"base64").length);
assert.equal((await call("profile-photo?shop=estudio&kind=barber&id="+profile.photoKey)).status,404);
assert.equal((await call("profile",{shop,name:"João",photoPreset:"avatar2",photo:"data:image/png;base64,AAAA"},staff)).status,400);
const saved=ok(await call("config",{shop,version:snapshot.version,config:{...snapshot.config,showRating:true,photoPreset:"retro"},shopPhoto:photo},owner));
assert(saved.config.photoKey);assert.equal(ok(await call("directory"))[shop].showRating,true);
assert.equal((await call("config",{shop,version:snapshot.version,config:{...snapshot.config,showRating:false}},owner)).status,409);
assert.equal((await call("config",{shop,version:saved.version,config:{...saved.config,photoKey:"fake"}},owner)).status,400);
ok(await call("config",{shop,version:saved.version,config:{...saved.config,showRating:false,photoKey:null,photoPreset:"urban"}},owner));
assert(!objects.has("profiles/"+shop+"/"+saved.config.photoKey),"replaced uploads are removed");
assert.equal(ok(await call("directory"))[shop].average,undefined,"hidden averages are not exposed by directory");
snapshot=ok(await call("shop?shop="+shop));
let date=addDays(today(),20);while(!snapshot.config.hours[new Date(date+"T12:00:00-03:00").getUTCDay()])date=addDays(date,1);
const start=slots(snapshot.config,date,[],30).find(s=>s.available).t;
const payload={shop,version:snapshot.version,date,start,cut:"c0",barber};
assert.equal((await call("book",{...payload,barber:"adminestudio"},client)).status,400);
assert.equal((await call("book",{...payload,date:"2032-02-31"},client)).status,400);
assert.equal((await call("book",{...payload,beard:"false"},client)).status,400);
assert.equal((await call("directory?date=2032-02-31")).status,400);
const invalidLegacyRow={date:"2032-02-31",status:"Concluído",price:5500};
assert.equal(metrics([invalidLegacyRow],snapshot.config,"2032-02-25","2032-03-03").all,0);
const race=await Promise.all([call("book",payload,client),call("book",payload,client)]);
assert.deepEqual(race.map(r=>r.status).sort(),[200,409],"same barber cannot be double booked");
const reservation=race.find(r=>r.status===200).data.id;
for(const status of ["Concluído","Não compareceu"])
 assert.equal((await call("status",{shop,id:reservation,status},owner)).status,409);
const other=ok(await call("book",{...payload,barber:"adminoficina"},client));
assert.equal((await call("book",{...payload,start:start+15},client)).status,409);
assert.equal((await call("status",{shop,id:other.id,status:"Cancelado"},staff)).status,409);
assert(ok(await call("admin?shop="+shop,null,staff)).rows.every(r=>r.barber===barber));
assert.equal((await call("team",{shop,action:"active",id:barber,active:false},owner)).status,409,"pending appointments prevent deactivation");
ok(await call("status",{shop,id:reservation,status:"Cancelado"},staff));
ok(await call("team",{shop,action:"active",id:barber,active:false},owner));
assert.equal(ok(await call("shop?shop="+shop)).barbers.length,5);
assert.equal((await call("admin?shop="+shop,null,staff)).status,403);
assert.equal((await call("book",payload,client)).status,400);
ok(await call("team",{shop,action:"active",id:barber,active:true},owner));
assert(ok(await call("directory?date="+date))[shop].times.includes(start),"directory aggregates free barbers");
const legacy=sqlite.prepare("SELECT id FROM bookings WHERE user='demo0' AND status='Concluído' LIMIT 1").get();
const demo=(await call("login",{email:"cliente@navalha.demo",password:"Navalha123"})).cookie;
assert.equal((await call("create-shop",{name:"Demo",area:"Centro",city:"SP",photoPreset:"modern"},demo)).status,403);
ok(await call("review",{id:legacy.id,rating:5},demo));
assert.equal(ok(await call("directory"))[shop].average,undefined,"review can be submitted while hidden");
const latest=ok(await call("shop?shop="+shop));
ok(await call("config",{shop,version:latest.version,config:{...latest.config,showRating:true}},owner));
assert.equal(ok(await call("directory"))[shop].average,5);
const newOwner=(await call("register",{name:"Ana",email:"ana@test.dev",password:"Password123"})).cookie;
const created=ok(await call("create-shop",{name:"Nova Barbearia",area:"Centro",city:"São Paulo, SP",photoPreset:"modern"},newOwner));
assert(ok(await call("shops")).some(s=>s.id===created.shop.id&&s.name==="Nova Barbearia"));
assert.equal(ok(await call("shop?shop="+created.shop.id)).barbers.length,1);
assert.equal(ok(await call("directory"))[created.shop.id].photoPreset,"modern");
assert.equal((await call("create-shop",{name:"Duplicada",area:"Centro",city:"SP",photoPreset:"classic"},newOwner)).status,409);
const rows=[{date,start,duration:30,price:5500,status:"Confirmado",cut:"Corte"}];
assert.equal(metrics(rows,{...snapshot.config,barberCount:2},date,date).occupancy,metrics(rows,snapshot.config,date,date).occupancy/2);
console.log("OK: migrations, legacy bookings, >5 barbers, individual accounts/photos, access boundaries, gallery/upload replacement, hidden reviews, per-barber atomic scheduling, team activation, new shop registration and capacity metrics.");
