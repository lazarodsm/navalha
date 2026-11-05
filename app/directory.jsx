"use client";
import React,{useEffect,useState} from "react";
import {ArrowRight,MapPin,Search,Star,Store,X} from "lucide-react";
import {shops,today,hm,normalized} from "../lib/model";
import {api,ErrorBox} from "./ui";
import {profileImage} from "../lib/photos";

export default function Directory({admin,shops}) {
 const [name,setName]=useState(""),[area,setArea]=useState("");
 const [date,setDate]=useState(""),[hour,setHour]=useState("");
 const [response,setResponse]=useState(null),[error,setError]=useState("");
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  let active=true;
  function reload(){
   api("directory"+(date?"?date="+encodeURIComponent(date):""))
    .then(data=>{if(active){setResponse({date,data});setError("");}})
    .catch(e=>{if(active){setError(e.message);setResponse(null);}});
  }
  setError("");reload();
  window.addEventListener("focus",reload);
  return ()=>{active=false;window.removeEventListener("focus",reload);};
 },[date,retry]);
 const info=response?.date===date?response.data:null;
 const waiting=!!date&&!info&&!error;
 const filtered=shops.filter(s=>{
  if(!normalized(s.name).includes(normalized(name))||!normalized(s.area+" "+s.city).includes(normalized(area)))return false;
  if(!date)return true;
  const times=info?.[s.id]?.times||[];
  return times.some(t=>!hour||hm(t)===hour);
 });
 function clear(){setName("");setArea("");setDate("");setHour("");}
 function bookingLink(shop){
  const params=new URLSearchParams();
  if(date)params.set("data",date);
  if(hour)params.set("hora",hour);
  return "#/"+(admin?"painel/":"b/")+shop.id+(!admin&&params.size?"?"+params:"");
 }
 return <>
  <div className="section-head"><div><div className="overline"><span/>SELEÇÃO NAVALHA</div><h2>{admin?"Acessar painel do barbeiro":"Escolha sua barbearia"}</h2></div>
   <span className="count" aria-live="polite"><Store size={14}/>{waiting?"Consultando…":filtered.length+" "+(filtered.length===1?"barbearia":"barbearias")}</span>
  </div>
  {admin&&<a className="button create-shop-link" href="#/criar">Cadastrar minha barbearia</a>}
  <div className="directory-filters" role="search" aria-label="Filtrar barbearias">
   <label>Nome da barbearia<span className="filter-field"><Search size={15}/><input type="search" placeholder="Pesquisar por nome" value={name} onChange={e=>setName(e.target.value)}/></span></label>
   <label>Localização<span className="filter-field"><MapPin size={15}/><input type="search" placeholder="Bairro ou cidade" value={area} onChange={e=>setArea(e.target.value)}/></span></label>
   <label>Data disponível<input type="date" min={today()} value={date} onChange={e=>{setDate(e.target.value);if(!e.target.value)setHour("");}}/></label>
   <label>Horário disponível<input type="time" value={hour} onChange={e=>{setHour(e.target.value);if(e.target.value&&!date)setDate(today());}}/></label>
   {(name||area||date||hour)&&<button className="reset-filters" onClick={clear}><X size={14}/>Limpar filtros</button>}
  </div>
  {error&&<div><ErrorBox error={error}/><button className="outline" onClick={()=>setRetry(v=>v+1)}>Tentar novamente</button></div>}
  {waiting&&<p role="status">Consultando horários livres…</p>}
  {!waiting&&!error&&!filtered.length&&<div className="panel filter-empty"><h3>Nenhuma barbearia encontrada</h3><p>Experimente outro nome, localização ou horário.</p><button className="outline" onClick={clear}>Limpar filtros</button></div>}
  <div className="shop-grid">{filtered.map(s=>{
   const stats=info?.[s.id],classic=s.id==="oficina";
   return <article className="shop-card" key={s.id}><div className="shop-art"><img src={profileImage(stats,"shop",s.id)} alt={"Foto de "+s.name}/>{s.since&&<span className="art-label">EST. {s.since}</span>}</div>
    <div className="card-copy"><div className="card-name"><h3>{s.name}</h3><span className={"tag "+(classic?"tag0":"tag1")}>{s.tag}</span></div>
    <div className="card-meta"><div className="location"><MapPin size={14}/>{s.area} · {s.city}</div>{stats?.showRating&&<small className="shop-rating"><Star size={13}/>{stats.count?stats.average.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})+" ("+stats.count+")":"Sem avaliações"}</small>}</div>
    <p>{s.blurb}</p>{date&&stats?.times?.length>0&&<p className="free-time">{hour?"Disponível às "+hour:"Horários livres a partir das "+hm(stats.times[0])}</p>}
    <a className="button block" href={bookingLink(s)}>{admin?"Entrar no painel":"Agendar horário"}<ArrowRight size={16}/></a></div></article>;
  })}</div>
 </>;
}
