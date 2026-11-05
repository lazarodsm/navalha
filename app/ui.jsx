"use client";
import React,{useState,useEffect} from "react";
import {Scissors,CalendarDays,Store,ArrowRight,ArrowUpRight,ChevronLeft,LogOut,LayoutDashboard} from "lucide-react";
import {shops,isDemoClient,hm,money,dateLabel,startsAt} from "../lib/model";
import Plans from "./plans";
import Admin from "./admin";
import Directory from "./directory";
import Reviews from "./reviews";
import Booking from "./booking";
import CreateShop from "./create-shop";
export async function api(action,body){
 const res=await fetch("/api/"+action,body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{cache:"no-store"});
 let data;try{data=await res.json()}catch{throw new Error("A agenda está indisponível. Tente novamente.")}
 if(!res.ok)throw Object.assign(new Error(data.error),{status:res.status});return data;
}
export const extras=r=>[r.beard?"Barba":"",r.brow?"Sobrancelha":""].filter(Boolean).join(" e ")||"Sem complementos";
export const go=path=>{window.location.hash=path};
export function ErrorBox({error}){return error?<p className="alert" role="alert">{error}</p>:null}
function Pole(){return <svg width="25" height="39" viewBox="0 0 26 42" aria-hidden="true"><defs><clipPath id="pole"><rect x="6" y="9" width="14" height="24" rx="4"/></clipPath></defs><g fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 7h14M5 35h16M9 4h8M10 38h6"/><rect x="6" y="9" width="14" height="24" rx="4"/><g clipPath="url(#pole)" strokeWidth="4"><path d="m2 21 21-16M2 31l21-16M2 41l21-16"/></g></g></svg>}
function Brand(){return <a className="brand" href="#/"><Pole/><span>SR. Navalha<span className="brand-dot">.</span></span></a>}
function Home({admin=false,shops}){
 return <><section className="hero"><div className="hero-copy"><div className="overline light"><span/>GUIA DE BARBEARIAS</div><h1>Seu próximo corte<br/><i>começa aqui.</i></h1><p>Escolha sua barbearia e encontre o melhor horário.</p></div><img className="razor" src="/art/navalha.svg" alt="Ilustração de uma navalha clássica"/></section>
 <Directory admin={admin} shops={shops}/></>

}
export function Title({eyebrow,title,desc}){return <div className="view-title"><div className="overline"><span/>{eyebrow}</div><h1>{title}</h1>{desc&&<p>{desc}</p>}</div>}
function Auth({shop,admin,onLogin,individual=false}){
 const [register,setReg]=useState(false),[error,E]=useState(""),[wait,W]=useState(false);
 async function submit(e,demo=false){e?.preventDefault();E("");W(true);
 try{const data=demo?{email:admin?shop.id+"@navalha.demo":"cliente@navalha.demo",password:"Navalha123"}:Object.fromEntries(new FormData(e.currentTarget));const r=await api(register&&!demo?"register":"login",{...data,shop:shop?.id,admin});onLogin(r.user)}catch(e){E(e.message)}finally{W(false)}}
 return <div className="auth-wrap"><a className="back" href="#/barbearias"><ChevronLeft size={16}/>Barbearias</a><div className="panel auth"><div className="emblem"><Scissors/></div><Title eyebrow={admin?"PAINEL DO BARBEIRO":"ÁREA DO CLIENTE"} title={shop?.name||"Meus agendamentos"} desc={admin?"Entre com a conta que administra esta barbearia.":"Entre ou crie sua conta para acompanhar seus horários."}/>
 {!admin&&<div className="tabs">{["Entrar","Criar conta"].map((t,i)=><button key={t} className={register===!!i?"active":""} onClick={()=>{setReg(!!i);E("")}}>{t}</button>)}</div>}
 <form onSubmit={submit}>{register&&<label>Seu nome<input name="name" autoComplete="name" required maxLength={100}/></label>}<label>E-mail<input type="email" name="email" autoComplete="email" required placeholder="voce@exemplo.com"/></label><label>Senha<input name="password" type="password" required minLength={register?8:1} placeholder={register?"Pelo menos 8 caracteres":"Sua senha"} autoComplete={register?"new-password":"current-password"}/></label><ErrorBox error={error}/><button className="button block" disabled={wait}>{wait?"Aguarde…":register?"Criar conta":"Entrar"}<ArrowRight size={16}/></button></form>
 {!individual&&(!admin||shops.some(s=>s.id===shop?.id))&&<div className="demo"><span>Explore o protótipo</span><button disabled={wait} onClick={()=>submit(null,true)}>Usar conta de demonstração <ArrowUpRight size={14}/></button></div>}</div></div>
}
function Profile({user,shops}){
 const [rows,R]=useState(null),[err,E]=useState(""),[hist,H]=useState(false);
 useEffect(()=>{
  let active=true;
  const refresh=()=>{if(!document.hidden)api("mine").then(rows=>{if(active){R(rows);E("");}}).catch(e=>{if(active)E(e.message);});};
  refresh();const timer=setInterval(refresh,30000);window.addEventListener("focus",refresh);
  return ()=>{active=false;clearInterval(timer);window.removeEventListener("focus",refresh);};
 },[user.id]);
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),30000);return ()=>clearInterval(timer)},[]);
 const done=(rows||[]).filter(r=>r.status==="Concluído"),next=(rows||[]).filter(r=>r.status==="Confirmado"&&startsAt(r.date,r.start)>now).at(-1);
 return <><Title eyebrow="ÁREA DO CLIENTE" title={"Olá, "+user.name.split(" ")[0]+"."}/><div className="summary-grid"><div className="panel"><small>PRÓXIMO AGENDAMENTO</small><h3>{next?dateLabel(next.date)+" · "+hm(next.start):"Nenhum horário marcado"}</h3>{next&&<p>{shops.find(s=>s.id===next.shop)?.name} · {next.cut} · {next.barberName}</p>}<a href="#/barbearias" className="text-link">Agendar um corte <ArrowRight size={15}/></a></div><div className="panel"><small>ÚLTIMO CORTE REALIZADO</small><h3>{done.length?dateLabel(done[0].date,{dateStyle:"long"}):"Ainda sem cortes"}</h3></div></div>
 <div className="tabs"><button className={!hist?"active":""} onClick={()=>H(false)}>Meus agendamentos</button><button className={hist?"active":""} onClick={()=>H(true)}>Histórico de cortes</button></div><ErrorBox error={err}/>{!hist&&rows&&<Reviews rows={rows} saved={(id,rating)=>R(current=>current.map(row=>row.id===id?{...row,rating}:row))}/>}<div className="panel">{rows?(hist?done:rows).map(r=><div className="row" key={r.id}><span><b>{r.cut} · {shops.find(s=>s.id===r.shop)?.name}</b><small>{dateLabel(r.date,{dateStyle:"long"})} às {hm(r.start)} · {r.barberName} · {extras(r)} · {money(r.price)}</small></span><span className="tag">{r.rating?"★ "+r.rating+"/5 · Avaliado":r.status}</span></div>):"Carregando…"}{rows&&!(hist?done:rows).length&&<p>Nenhum atendimento por aqui.</p>}</div></>
}
export default function App(){
 const [shopList,SL]=useState(shops);
 const [shopErr,setShopErr]=useState("");
 const reloadShops=()=>api("shops").then(list=>{SL(list);setShopErr("");});
 useEffect(()=>{
  const refresh=()=>reloadShops().catch(e=>setShopErr(e.message));
  refresh();window.addEventListener("focus",refresh);
  return ()=>window.removeEventListener("focus",refresh);
 },[]);
 const [route,Route]=useState("/"),[user,U]=useState(null),[ready,Ready]=useState(false),[sessionErr,SE]=useState("");
 useEffect(()=>{const change=()=>{Route(location.hash.slice(1)||"/");window.scrollTo(0,0)};change();window.addEventListener("hashchange",change);api("session").then(r=>U(r.user)).catch(e=>SE(e.message)).finally(()=>Ready(true));return()=>window.removeEventListener("hashchange",change)},[]);
 const [routePath,search=""]=route.split("?"),[,path,sid]=routePath.split("/"),shop=shopList.find(x=>x.id===sid);
 let body;
 if(!path)body=<Plans result={new URLSearchParams(search).get("checkout")}/>;
 else if(path==="criar")body=!ready?<p>Carregando…</p>:!user||isDemoClient(user.id)?<Auth individual onLogin={U}/>:user.shop?<Admin key={user.shop} shop={shopList.find(s=>s.id===user.shop)||{id:user.shop,name:"Minha barbearia"}}/>:<CreateShop onCreated={async r=>{U(r.user);await reloadShops();go("/painel/"+r.shop.id);}}/>;
 else if(path==="painel"&&!shop)body=<Home admin shops={shopList}/>;
 else if(path==="perfil"||(shop&&["b","painel"].includes(path))){
  const admin=path==="painel";body=!ready?<p>Carregando…</p>:!user||(admin&&user.shop!==sid)?<Auth key={route} shop={shop} admin={admin} onLogin={U}/>:admin?<Admin key={sid} shop={shop}/>:path==="perfil"?<Profile user={user} shops={shopList}/>:<Booking key={route} shop={shop} search={search}/>;
 }else body=<Home shops={shopList}/>;
 return <><header><div className="top"><Brand/><nav><a href="#/" className={!path?"on":""}>Site principal</a><a className={path==="barbearias"||path==="b"?"on":""} href="#/barbearias"><Store size={16}/>Barbearias</a><a className={path==="perfil"?"on":""} href="#/perfil"><CalendarDays size={16}/>Meus agendamentos</a></nav><a className="admin-link" href={"#/painel"+(user?.shop?"/"+user.shop:"")}><LayoutDashboard size={15}/><span>Painel do barbeiro</span><ArrowUpRight size={13}/></a>{user&&<button title={"Sair de "+user.name} aria-label="Sair" className="icon-btn" onClick={async()=>{try{await api("logout",{});U(null);go("/")}catch(e){SE(e.message)}}}><LogOut size={17}/></button>}</div></header><main>{shopErr&&<><ErrorBox error={shopErr}/><button className="outline" onClick={()=>reloadShops().catch(e=>setShopErr(e.message))}>Recarregar barbearias</button></>}<ErrorBox error={sessionErr}/>{body}</main><footer><Brand/><span>Agenda de barbearias</span><Scissors size={15}/></footer></>
}

