"use client";
import React,{useState,useEffect,useRef,useCallback} from "react";
import {ChevronLeft,ChevronRight,ArrowRight,Check} from "lucide-react";
import {api,Title,ErrorBox} from "./ui";
import {profileImage} from "../lib/photos";
import {today,validDate,dayDate,weekday,dateLabel,addDays,hm,money,service,slots,cutImage} from "../lib/model";
export function Calendar({selected,onDate,disabled=()=>false,initial=today()}){
 const [month,M]=useState((selected||initial).slice(0,7)+"-01");
 const change=n=>{const d=dayDate(month);d.setUTCMonth(d.getUTCMonth()+n);M(d.toISOString().slice(0,10))};
 const days=[];for(let i=0;i<weekday(month);i++)days.push(<i key={"s"+i}/>);
 for(let d=month;d.slice(0,7)===month.slice(0,7);d=addDays(d,1))days.push(<button type="button" key={d} aria-label={dateLabel(d,{dateStyle:"full"})} aria-pressed={d===selected} className={d===selected?"selected":d===today()?"today":""} disabled={disabled(d)} onClick={()=>onDate(d)}>{Number(d.slice(-2))}</button>);
 return <div className="calendar"><div className="month"><button className="icon-btn" aria-label="Mês anterior" onClick={()=>change(-1)}><ChevronLeft size={17}/></button><b>{dateLabel(month,{month:"long",year:"numeric"})}</b><button className="icon-btn" aria-label="Próximo mês" onClick={()=>change(1)}><ChevronRight size={17}/></button></div><div className="days">{["D","S","T","Q","Q","S","S"].map((a,i)=><small key={i}>{a}</small>)}{days}</div></div>
}
function Heading({n,children}){return <h3 className="step"><span>{n}</span>{children}</h3>}
export default function Booking({shop,search=""}){
 const [data,D]=useState(null),[error,E]=useState(""),[day,Day]=useState(""),[time,T]=useState(null),[cut,C]=useState(""),[beard,B]=useState(false),[brow,Bw]=useState(false),[desc,Desc]=useState(""),[photo,P]=useState(""),[file,F]=useState(""),[fileErr,FE]=useState(""),[reading,Read]=useState(false),[notice,N]=useState(""),[wait,W]=useState(false),[done,Done]=useState(false);
 const generation=useRef(0);
 const [barber,Barber]=useState("");
 const refresh=useCallback(()=>api("shop?shop="+shop.id).then(r=>{D(r);return r}),[shop.id]);
 useEffect(()=>{
  let active=true;
  refresh().then(r=>{
   if(!active)return;
   if(r.barbers.length===1)Barber(r.barbers[0].id);
   const params=new URLSearchParams(search),date=params.get("data"),hour=params.get("hora");
   if(!date||!validDate(date)||date<today())return;
   const duration=Math.min(r.config.other.duration,...r.config.cuts.map(c=>c.duration));
   const free=r.barbers.flatMap(b=>slots(r.config,date,r.busy.filter(x=>x.barber===b.id),duration).filter(x=>x.available));
   if(!free.length){N("A data pesquisada já não tem horários livres. Escolha outra data.");return;}
   Day(date);
   if(hour){const match=free.find(x=>hm(x.t)===hour);if(match){T(match.t);Barber(r.barbers.find(b=>slots(r.config,date,r.busy.filter(x=>x.barber===b.id),duration).some(x=>x.available&&x.t===match.t)).id);}else N("O horário pesquisado foi ocupado. Escolha outro horário.");}
  }).catch(e=>{if(active)E(e.message);});
  return ()=>{active=false;};
 },[refresh,search]);
 const cfg=data?.config,sv=cfg&&service(cfg,cut,beard,brow);
 const selectedCut=cfg?.cuts.find(c=>c.id===cut),sample=cutImage(selectedCut,shop.id);
 const min=cfg?Math.min(cfg.other.duration,...cfg.cuts.map(c=>c.duration))+(beard?cfg.beard.duration:0)+(brow?cfg.brow.duration:0):0;
 const selectedBarber=data?.barbers.find(b=>b.id===barber);
 const available=(d,id=barber)=>!id?[]:slots(cfg,d,data.busy.filter(b=>b.barber===id),sv?.duration||min);
 if(data&&day&&time!==null&&!available(day).some(x=>x.t===time&&x.available)){T(null);N("O atendimento completo não cabe mais no horário escolhido. Selecione outro horário ou outra data.")}
 async function imageChange(e){const f=e.target.files[0],seq=++generation.current;P("");F("");FE("");Read(false);if(!f)return;
 if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>2097152){FE("Selecione uma imagem JPG, PNG ou WebP de até 2 MB.");return}
 Read(true);try{const url=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});if(seq===generation.current){P(url);F(f.name)}}catch{FE("Não foi possível ler a imagem.")}finally{if(seq===generation.current)Read(false)}}
 async function confirm(){E("");FE("");if(cut==="other"&&!desc.trim()&&!photo){FE("Descreva o corte ou envie uma foto de referência.");document.querySelector("#description")?.focus();return}
 if(!selectedBarber||!sv||time===null||!day){E("Escolha o barbeiro, a data, o horário e o corte.");return}
 W(true);try{await api("book",{shop:shop.id,barber,version:data.version,date:day,start:time,cut,beard,brow,description:desc,photo});Done(true);window.scrollTo(0,0)}catch(e){E(e.message);await refresh().catch(()=>{})}finally{W(false)}}
 if(done)return <div className="panel auth success"><div className="emblem"><Check/></div><Title eyebrow="RESERVA CONFIRMADA" title="Horário garantido." desc={shop.name+" · "+dateLabel(day)+" às "+hm(time)}/><p>{selectedBarber?.name} · {sv.name} · {sv.duration} min · {money(sv.price)}</p><a className="button block" href="#/perfil">Meus agendamentos <ArrowRight size={16}/></a></div>
 return <><a className="back" href="#/barbearias"><ChevronLeft size={16}/>Barbearias</a><Title eyebrow="AGENDAMENTO" title={shop.name} desc={shop.area+" · "+shop.city}/>{!data?<><ErrorBox error={error}/>{!error&&"Carregando agenda…"}</>:<div className="booking-layout"><div className="stack"><section className="panel"><Heading n="01">Escolha o barbeiro</Heading><p>Com quem você quer fazer o corte?</p><div className="barber-options">{data.barbers.map(b=><button type="button" key={b.id} aria-pressed={barber===b.id} className={barber===b.id?"selected":""} onClick={()=>{Barber(b.id);if(day&&!available(day,b.id).some(x=>x.available&&x.t===time))T(null);N("");}}><img src={profileImage(b,"barber",shop.id)} alt={"Foto de "+b.name}/><span>{b.name}</span>{barber===b.id&&<Check size={16}/>}</button>)}</div>{!data.barbers.length&&<p>Nenhum barbeiro disponível no momento.</p>}</section><section className="panel"><Heading n="02">Escolha a data</Heading>{!selectedBarber&&<p>Selecione um barbeiro para consultar a agenda.</p>}<Calendar key={search && day ? day.slice(0,7) : "calendar"} selected={day} disabled={d=>d<today()||!available(d).some(x=>x.available)} onDate={d=>{Day(d);T(null);N("")}}/></section><section className="panel"><Heading n="03">Escolha o horário</Heading>{day?<div className="times">{available(day).map(x=><button key={x.t} disabled={!x.available} className={time===x.t?"selected":""} onClick={()=>{T(x.t);N("")}}>{hm(x.t)}</button>)}</div>:<p>Selecione uma data no calendário.</p>}<div className="legend"><span>Disponível</span><span>Selecionado</span><span>Indisponível</span></div>{notice&&<p className="alert" role="status">{notice}</p>}</section>
 <section className="panel"><Heading n="04">Escolha o corte</Heading><label>Tipo de corte<select value={cut} onChange={e=>C(e.target.value)}><option value="">Selecione um corte</option>{[...cfg.cuts,{...cfg.other,id:"other"}].map(c=><option key={c.id} value={c.id}>{c.name} · {money(c.price)} · {c.duration} min</option>)}</select></label>{selectedCut&&sample&&<figure className="cut-example"><img src={sample} alt={"Pessoa com "+selectedCut.name}/><figcaption><span>REFERÊNCIA DO CORTE</span><b>{selectedCut.name}</b></figcaption></figure>}{cut==="other"&&<><label>Nome ou descrição do corte<textarea id="description" maxLength={1000} value={desc} onChange={e=>{Desc(e.target.value);FE("")}}/></label><label>Enviar foto de referência<input type="file" accept="image/jpeg,image/png,image/webp" onChange={imageChange}/></label>{photo&&<img className="reference" src={photo} alt={"Referência: "+file}/>}<small>Preencha a descrição, envie uma foto ou inclua os dois.</small><ErrorBox error={fileErr}/></>}</section>
 <section className="panel"><Heading n="05">Complementos</Heading>{[["barba",beard,B,cfg.beard],["sobrancelha",brow,Bw,cfg.brow]].map(([name,val,set,item])=><div className="row" key={name}><span><b>Incluir {name}?</b><small>+ {money(item.price)} · {item.duration} min</small></span><div className="toggle">{[false,true].map(v=><button aria-pressed={val===v} key={String(v)} className={val===v?"selected":""} onClick={()=>set(v)}>{v?"Sim":"Não"}</button>)}</div></div>)}</section></div>
 <aside className="panel receipt"><div className="overline"><span/>SEU AGENDAMENTO</div><h3>Resumo da reserva</h3>{[["Barbearia",shop.name],["Barbeiro",selectedBarber?.name||"A escolher"],["Data",day?dateLabel(day):"A escolher"],["Horário",time===null?"A escolher":hm(time)],["Corte",sv?.name||"A escolher"],["Complementos",[beard?"Barba":"",brow?"Sobrancelha":""].filter(Boolean).join(", ")||"Nenhum"],["Duração",sv?sv.duration+" min":"—"]].map(([l,v])=><div className="detail" key={l}><span>{l}</span><b>{v}</b></div>)}<div className="total">Total <strong>{sv?money(sv.price):"—"}</strong></div><ErrorBox error={error}/>{notice&&<small>{notice}</small>}<button className="button block" onClick={confirm} disabled={wait||reading||!selectedBarber}>{wait?"Confirmando…":"Confirmar agendamento"}<Check size={16}/></button></aside></div>}</>
}

