import React from "react";
type Status = "blocked" | "working" | "idle" | "unverified";
const cfg: Record<Status,{anim:string;glow:string;badge:string;label:string}> = {
  blocked:{anim:"board-shake .5s infinite",glow:"0 0 24px rgba(220,38,38,.55)",badge:"💦",label:"卡点中"},
  working:{anim:"board-bob .6s infinite",glow:"0 0 24px rgba(37,99,235,.5)",badge:"⌨️",label:"进行中"},
  idle:{anim:"board-sway 2.4s ease-in-out infinite",glow:"0 0 24px rgba(22,163,74,.45)",badge:"☕",label:"空闲"},
  unverified:{anim:"board-look 1.8s ease-in-out infinite",glow:"0 0 24px rgba(107,114,128,.5)",badge:"❓",label:"待核实"},
};
export function SpecialistAvatar({name,status,emoji="🧑‍💼"}:{name:string;status:Status;emoji?:string}){
  const c=cfg[status];
  return (<div style={{textAlign:"center",perspective:600}}>
    <style>{`@keyframes board-shake{0%,100%{transform:rotate(-3deg) translateY(0)}50%{transform:rotate(3deg) translateY(-4px)}}
    @keyframes board-bob{0%,100%{transform:translateY(0) rotateX(0)}50%{transform:translateY(-6px) rotateX(8deg)}}
    @keyframes board-sway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}
    @keyframes board-look{0%,100%{transform:rotateY(-18deg)}50%{transform:rotateY(18deg)}}`}</style>
    <div aria-label={`${name} ${c.label}`} style={{width:84,height:84,margin:"0 auto",borderRadius:"50%",
      background:"radial-gradient(circle at 32% 28%,#fff7e6,#f3c98b 55%,#b7791f)",boxShadow:c.glow+", inset -10px -12px 24px rgba(0,0,0,.25)",
      display:"grid",placeItems:"center",fontSize:44,animation:c.anim,transformStyle:"preserve-3d"}}>{emoji}</div>
    <div style={{marginTop:6,fontWeight:700}}>{name} {c.badge}</div>
    <div style={{fontSize:12,opacity:.75}}>{c.label}</div></div>);
}
export const sortByUrgency=(a:any,b:any)=>{const w:any={blocked:0,working:1,unverified:2,idle:3};return w[a.status]-w[b.status];};
export const fmtTime=(iso:string)=>new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(iso));
export const fresh=(iso:string)=>{const m=Math.round((Date.now()-+new Date(iso))/60000);return m<60?`${m}分钟前`:`${Math.floor(m/60)}小时前`;};
