"use client";
import React,{useState} from "react";
import {Plus,Trash2,Camera} from "lucide-react";
import {presets,cutImage} from "../lib/model";
import {ErrorBox} from "./ui";

export async function preparePhoto(file){
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>12*1024*1024)
  throw new Error("Escolha uma foto JPG, PNG ou WebP de até 12 MB.");
 const bitmap=await createImageBitmap(file);
 try {
  const scale=Math.min(1,900/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  return canvas.toDataURL("image/jpeg",0.84);
 } finally {bitmap.close();}
}

export default function CatalogEditor({cfg,shop,change,pair,onReading}){
 const [preset,setPreset]=useState(""),[error,setError]=useState("");
 const [reading,setReading]=useState(false);
 async function selectPhoto(e,id){
  const file=e.target.files[0];if(!file)return;
  e.target.value="";setError("");setReading(true);onReading(true);
  try{
   const photo=await preparePhoto(file);
   change(c=>{const cut=c.cuts.find(c=>c.id===id);if(cut)cut.draftPhoto=photo;});
  } catch(e){setError(e.message||"Não foi possível ler esta foto.");}
  finally{setReading(false);onReading(false);}
 }
 function add(){
  const item=presets.find(c=>c.name===preset);
  change(c=>c.cuts.push({id:crypto.randomUUID(),name:item?.name||"",price:item?.price||0,duration:item?.duration||30}));
  setPreset("");
 }
 return <section className="panel"><h3>Catálogo de cortes</h3><p>Escolha um corte da lista ou cadastre o seu. A foto aparece para o cliente ao selecionar o corte.</p>
 {cfg.cuts.map((cut,i)=>{
  const sample=cut.draftPhoto||cutImage(cut,shop.id);
  return <div className="catalog-item" key={cut.id}><div className="edit-row"><label>Nome do corte<input required maxLength={100} value={cut.name} onChange={e=>{const name=e.target.value;change(c=>c.cuts[i].name=name);}}/></label>
   {pair(cut,(c,k,v)=>c.cuts[i][k]=v)}
   <button type="button" className="icon-btn" aria-label={"Remover "+cut.name} onClick={()=>change(c=>c.cuts.splice(i,1))}><Trash2 size={16}/></button></div>
   <div className="catalog-photo">{sample?<img src={sample} alt={"Referência de "+cut.name}/>:<div className="photo-placeholder"><Camera size={22}/></div>}
   <label>Foto de referência {cut.name&&"· "+cut.name}<input type="file" disabled={reading} accept="image/jpeg,image/webp,image/png" onChange={e=>selectPhoto(e,cut.id)}/></label></div></div>;
 })}
 <ErrorBox error={error}/>{reading&&<p role="status">Preparando a foto…</p>}
 <div className="catalog-add"><label>Corte para adicionar<select value={preset} onChange={e=>setPreset(e.target.value)}><option value="">Corte personalizado</option>{presets.filter(p=>!cfg.cuts.some(c=>c.name.toLowerCase()===p.name.toLowerCase())).map(p=><option key={p.name}>{p.name}</option>)}</select></label><button type="button" className="outline" onClick={add}><Plus size={16}/>Adicionar corte</button></div>
 </section>;
}
