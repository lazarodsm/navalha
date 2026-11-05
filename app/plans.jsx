"use client";
import { useState } from "react";
import { plans, cycles, total, reais } from "../lib/plans";

export default function Plans({result}) {
  const [cycleKey, cycleSelect] = useState("yearly");
  const [index, selectPlan] = useState(0);
  const [method, selectMethod] = useState("card");
  const [pending, busy] = useState(false);
  const [error, fail] = useState("");
  const cycle = cycles[cycleKey];
  async function checkout() {
    busy(true);
    fail("");
    try {
      const response = await fetch("/api/plan-checkout", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({index, cycleKey, method}) });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || "Tente novamente em instantes.");
      window.location.assign(data.url);
    } catch (err) { fail(err.message); busy(false); }
  }
  return <section className="pricing">
    <div className="hero"><div className="hero-copy"><div className="overline light">SR. NAVALHA</div><h1>Planos para a<br/><i>sua barbearia.</i></h1><p>Escolha pelo tamanho da equipe e economize 30% no anual.</p></div><img className="razor" src="/art/navalha.svg" alt=""/></div>
    {result && <p role="status" className="notice">{result === "retorno" ? "Você voltou do checkout. Consulte o status do pagamento na Stripe." : "Checkout cancelado. Você pode escolher outro plano."}</p>}
    <fieldset disabled={pending}><legend>Período de cobrança</legend><div className="plan-options">{Object.entries(cycles).map(([key,c])=><button key={key} aria-pressed={key===cycleKey} onClick={()=>cycleSelect(key)}>{c.label} {c.discount>0&&<strong>{c.discount}% de desconto</strong>}</button>)}</div></fieldset>
    <fieldset disabled={pending}><legend>Tamanho da equipe</legend><div className="plan-grid">{plans.map((p,i)=><button key={p.name} aria-pressed={index===i} onClick={()=>selectPlan(i)}><b>{p.name}</b><span>{reais(total(p,cycle))}</span><small>por {cycle.months===1?"mês":cycle.months===6?"semestre":"ano"}</small>{cycle.discount>0&&<em>Economize {reais(p.monthly*cycle.months-total(p,cycle))} no período</em>}</button>)}</div></fieldset>
    <fieldset disabled={pending}><legend>Forma de pagamento</legend><div className="plan-options">{[["card","Cartão"],["pix","Pix"]].map(([k,label])=><button key={k} aria-pressed={method===k} onClick={()=>selectMethod(k)}>{label}</button>)}</div><p>{method==="card"?"Renovação automática a cada período.":"Pagamento único pelo período escolhido. Para renovar, faça um novo Pix."}</p></fieldset>
    <div className="plan-summary"><div><b>{plans[index].name} · {cycle.label}</b><p>Total por período: {reais(total(plans[index],cycle))}</p></div><button disabled={pending} className="button" onClick={checkout}>{pending?"Abrindo…":"Continuar com "+(method==="card"?"cartão":"Pix")}</button></div>
    {error&&<p role="alert" className="alert">{error}</p>}
  </section>;
}
