"use client";
import React,{useEffect,useState,useCallback} from "react";
import {CalendarDays,ChartColumn,Link as LinkIcon,Copy,Check,Settings2,ChevronRight,ChevronLeft,ArrowUpRight,Scissors} from "lucide-react";
import {Title,api,ErrorBox,extras} from "./ui";
import {Calendar} from "./booking";
import CatalogEditor from "./catalog-editor";
import PhotoPicker from "./photo-picker";
import Team,{BarberProfile} from "./team";
import {hm,today,addDays,dateLabel,startsAt,weeks,money} from "../lib/model";
import {metrics} from "../lib/metrics";
function Config({initial,version,shop,refresh}){
 const [cfg,C]=useState(()=>structuredClone(initial)),[msg,M]=useState(""),[err,E]=useState(""),[wait,W]=useState(false);
 const [reading,setReading]=useState(false),[photoReading,setPhotoReading]=useState(false),[baseVersion,setVersion]=useState(version);
 function change(f){C(prev=>{const next=structuredClone(prev);f(next);return next;});M("");E("");}
 const time=str=>{const [h,m]=str.split(":").map(Number);return h*60+m};
 async function save(e){
  e.preventDefault();if(wait||reading||photoReading)return;
  W(true);E("");
  try {
   const config=structuredClone(cfg),photos={};
   for(const cut of config.cuts){
    if(cut.draftPhoto)photos[cut.id]=cut.draftPhoto;
    delete cut.draftPhoto;
   }
   const shopPhoto=config.draftPhoto;delete config.draftPhoto;
   const result=await api("config",{shop:shop.id,version:baseVersion,config,photos,shopPhoto});
   C(result.config);setVersion(result.version);M("Configurações salvas.");await refresh();
  }catch(e){E(e.message);}finally{W(false);}
 }
 function pair(item,update,extra=false){return <><label>Preço (R$)<input aria-label={"Preço de "+(item.name||"complemento")} type="number" min="0" step=".01" required defaultValue={(item.price/100).toFixed(2)} onChange={e=>change(c=>update(c,"price",Math.round(Number(e.target.value)*100)))}/></label><label>Duração (min)<input type="number" min={extra?0:1} max={1440} required defaultValue={item.duration} onChange={e=>change(c=>update(c,"duration",Number(e.target.value)))}/></label></>}
 return <form onSubmit={save}><fieldset className="config-fieldset stack" disabled={wait}><section className="panel"><h3>Foto da barbearia</h3><PhotoPicker value={cfg} shop={shop.id} onChange={value=>{C(value);M("");}} onReading={setPhotoReading}/></section><section className="panel"><h3>Avaliações</h3><label className="check-label"><input type="checkbox" checked={cfg.showRating===true} onChange={e=>change(c=>c.showRating=e.target.checked)}/>Exibir média das avaliações na lista de barbearias</label><p>Os clientes continuam podendo avaliar. A média só aparece quando esta caixa está ativada.</p></section><section className="panel"><h3>Expediente semanal</h3><p>Defina os dias e os horários de atendimento.</p>{weeks.map((w,i)=><div className="hours-row" key={w}><label className="check-label"><input type="checkbox" checked={!!cfg.hours[i]} onChange={e=>change(c=>c.hours[i]=e.target.checked?[540,1080]:null)}/>{w}</label>{cfg.hours[i]?<><input aria-label={"Abertura "+w} type="time" required value={hm(cfg.hours[i][0])} onChange={e=>change(c=>c.hours[i][0]=time(e.target.value))}/><span>até</span><input aria-label={"Encerramento "+w} type="time" required value={hm(cfg.hours[i][1])} onChange={e=>change(c=>c.hours[i][1]=time(e.target.value))}/></>:<small>Fechada</small>}</div>)}</section>
 <CatalogEditor cfg={cfg} shop={shop} change={change} pair={pair} onReading={setReading}/>
 <section className="panel"><h3>Outro e complementos</h3>{[["other","Outro"],["beard","Barba"],["brow","Sobrancelha"]].map(([key,name])=><div className="edit-row" key={key}><b>{name}</b>{pair(cfg[key],(c,k,v)=>c[key][k]=v,key!=="other")}</div>)}</section><ErrorBox error={err}/>{msg&&<p role="status" className="notice">{msg}</p>}<button className="button" disabled={wait||reading||photoReading}>{wait?"Salvando…":"Salvar configurações"}<Check size={16}/></button></fieldset></form>
}
function Stats({rows,cfg}){
 const [from,F]=useState(addDays(today(),-7)),[to,T]=useState(addDays(today(),7));
 const valid=from&&to&&from<=to&&to<=addDays(from,365);
 const m=valid?metrics(rows,cfg,from,to):null;
 return <div className="stack"><div className="panel"><h3>Indicadores da barbearia</h3><div className="date-range"><label>De<input type="date" value={from} onChange={e=>F(e.target.value)}/></label><label>Até<input type="date" value={to} onChange={e=>T(e.target.value)}/></label></div></div>{!m?<p className="alert">Escolha um período de até 366 dias.</p>:<><div className="kpis">{[["Agendamentos",m.all],["Cortes realizados",m.completed],["Faturamento",money(m.revenue)],["Receita prevista",money(m.forecast)],["Ticket médio",money(m.ticket)],["Ocupação da agenda",m.occupancy.toFixed(1).replace(".",",")+"%"]].map(([k,v])=><div className="panel" key={k}><small>{k}</small><h3>{v}</h3></div>)}</div><section className="panel"><h3>Cortes mais realizados</h3>{Object.entries(m.cuts).sort((a,b)=>b[1]-a[1]).map(([cut,n])=><div className="chartrow" key={cut}><span>{cut}</span><div><i style={{width:100*n/Math.max(...Object.values(m.cuts))+"%"}}/></div><b>{n}</b></div>)}{!m.completed&&<p>Nenhum corte concluído neste período.</p>}</section><section className="panel"><h3>Movimento por data</h3><p>Mais reservas: {m.peakBookings?dateLabel(m.peakBookings):"—"} · Mais cortes: {m.peakCuts?dateLabel(m.peakCuts):"—"}</p><div className="table-scroll"><table><thead><tr><th>Data</th><th>Reservas não canceladas</th><th>Cortes realizados</th></tr></thead><tbody>{Object.entries(m.traffic).map(([d,a])=><tr key={d}><td>{dateLabel(d,{day:"2-digit",month:"2-digit"})}</td><td>{a.reserved}</td><td>{a.done}</td></tr>)}</tbody></table></div></section></>}</div>
}
function openDetails(node){
 if(node){node.showModal();return ()=>node.close();}
}
export default function Admin({shop}){
 const [data,D]=useState(null),[err,E]=useState(""),[tab,T]=useState("Agenda"),[day,Day]=useState(today()),[detail,Detail]=useState(null),[link,L]=useState(""),[copied,C]=useState(false),[wait,W]=useState(false);
 const [now,setNow]=useState(Date.now);
 const fetchData=useCallback(()=>api("admin?shop="+shop.id).then(data=>{D(data);setNow(Date.now());}),[shop.id]);
 useEffect(()=>{fetchData().catch(e=>E(e.message));const id=setInterval(()=>{if(!document.hidden&&tab==="Agenda")fetchData().catch(()=>{})},15000);return()=>clearInterval(id)},[fetchData,tab]);
 const [filter,Filter]=useState("");
 const isManager=data?.me.role!=="barber",allRows=data?.rows||[],rows=allRows.filter(r=>!filter||r.barber===filter),next=rows.find(r=>r.status==="Confirmado"&&startsAt(r.date,r.start+r.duration)>now),current=rows.find(r=>r.id===detail);
 async function setStatus(s){W(true);E("");try{await api("status",{shop:shop.id,id:detail,status:s});await fetchData();Detail(null)}catch(e){E(e.message)}finally{W(false)}}
 const show=d=>{Day(d);Detail(null)};
 return <><a className="back" href="#/barbearias"><ChevronLeft size={16}/>Barbearias</a><div className="admin-head"><Title eyebrow="PAINEL DO BARBEIRO" title={shop.name}/><button className="outline" onClick={()=>L(location.origin+location.pathname+"#/b/"+shop.id)}><LinkIcon size={16}/>Gerar link de agendamento</button></div>{link&&<div className="share"><input aria-label="Link de agendamento" readOnly value={link} onFocus={e=>e.target.select()}/><button className="outline" onClick={async()=>{try{await navigator.clipboard.writeText(link);C(true)}catch{E("Selecione o link e copie-o manualmente.")}}}>{copied?<Check size={15}/>:<Copy size={15}/>} {copied?"Copiado":"Copiar link"}</button></div>}<div className="tabs">{[[CalendarDays,"Agenda"],...(isManager?[[ChartColumn,"Indicadores"],[Settings2,"Configurações"],[Scissors,"Equipe"]]:[]),[Settings2,"Meu perfil"]].map(([Icon,t])=><button key={t} className={tab===t?"active":""} onClick={()=>{T(t);E("");Detail(null)}}><Icon size={16}/>{t}</button>)}</div><ErrorBox error={err}/>
 {!data?"Carregando…":tab==="Meu perfil"?<BarberProfile shop={shop} me={data.me} refresh={fetchData}/>:tab==="Equipe"?<Team shop={shop} me={data.me} barbers={data.barbers} refresh={fetchData}/>:tab==="Configurações"?<Config initial={data.config} version={data.version} shop={shop} refresh={fetchData}/>:tab==="Indicadores"?<Stats rows={allRows} cfg={{...data.config,barberCount:data.barbers.filter(b=>b.active).length}}/>:<>{isManager&&<label>Filtrar por barbeiro<select value={filter} onChange={e=>{Filter(e.target.value);Detail(null);}}><option value="">Toda a equipe</option>{data.barbers.map(b=><option value={b.id} key={b.id}>{b.name}{b.active?"":" (inativo)"}</option>)}</select></label>}<section className="next-client"><div className="overline light"><span/>PRÓXIMO CLIENTE</div><h2>{next?next.client:"Agenda livre"}</h2><p>{next?dateLabel(next.date)+" · "+hm(next.start)+"–"+hm(next.start+next.duration)+" · "+next.barberName+" · "+next.cut+" · "+extras(next):"Os novos agendamentos aparecerão aqui."}</p>{next&&<button className="text-link" onClick={()=>Detail(next.id)}>Ver atendimento <ArrowUpRight size={15}/></button>}</section>
 <div className="booking-layout"><section className="panel"><h3>Agenda {day===today()?"de hoje":"do dia"}</h3><p>{dateLabel(day,{dateStyle:"full"})}</p>{rows.filter(r=>r.date===day).map(r=><button className="row visit" key={r.id} onClick={()=>Detail(r.id)}><b>{hm(r.start)}</b><span><b>{r.client}</b><small>{r.barberName} · {r.cut} · {r.duration} min</small></span><span className="tag">{r.status}</span><ChevronRight size={14}/></button>)}{!rows.some(r=>r.date===day)&&<p>Nenhum agendamento para esta data.</p>}</section><aside className="panel receipt"><h3>Consultar data</h3><Calendar selected={day} onDate={show}/></aside></div>
 {current&&<dialog ref={openDetails} aria-label="Detalhes da reserva" onCancel={()=>Detail(null)} className="modal"><div className="panel"><div className="card-name"><small>DETALHES DA RESERVA</small><button className="outline" onClick={()=>Detail(null)}>Fechar</button></div><h2>{current.client}</h2><span className="tag">{current.status}</span>{[["Barbeiro",current.barberName],["Atendimento",dateLabel(current.date)+" · "+hm(current.start)+"–"+hm(current.start+current.duration)],["Corte",current.cut],["Complementos",extras(current)],["Duração",current.duration+" min"],["Valor",money(current.price)],...(current.description?[["Descrição",current.description]]:[])].map(([k,v])=><div className="detail" key={k}><span>{k}</span><b>{v}</b></div>)}{current.photo&&<img className="reference" src={"/api/photo?id="+encodeURIComponent(current.id)} alt="Foto de referência do cliente"/>}<ErrorBox error={err}/>{current.status==="Confirmado"&&<div className="action-row">{["Concluído","Cancelado","Não compareceu"].map((s,i)=><button key={s} disabled={wait||(s!=="Cancelado"&&startsAt(current.date,current.start)>now)} className={i?"outline":"button"} onClick={()=>setStatus(s)}>{["Concluir atendimento","Cancelar reserva","Não compareceu"][i]}</button>)}</div>}</div></dialog>}</>}</>
}

