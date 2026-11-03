"use client";
import React,{useState,useEffect} from "react";
import {Scissors,CalendarDays,Store,ArrowRight,ArrowUpRight,MapPin,Clock3,ChevronLeft,ChevronRight,UserRound,LogOut,LayoutDashboard,X,Copy,Check,Link as LinkIcon,SlidersHorizontal,ChartColumn,Menu,Search,Compass,ImagePlus,Plus,Trash2} from "lucide-react";
import {shops,initialConfig,hm,money,today,weekday,weeks,dayDate,dateLabel,addDays,startsAt,slots,service} from "../lib/model";
import Admin from "./admin";
import Booking from "./booking";
export async function api(action,body){
 const res=await fetch("/api/"+action,body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{cache:"no-store"});
 let data;try{data=await res.json()}catch{throw new Error("A agenda está indisponível. Tente novamente.")}
 if(!res.ok)throw Object.assign(new Error(data.error),{status:res.status});return data;
}
export const extras=r=>[r.beard?"Barba":"",r.brow?"Sobrancelha":""].filter(Boolean).join(" e ")||"Sem complementos";
export const go=path=>{window.location.hash=path};
export function ErrorBox({error}){return error?<p className="alert" role="alert">{error}</p>:null}
function Pole(){return <svg width="25" height="39" viewBox="0 0 26 42" aria-hidden="true"><defs><clipPath id="pole"><rect x="6" y="9" width="14" height="24" rx="4"/></clipPath></defs><g fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 7h14M5 35h16M9 4h8M10 38h6"/><rect x="6" y="9" width="14" height="24" rx="4"/><g clipPath="url(#pole)" strokeWidth="4"><path d="m2 21 21-16M2 31l21-16M2 41l21-16"/></g></g></svg>}
function Brand(){return <a className="brand" href="#/"><Pole/><span>Navalha<span className="brand-dot">.</span></span></a>}
function Home({admin=false}){
 return <><section className="hero"><div className="hero-copy"><div className="overline light"><span/>GUIA DE BARBEARIAS</div><h1>Seu próximo corte<br/><i>começa aqui.</i></h1><p>Escolha sua barbearia e encontre o melhor horário.</p></div><img className="razor" src="/art/navalha.svg" alt="Ilustração de uma navalha clássica"/></section>
 <div className="section-head"><div><div className="overline"><span/>SELEÇÃO NAVALHA</div><h2>{admin?"Acessar painel do barbeiro":"Escolha sua barbearia"}</h2></div><span className="count"><Store size={14}/> 2 barbearias</span></div>
 <div className="shop-grid">{shops.map((s,i)=><article className="shop-card" key={s.id}><div className="shop-art"><img src={"/art/"+s.art+".svg"} alt={i?"Máquina de corte e pente em gravura":"Cadeira de barbeiro clássica em gravura"}/><span className="art-label">EST. {s.since}</span></div><div className="card-copy"><div className="card-name"><h3>{s.name}</h3><span className={"tag tag"+i}>{s.tag}</span></div><div className="location"><MapPin size={14}/>{s.area} · {s.city}</div><p>{s.blurb}</p><a className="button block" href={"#/"+(admin?"painel/":"b/")+s.id}>{admin?"Entrar no painel":"Agendar horário"}<ArrowRight size={16}/></a></div></article>)}</div></>
}
export function Title({eyebrow,title,desc}){return <div className="view-title"><div className="overline"><span/>{eyebrow}</div><h1>{title}</h1>{desc&&<p>{desc}</p>}</div>}
function Auth({shop,admin,onLogin}){
 const [register,setReg]=useState(false),[error,E]=useState(""),[wait,W]=useState(false);
 async function submit(e,demo=false){e?.preventDefault();E("");W(true);
 try{const data=demo?{email:admin?shop.id+"@navalha.demo":"cliente@navalha.demo",password:"Navalha123"}:Object.fromEntries(new FormData(e.currentTarget));const r=await api(register&&!demo?"register":"login",{...data,shop:shop?.id,admin});onLogin(r.user)}catch(e){E(e.message)}finally{W(false)}}
 return <div className="auth-wrap"><a className="back" href="#/"><ChevronLeft size={16}/>Barbearias</a><div className="panel auth"><div className="emblem"><Scissors/></div><Title eyebrow={admin?"PAINEL DO BARBEIRO":"ÁREA DO CLIENTE"} title={shop?.name||"Meus agendamentos"} desc={admin?"Entre com a conta que administra esta barbearia.":"Entre ou crie sua conta para acompanhar seus horários."}/>
 {!admin&&<div className="tabs">{["Entrar","Criar conta"].map((t,i)=><button key={t} className={register===!!i?"active":""} onClick={()=>{setReg(!!i);E("")}}>{t}</button>)}</div>}
 <form onSubmit={submit}>{register&&<label>Seu nome<input name="name" autoComplete="name" required maxLength={100}/></label>}<label>E-mail<input type="email" name="email" autoComplete="email" required placeholder="voce@exemplo.com"/></label><label>Senha<input name="password" type="password" required minLength={register?8:1} placeholder={register?"Pelo menos 8 caracteres":"Sua senha"} autoComplete={register?"new-password":"current-password"}/></label><ErrorBox error={error}/><button className="button block" disabled={wait}>{wait?"Aguarde…":register?"Criar conta":"Entrar"}<ArrowRight size={16}/></button></form>
 <div className="demo"><span>Explore o protótipo</span><button disabled={wait} onClick={()=>submit(null,true)}>Usar conta de demonstração <ArrowUpRight size={14}/></button></div></div></div>
}
function Profile({user}){
 const [rows,R]=useState(null),[err,E]=useState(""),[hist,H]=useState(false);
 useEffect(()=>{api("mine").then(R).catch(e=>E(e.message))},[user.id]);
 const done=(rows||[]).filter(r=>r.status==="Concluído"),next=(rows||[]).filter(r=>r.status==="Confirmado"&&startsAt(r.date,r.start)>Date.now()).at(-1);
 return <><Title eyebrow="ÁREA DO CLIENTE" title={"Olá, "+user.name.split(" ")[0]+"."}/><div className="summary-grid"><div className="panel"><small>PRÓXIMO AGENDAMENTO</small><h3>{next?dateLabel(next.date)+" · "+hm(next.start):"Nenhum horário marcado"}</h3>{next&&<p>{shops.find(s=>s.id===next.shop)?.name} · {next.cut}</p>}<a href="#/" className="text-link">Agendar um corte <ArrowRight size={15}/></a></div><div className="panel"><small>ÚLTIMO CORTE REALIZADO</small><h3>{done.length?dateLabel(done[0].date,{dateStyle:"long"}):"Ainda sem cortes"}</h3></div></div>
 <div className="tabs"><button className={!hist?"active":""} onClick={()=>H(false)}>Meus agendamentos</button><button className={hist?"active":""} onClick={()=>H(true)}>Histórico de cortes</button></div><ErrorBox error={err}/><div className="panel">{rows?(hist?done:rows).map(r=><div className="row" key={r.id}><span><b>{r.cut} · {shops.find(s=>s.id===r.shop)?.name}</b><small>{dateLabel(r.date,{dateStyle:"long"})} às {hm(r.start)} · {extras(r)} · {money(r.price)}</small></span><span className="tag">{r.status}</span></div>):"Carregando…"}{rows&&!(hist?done:rows).length&&<p>Nenhum atendimento por aqui.</p>}</div></>
}
export default function App(){
 const [route,Route]=useState("/"),[user,U]=useState(null),[ready,Ready]=useState(false),[sessionErr,SE]=useState("");
 useEffect(()=>{const change=()=>{Route(location.hash.slice(1)||"/");window.scrollTo(0,0)};change();window.addEventListener("hashchange",change);api("session").then(r=>U(r.user)).catch(e=>SE(e.message)).finally(()=>Ready(true));return()=>window.removeEventListener("hashchange",change)},[]);
 const [,path,sid]=route.split("/"),shop=shops.find(x=>x.id===sid);
 let body;
 if(path==="painel"&&!shop)body=<Home admin/>;
 else if(path==="perfil"||(shop&&["b","painel"].includes(path))){
  const admin=path==="painel";body=!ready?<p>Carregando…</p>:!user||(admin&&user.shop!==sid)?<Auth key={route} shop={shop} admin={admin} onLogin={U}/>:admin?<Admin key={sid} shop={shop}/>:path==="perfil"?<Profile user={user}/>:<Booking key={sid} shop={shop}/>;
 }else body=<Home/>;
 return <><header><div className="top"><Brand/><nav><a className={!path||path==="b"?"on":""} href="#/"><Store size={16}/>Barbearias</a><a className={path==="perfil"?"on":""} href="#/perfil"><CalendarDays size={16}/>Meus agendamentos</a></nav><a className="admin-link" href={"#/painel"+(user?.shop?"/"+user.shop:"")}><LayoutDashboard size={15}/><span>Painel do barbeiro</span><ArrowUpRight size={13}/></a>{user&&<button title={"Sair de "+user.name} aria-label="Sair" className="icon-btn" onClick={async()=>{try{await api("logout",{});U(null);go("/")}catch(e){SE(e.message)}}}><LogOut size={17}/></button>}</div></header><main><ErrorBox error={sessionErr}/>{body}</main><footer><Brand/><span>Agenda de barbearias</span><Scissors size={15}/></footer></>
}

