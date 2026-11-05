import { cycles, plans, total } from "../lib/plans";

export async function planCheckout(request: Request, secret?: string) {
  const error = (message: string, status: number) => Response.json({error: message}, {status});
  if (request.method !== "POST") return error("Use POST.", 405);
  const origin = new URL(request.url).origin;
  if (request.headers.get("origin") !== origin) return error("Origem inválida.", 403);
  const data = await request.json().catch(() => null) as {index:number;cycleKey:keyof typeof cycles;method:string} | null;
  if (!data || !Number.isInteger(data.index) || !plans[data.index] || !Object.hasOwn(cycles,data.cycleKey) || !["card","pix"].includes(data.method))
    return error("Confira o plano e a forma de pagamento.",400);
  if (!secret || !/^(sk|rk)_test_/.test(secret)) return error("O checkout de teste ainda está em configuração.",503);
  const plan = plans[data.index], cycle = cycles[data.cycleKey];
  const card = data.method === "card";
  const fields = new URLSearchParams({
    mode: card ? "subscription" : "payment",
    "payment_method_types[0]":data.method,
    "line_items[0][quantity]":"1",
    success_url:origin+"/#/?checkout=retorno",
    cancel_url:origin+"/#/?checkout=cancelado",
  });
  if (card) fields.set("line_items[0][price]",plan.ids[data.cycleKey]);
  else {
    fields.set("line_items[0][price_data][currency]","brl");
    fields.set("line_items[0][price_data][unit_amount]",String(total(plan,cycle)));
    fields.set("line_items[0][price_data][product_data][name]","SR. Navalha – "+plan.name+" · "+cycle.label);
  }
  try {
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{Authorization:"Bearer "+secret},body:fields});
    const session = await res.json() as {url?:string};
    if (res.ok && session.url) return Response.json({url:session.url});
  } catch { /* A retry starts a new checkout. */ }
  return error("Não foi possível abrir o checkout com essa forma de pagamento. Tente novamente.",502);
}
