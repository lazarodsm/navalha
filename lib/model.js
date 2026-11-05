export const shops = [
 {id:"oficina",name:"Barbearia Oficina",area:"Vila Madalena",city:"São Paulo, SP",tag:"Clássica",blurb:"Cortes clássicos, toalha quente e a tradição da navalha.",art:"cadeira",since:"2014"},
 {id:"estudio",name:"Estúdio 011",area:"Pinheiros",city:"São Paulo, SP",tag:"Contemporânea",blurb:"Degradês precisos e estilo urbano no coração de Pinheiros.",art:"maquina",since:"2019"}
];
export const weeks=["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
export function initialConfig(id){
 const classic=id==="oficina";
 const cuts=(classic?[["Corte clássico",5500,30],["Degradê",6500,45],["Corte na tesoura",7000,45]]:[["Fade navalhado",7500,45],["Buzz cut",4500,30],["Corte texturizado",8500,60]]).map(([name,price,duration],i)=>({id:"c"+i,name,price,duration}));
 return {hours:weeks.map((_,i)=>(classic?i>0:i>=2)?(classic?[540,i===6?960:1140]:[600,i===6?1080:1200]):null),cuts,other:{name:"Outro",price:6000,duration:45},beard:{price:2500,duration:15},brow:{price:1000,duration:5}};
}
export function normalized(value) {
 return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
export const presets = [
 {name:"Corte clássico", file:"classico", price:5500, duration:30},
 {name:"Degradê", file:"degrade", price:6500, duration:45},
 {name:"Corte na tesoura", file:"tesoura", price:7000, duration:45},
 {name:"Fade navalhado", file:"fade", price:7500, duration:45},
 {name:"Buzz cut", file:"buzz", price:4500, duration:30},
 {name:"Corte texturizado", file:"texturizado", price:8500, duration:60}
];
export function cutImage(cut,shop) {
 if (!cut) return "";
 if (cut.photoKey) return "/api/catalog-photo?" + new URLSearchParams({shop, id:cut.photoKey});
 const preset=presets.find(item=>normalized(item.name)===normalized(cut.name));
 return preset ? "/cortes/"+preset.file+".jpg" : "";
}
export function canReview(row,now=Date.now()) {
 return row.status==="Concluído" && !row.rating && startsAt(row.date,row.start)<=now;
}
export const money=c=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(c/100);
export const hm=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
export const localDate=d=>new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
export const today=()=>localDate(new Date());
export const dayDate=d=>new Date(d+"T12:00:00-03:00");
export const addDays=(d,n)=>localDate(new Date(dayDate(d).getTime()+n*86400000));
export const weekday=d=>dayDate(d).getUTCDay();
export const dateLabel=(d,options={day:"numeric",month:"long"})=>dayDate(d).toLocaleDateString("pt-BR",{...options,timeZone:"America/Sao_Paulo"});
export const startsAt=(date,start)=>Date.parse(date+"T"+hm(start)+":00-03:00");
export function validDate(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const parsed=new Date(value+"T00:00:00Z");
 return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
}
export const isDemoClient=id=>/^demo[0-3]$/.test(id);
export function service(cfg,cut,beard,brow){
 const item=cut==="other"?cfg.other:cfg.cuts.find(c=>c.id===cut);
 if(!item)return null;
 return {name:item.name,price:item.price+(beard?cfg.beard.price:0)+(brow?cfg.brow.price:0),duration:item.duration+(beard?cfg.beard.duration:0)+(brow?cfg.brow.duration:0)};
}
export function slots(cfg,day,busy,duration){
 const hours=cfg.hours[weekday(day)]; if(!hours)return [];
 const items=[];
 for(let t=hours[0];t<hours[1];t+=15){
   const available=t+duration<=hours[1]&&startsAt(day,t)>Date.now()&&!busy.some(b=>b.date===day&&b.start<t+duration&&b.start+b.duration>t);
   items.push({t,available});
 }return items;
}

