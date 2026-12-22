'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {nextCue,type Cue,type CueState} from '../lib/quiz-cues';
const tunes:Record<Cue,Array<[number,number,number]>>={
 join:[[660,0,.12],[880,.1,.17]],
 round:[[392,0,.24],[523.25,.14,.28],[659.25,.28,.36]],
 question:[[392,0,.13],[523.25,.1,.2]],
 saved:[[660,0,.1],[784,.07,.16]],
 review:[[392,0,.28],[523.25,.08,.3],[659.25,.16,.35]],
 reveal:[[440,0,.15],[587.33,.1,.24]],
 correct:[[523.25,0,.16],[659.25,.09,.18],[783.99,.18,.28]],
 incorrect:[[293.66,0,.16],[261.63,.12,.22]],
 finish:[[523.25,0,.25],[659.25,.13,.25],[783.99,.26,.3],[1046.5,.42,.6],[659.25,.42,.6],[783.99,.42,.6]],
};
export function useQuizSound(room:CueState|null){
 const [enabled,setEnabled]=useState(false),[available,setAvailable]=useState(true);
 const enabledRef=useRef(false),context=useRef<AudioContext|null>(null),master=useRef<GainNode|null>(null),voices=useRef(new Set<OscillatorNode>()),previous=useRef<CueState|null>(null);
 useEffect(()=>{setAvailable(typeof window.AudioContext==='function');try{const on=localStorage.getItem('quizclub-sound')==='on';enabledRef.current=on;setEnabled(on)}catch{}return()=>{const ctx=context.current;context.current=null;master.current=null;void ctx?.close().catch(()=>{})}},[]);
 const unlock=useCallback(async()=>{
 if(!enabledRef.current||typeof window.AudioContext!=='function')return false;
 try{if(!context.current){context.current=new AudioContext();master.current=context.current.createGain();master.current.gain.value=.13;master.current.connect(context.current.destination)}if(context.current.state==='suspended')await context.current.resume();return context.current.state==='running'}catch{return false}
 },[]);
 const play=useCallback((cue:Cue)=>{
 const ctx=context.current,gain=master.current;if(!enabledRef.current||!ctx||!gain||ctx.state!=='running'||document.hidden)return;
 // Gentle envelopes avoid clicks; no audio assets, tracking, or looping music.
 gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setValueAtTime(.13,ctx.currentTime);
 for(const [frequency,offset,duration] of tunes[cue]){
 const oscillator=ctx.createOscillator(),envelope=ctx.createGain(),at=ctx.currentTime+offset;
 oscillator.type='sine';oscillator.frequency.setValueAtTime(frequency,at);envelope.gain.setValueAtTime(0,at);envelope.gain.linearRampToValueAtTime(.55,at+.015);envelope.gain.exponentialRampToValueAtTime(.001,at+duration);
 oscillator.connect(envelope);envelope.connect(gain);voices.current.add(oscillator);oscillator.onended=()=>{voices.current.delete(oscillator);oscillator.disconnect();envelope.disconnect()};oscillator.start(at);oscillator.stop(at+duration+.02);
 }
 },[]);
 const mute=useCallback(()=>{const ctx=context.current;if(ctx&&master.current){master.current.gain.cancelScheduledValues(ctx.currentTime);master.current.gain.setTargetAtTime(0,ctx.currentTime,.005)}for(const voice of voices.current){try{voice.stop()}catch{}}voices.current.clear()},[]);
 useEffect(()=>{const gesture=()=>{void unlock()};const hidden=()=>{if(document.hidden)mute()};window.addEventListener('pointerdown',gesture,{capture:true});window.addEventListener('keydown',gesture,{capture:true});document.addEventListener('visibilitychange',hidden);return()=>{window.removeEventListener('pointerdown',gesture,{capture:true});window.removeEventListener('keydown',gesture,{capture:true});document.removeEventListener('visibilitychange',hidden)}},[unlock,mute]);
 useEffect(()=>{if(!room){previous.current=null;return}const cue=nextCue(previous.current,room);previous.current=room;if(cue)play(cue)},[room,play]);
 const toggle=async()=>{
 const on=!enabledRef.current;enabledRef.current=on;setEnabled(on);try{localStorage.setItem('quizclub-sound',on?'on':'off')}catch{}
 if(!on){mute();return}if(await unlock())play('join');else{enabledRef.current=false;setEnabled(false);try{localStorage.setItem('quizclub-sound','off')}catch{}}
 };
 return {enabled,available,toggle};
}
