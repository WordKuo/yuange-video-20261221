const assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(__dirname,"..");
require("node:child_process").execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"src/cognition/JsonStory.tsx","--target","es2022","--module","commonjs","--jsx","react-jsx","--skipLibCheck","--esModuleInterop","--outDir","out/visual-test"],{cwd:root,stdio:"inherit"});
const requireFrom=require("node:module").createRequire(path.join(root,"package.json"));
const React=requireFrom("react"),{renderToStaticMarkup}=requireFrom("react-dom/server");
const Module=require("node:module"),load=Module._load; let frame=0;
const h=React.createElement;
const fill=({children,style})=>h("div",{style},children);
const media=({src,style})=>h("img",{src,style});
Module._load=function(id,...args){if(id==="remotion")return {AbsoluteFill:fill,Img:media,OffthreadVideo:media,Sequence:({children})=>children,Freeze:({children})=>children,Loop:({children})=>children,Audio:()=>null,staticFile:x=>x,useCurrentFrame:()=>frame,useVideoConfig:()=>({fps:30,width:1920,height:1080}),delayRender:()=>1,continueRender(){},cancelRender(){}};return load.call(this,id,...args);};
const {ShotLayer,JsonStory}=require(path.join(root,"out/visual-test/JsonStory.js"));
const {CenterSubtitle}=require(path.join(root,"out/visual-test/CenterSubtitle.js"));
const {filmShade,storyBodyDefaultY,NEW_STORY_SHADE_OPACITY}=require(path.join(root,"out/visual-test/theme.js"));
const cfg={shadeOpacity:0,continuousBackground:true};
const renderShot=(shot,sceneStyle)=>renderToStaticMarkup(h(ShotLayer,{shot,index:0,length:180,sceneStyle}));
const shot={type:"micro",start:0,src:"ep11/01.mp4",fx:0,hold:150,tail:"tail.png"};
assert(renderShot(shot).includes(filmShade)); assert(!renderShot(shot,cfg).includes(filmShade));
assert(renderShot(shot,{shadeOpacity:NEW_STORY_SHADE_OPACITY,continuousBackground:true}).includes("opacity:0.65"));
for(const fx of [1,2,3,5]){
 const old=renderShot({...shot,fx}),fixed=renderShot({...shot,fx},cfg);
 assert(old.includes("translate")&&old.includes(filmShade));
 assert(fixed.includes("transform:scale(1.06)")&&!fixed.includes(filmShade));
}
for(const fx of [1,2,3,5,6,7,8]){
 const old=renderShot({type:"image",start:0,src:"a.png",fx}),fixed=renderShot({type:"image",start:0,src:"a.png",fx},cfg);
 assert(old.includes(filmShade));assert(!fixed.includes(filmShade));
 if(fx>=6)assert(fixed.includes("opacity:1"));
}
frame=155;assert(renderShot(shot,cfg).includes("tail.png"));
const sub={text:"真正会赚钱的人",start:.4,end:1.82,hot:[]};
frame=30;const cap=(position,defaultBodyY,layout)=>renderToStaticMarkup(h(CenterSubtitle,{pages:[{...sub,position}],isOpening:false,defaultBodyY,layout}));
assert(cap("center").includes("top:280px"));assert(cap(undefined).includes("top:570px"));
assert(cap(undefined,storyBodyDefaultY(2)).includes("top:280px"));
assert(cap(undefined,storyBodyDefaultY(1)).includes("top:570px"));
assert(cap("lower",storyBodyDefaultY(2)).includes("top:570px"));
assert(cap(undefined,storyBodyDefaultY(2),{body:{y:830}}).includes("top:570px"));
const example={durationInSeconds:6,scenes:[shot],subtitles:[{...sub,type:"body"}],branding:{showBrand:false,showNotice:false},showRec:false};
const renderStory=(version,extra={})=>renderToStaticMarkup(h(JsonStory,{story:{...example,version,...extra}}));
const modern=renderStory(2),legacy=renderStory(1),explicit=renderStory(2,{sceneStyle:{shadeOpacity:0},subtitleLayout:{body:{y:830}}});
assert(modern.includes("opacity:0.65")&&modern.includes("top:280px"));
assert(legacy.includes(filmShade)&&legacy.includes("top:570px")&&!legacy.includes("opacity:0.65"));
assert(!explicit.includes(filmShade)&&explicit.includes("top:570px"));
console.log("visual configuration: legacy shade, lighter shade, centered v2, no-shade mode, transition backgrounds, video tail and subtitle positioning passed (DOM styles only)");
