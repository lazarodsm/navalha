import {weekday,addDays,startsAt,validDate} from "./model.js";
export function metrics(rows,cfg,from,to){
 const inRange=rows.filter(r=>r.date>=from&&r.date<=to&&validDate(r.date));
 const done=inRange.filter(r=>r.status==="Concluído"),traffic={},cuts={};
 let capacity=0,minutes=0;
 for(let d=from;d<=to;d=addDays(d,1)){
  const h=cfg.hours[weekday(d)];if(h)capacity+=(h[1]-h[0])*(cfg.barberCount||1);traffic[d]={reserved:0,done:0};
 }
 let forecast=0,revenue=0;
 for(const r of inRange){
  if(r.status!=="Cancelado")traffic[r.date].reserved++;
  if(r.status==="Concluído"){traffic[r.date].done++;cuts[r.cut]=(cuts[r.cut]||0)+1;revenue+=r.price;}
  if(r.status==="Confirmado"&&startsAt(r.date,r.start)>Date.now())forecast+=r.price;
  if(["Concluído","Confirmado"].includes(r.status)){
   const h=cfg.hours[weekday(r.date)];if(h)minutes+=Math.max(0,Math.min(h[1],r.start+r.duration)-Math.max(h[0],r.start));
  }
 }
 const peak=k=>Object.entries(traffic).filter(([,a])=>a[k]>0).sort((a,b)=>b[1][k]-a[1][k])[0]?.[0];
 return {all:inRange.length,completed:done.length,revenue,forecast,ticket:done.length?revenue/done.length:0,occupancy:capacity?100*minutes/capacity:0,traffic,cuts,peakBookings:peak("reserved"),peakCuts:peak("done")};
}

