import { useCurrentFrame } from "remotion";
import type { Overlay } from "./customization";
import { COLORS, serif } from "./theme";
export function StoryOverlays({ items }: {items: Overlay[]}) {
  const frame = useCurrentFrame();
  return <>{items.map((o,i) => {
    if (frame < Math.round(o.start*30) || frame >= Math.round(o.end*30)) return null;
    return <div key={i} style={{position:"absolute", left:o.x??960, top:o.y??380,
      transform:"translate(-50%,-50%)", maxWidth: Math.max(80,2*Math.min(o.x??960,1920-(o.x??960))-32),
      padding:o.type==="text"?"0":"12px 26px", borderRadius:o.type==="badge"?40:12,
      background:o.background??(o.type==="text"?"transparent":"#000b"),
      fontFamily:serif, fontSize:o.size??(o.type==="number"?84:48), fontWeight:900,
      color:o.color??COLORS.subtitleHot, textShadow:"0 3px 10px #000", textAlign:"center",
      overflowWrap:"anywhere", boxSizing:"border-box"}}>
      {o.text}
      {o.type==="bar" && <div style={{height:18,marginTop:12,width:300,maxWidth:"100%",background:"#fff3",borderRadius:12,overflow:"hidden"}}><div style={{width:(o.value??0)+"%",background:o.color??COLORS.subtitleHot,height:"100%"}} /></div>}
    </div>
  })}</>
}
