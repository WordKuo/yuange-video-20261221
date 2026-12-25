import React,{useState} from "react";
type S="working"|"idle"|"need"|"error";
const ring:Record<S,string>={working:"#22c55e",idle:"#94a3b8",need:"#f97316",error:"#ef4444"};
const label:Record<S,string>={working:"工作中",idle:"空闲",need:"需要你",error:"出错"};
export function CyberOffice({people}:{people:{name:string;animal:string;status:S;task:string}[]}){
 const [rot,setRot]=useState({x:55,z:-45});const [scale,setScale]=useState(1);const [sel,setSel]=useState<any>(null);
 const drag=(e:any)=>{if(e.buttons)setRot(r=>({x:Math.max(20,Math.min(75,r.x-e.movementY/3)),z:r.z+e.movementX/3}))};
 return <div>
  <style>{`@keyframes type{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}@keyframes pulse{0%,100%{opacity:.55}50%{opacity:1}}`}</style>
  <div style={{display:"flex",gap:8}}><button onClick={()=>{setRot({x:55,z:-45});setScale(1)}}>全景</button>
  <button onClick={()=>setRot({x:70,z:0})}>老板视角</button>
  <button onClick={()=>people.forEach((p,i)=>setTimeout(()=>setSel(p),i*900))}>巡视一圈</button></div>
  <div onMouseMove={drag} onWheel={e=>setScale(s=>Math.max(.5,Math.min(2,s-e.deltaY/1000)))}
   style={{height:520,overflow:"hidden",cursor:"grab",background:"linear-gradient(#0f172a,#1e293b)"}}>
   <div style={{display:"grid",gridTemplateColumns:"repeat(3,150px)",gap:28,justifyContent:"center",paddingTop:90,
    transform:`scale(${scale}) rotateX(${rot.x}deg) rotateZ(${rot.z}deg)`,transformStyle:"preserve-3d",transition:"transform .3s"}}>
    {people.map(p=><button key={p.name} onClick={()=>setSel(p)} style={{background:"#334155",borderRadius:16,padding:14,color:"#fff",
      border:`4px solid ${ring[p.status]}`,boxShadow:`0 0 22px ${ring[p.status]}`,animation:"pulse 1.6s infinite"}}>
      <div style={{fontSize:52,animation:p.status==="working"?"type .5s infinite":"none"}}>{p.animal}</div>
      <div>💻</div><b>{p.name}</b><div style={{color:ring[p.status]}}>{label[p.status]}</div></button>)}
   </div></div>
  <div style={{display:"flex",gap:16}}>{(Object.keys(label) as S[]).map(s=><span key={s} style={{color:ring[s]}}>{label[s]} {people.filter(p=>p.status===s).length}</span>)}</div>
  {sel&&<aside><h3>{sel.animal} {sel.name} · {label[sel.status]}</h3><p>{sel.task}</p><button onClick={()=>setSel(null)}>关闭</button></aside>}
 </div>;
}
