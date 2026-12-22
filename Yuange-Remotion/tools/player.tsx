import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Player,type PlayerRef} from '@remotion/player';
import {Demo} from '../src/compositions/Demo';
import '@fontsource-variable/noto-sans-sc';
const ref=React.createRef<PlayerRef>();
const root=createRoot(document.getElementById('root')!);
Object.assign(window,{mount:(data:any,length:number)=>{
flushSync(()=>root.render(<Player ref={ref} component={Demo} inputProps={{...data,audio:''}} durationInFrames={length} fps={30} compositionWidth={1080} compositionHeight={1920} style={{width:1080,height:1920}}/>))},
seek:async(f:number)=>{flushSync(()=>ref.current!.seekTo(f));document.body.offsetHeight;await document.fonts.ready;return ref.current!.getCurrentFrame()}})
