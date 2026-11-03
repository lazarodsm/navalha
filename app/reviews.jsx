"use client";
import React,{useState} from "react";
import {Star} from "lucide-react";
import {shops,dateLabel,hm,canReview} from "../lib/model";
import {api,ErrorBox} from "./ui";
export default function Reviews({rows,saved}){
 const pending=rows.filter(row=>canReview(row));
 const [booking,setBooking]=useState(""),[stars,setStars]=useState(0);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const selected=pending.find(row=>row.id===booking)||pending[0];
 const label=row=>shops.find(s=>s.id===row.shop)?.name+" · "+row.cut+" · "+dateLabel(row.date,{dateStyle:"short"})+" às "+hm(row.start);
 async function submit(){
  if(!stars||!selected)return;
  setBusy(true);setError("");setMessage("");
  try {
   const result=await api("review",{id:selected.id,rating:stars});
   saved(selected.id,result.rating);setStars(0);setBooking("");
   setMessage("Sua avaliação foi registrada. Obrigado!");
  } catch(e){setError(e.message);} finally{setBusy(false);}
 }
 return <>{message&&<p className="notice" role="status">{message}</p>}
 {selected&&<section className="panel pending-reviews"><div className="overline"><span/>AVALIAÇÃO PENDENTE · {pending.length}</div><h3>Como foi o seu corte?</h3>
 {pending.length===1?<p>{label(selected)}</p>:<label>Atendimento para avaliar<select disabled={busy} value={selected.id} onChange={e=>{setBooking(e.target.value);setStars(0);setError("");setMessage("");}}>{pending.map(row=><option key={row.id} value={row.id}>{label(row)}</option>)}</select></label>}
 <fieldset className="rating-picker" disabled={busy}><legend>Sua nota</legend>{[1,2,3,4,5].map(n=><label key={n} title={n+" de 5 estrelas"}><input type="radio" name="rating" aria-label={n+(n===1?" estrela":" estrelas")} checked={stars===n} onChange={()=>setStars(n)}/><Star size={27} fill={n<=stars?"currentColor":"none"}/></label>)}<small aria-live="polite">{stars?stars+" de 5":"Escolha de 1 a 5 estrelas"}</small></fieldset>
 <ErrorBox error={error}/><button className="button" disabled={busy||!stars} onClick={submit}>{busy?"Enviando…":"Enviar avaliação"}</button></section>}</>;
}
