"use client";
import React,{useState} from "react";
import {api,ErrorBox} from "./ui";
import PhotoPicker from "./photo-picker";
import {profileImage} from "../lib/photos";

export function BarberProfile({shop,me,refresh}){
 const [profile,P]=useState({...me,photoPreset:me.photoPreset||"avatar0"}),[wait,W]=useState(false),[reading,R]=useState(false),[err,E]=useState(""),[msg,M]=useState("");
 async function save(e){e.preventDefault();W(true);E("");M("");try{const result=await api("profile",{shop:shop.id,name:profile.name,photoPreset:profile.photoPreset,photo:profile.draftPhoto,removePhoto:!profile.photoKey});await refresh();P(result.profile);M("Seu perfil foi salvo. A foto já está disponível para os clientes.");}catch(e){E(e.message);}finally{W(false);}}
 return <form className="panel" onSubmit={save}><fieldset className="config-fieldset" disabled={wait}><h3>Meu perfil de barbeiro</h3><label>Nome exibido para o cliente<input required maxLength={100} value={profile.name} onChange={e=>P({...profile,name:e.target.value})}/></label><PhotoPicker kind="barber" shop={shop.id} value={profile} onChange={P} onReading={R}/><ErrorBox error={err}/>{msg&&<p className="notice" role="status">{msg}</p>}<button className="button" disabled={wait||reading}>{wait?"Salvando…":"Salvar meu perfil"}</button></fieldset></form>;
}
export default function Team({shop,barbers,me,refresh}){
 const [wait,W]=useState(false),[err,E]=useState(""),[msg,M]=useState("");
 async function submit(e){e.preventDefault();const form=e.currentTarget;W(true);E("");M("");try{await api("team",{shop:shop.id,action:"add",...Object.fromEntries(new FormData(form))});form.reset();await refresh();M("Barbeiro cadastrado. Ele já pode entrar com o e-mail e a senha definidos e escolher sua foto.");}catch(e){E(e.message);}finally{W(false);}}
 async function toggle(barber){W(true);E("");M("");try{await api("team",{shop:shop.id,action:"active",id:barber.id,active:!barber.active});await refresh();M(barber.active?"Barbeiro desativado.":"Barbeiro ativado.");}catch(e){E(e.message);}finally{W(false);}}
 const count=barbers.filter(b=>b.active).length;
 return <div className="stack"><section className="panel"><h3>Equipe da barbearia</h3><p>{count} {count===1?"barbeiro ativo":"barbeiros ativos"}. Adicione ou desative profissionais para definir o tamanho da equipe. Cada profissional tem sua própria agenda.</p><div className="team-list">{barbers.map(b=><div className="row" key={b.id}><img className="barber-avatar" src={profileImage(b,"barber",shop.id)} alt={b.name}/><span><b>{b.name}{b.id===me.id?" (você)":""}</b><small>{b.email} · {b.active?"Ativo":"Inativo"}{b.role!=="barber"?" · Responsável":""}</small></span>{b.role==="barber"&&<button type="button" className="outline" disabled={wait} onClick={()=>toggle(b)}>{b.active?"Desativar":"Ativar"}</button>}</div>)}</div><ErrorBox error={err}/>{msg&&<p role="status" className="notice">{msg}</p>}</section><form className="panel" onSubmit={submit}><fieldset className="config-fieldset" disabled={wait}><h3>Adicionar barbeiro</h3><p>Cadastre uma conta para cada profissional. Compartilhe os dados de acesso com ele.</p><label>Nome do barbeiro<input name="name" required maxLength={100}/></label><label>E-mail da conta<input name="email" type="email" autoComplete="off" required maxLength={254}/></label><label>Senha de acesso<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={256} required/></label><button className="button">{wait?"Salvando…":"Adicionar barbeiro"}</button></fieldset></form></div>;
}
