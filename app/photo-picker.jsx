"use client";
import React,{useState} from "react";
import {Check} from "lucide-react";
import {shopPhotos,barberPhotos,profileImage} from "../lib/photos";
import {preparePhoto} from "./catalog-editor";
import {ErrorBox} from "./ui";

export default function PhotoPicker({value,onChange,kind="shop",shop="",onReading=()=>{}}){
 const [reading,R]=useState(false),[error,E]=useState("");
 const presets=kind==="shop"?shopPhotos:barberPhotos;
 const selected=!value.photoKey&&!value.draftPhoto?(value.photoPreset||presets[0].id):null;
 async function upload(e){
  const file=e.target.files[0];e.target.value="";if(!file)return;
  R(true);onReading(true);E("");
  try{onChange({...value,draftPhoto:await preparePhoto(file)});}catch(e){E(e.message||"Não foi possível ler a foto.");}finally{R(false);onReading(false);}
 }
 return <div className={"photo-picker "+kind}>
  <img className="profile-preview" src={profileImage(value,kind,shop)} alt={kind==="shop"?"Prévia da foto da barbearia":"Prévia da sua foto"}/>
  <p>{kind==="shop"?"Escolha uma foto padrão ou envie uma foto da sua barbearia.":"Escolha um avatar ou envie sua foto. Ela aparecerá para o cliente escolher o barbeiro."}</p>
  <div className="photo-options" role="group" aria-label={kind==="shop"?"Fotos padrão da barbearia":"Avatares padrão"}>{presets.map(p=><button type="button" key={p.id} disabled={reading} aria-pressed={selected===p.id} className={selected===p.id?"selected":""} onClick={()=>{E("");onChange({...value,photoPreset:p.id,photoKey:null,draftPhoto:null});}}><img src={p.src} alt={p.name}/><span>{p.name}{selected===p.id&&<Check size={14}/>}</span></button>)}</div>
  {kind==="shop"&&<details className="photo-credits"><summary>Créditos das fotos padrão</summary>{shopPhotos.map(p=><a key={p.id} href={p.source} target="_blank" rel="noreferrer">{p.name} · {p.author} / Unsplash</a>)}</details>}
  <label>Enviar foto própria<input type="file" accept="image/jpeg,image/png,image/webp" disabled={reading} onChange={upload}/></label><small>JPG, PNG ou WebP · até 12 MB. A foto será ajustada automaticamente.</small>
  {reading&&<p role="status">Preparando foto…</p>}<ErrorBox error={error}/>
 </div>;
}
