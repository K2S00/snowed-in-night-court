const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.join(__dirname,"../public");
const events={},played=[],spoken=[],audioNodes={};
function fake(id,props={}){return audioNodes[id]={id,dataset:{},value:"",checked:false,hidden:false,textContent:"",innerHTML:"",setAttribute(){},...props};}
const main=fake("main"), aside=fake("aside",{hidden:true}), audio=fake("#audio"),
vol=fake("#vol",{value:"70"}),mute=fake("#mute"), ambient=fake("#ambient"),voice=fake("#voice",{checked:true}),status=fake("#audio-status"),modal=fake("dialog",{open:false,close(){this.open=false},showModal(){this.open=true}});
const doc={querySelector:id=>audioNodes[id]||null,querySelectorAll:()=>[],addEventListener:(k,f)=>events[k]=f};
class Audio{play(){played.push(this.src);return Promise.resolve()}pause(){}}
class Speech{constructor(t){this.text=t}}
const storage=new Map();
const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const window={addEventListener(){},speechSynthesis:{cancel(){},getVoices(){return[]},speak(u){spoken.push(u.text);u.onstart?.()}},SpeechSynthesisUtterance:Speech,SNOW_STATIC_ONLY:false};
const ctx={document:doc,window,Audio,SpeechSynthesisUtterance:Speech,localStorage,console,setInterval(){},setTimeout(){},clearTimeout(){},location:{origin:"https://example.com"},crypto:globalThis.crypto,Date,Math};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,"app.js"),"utf8"),ctx);
assert(main.innerHTML.includes("Snowed In"));
(async()=>{
await events.click({target:{id:"audio",dataset:{}}});
assert.equal(aside.hidden,false);
assert.equal(played.at(-1),"/audio/win.wav");assert.match(spoken.at(-1),/Welcome/);
await events.click({target:{id:"voicetest",dataset:{}}});
assert.match(spoken.at(-1),/Milton Crank/);
assert.match(status.textContent,/Host speech started/);
await events.click({target:{id:"soundtest",dataset:{}}});
assert.equal(played.at(-1),"/audio/win.wav");
for(const k of ["win","count","buzz","boo","laugh","curse","heart","crickets","go","gavel"]){
  const f=fs.readFileSync(path.join(root,"audio",k+".wav"));assert.equal(f.toString("ascii",0,4),"RIFF");assert(f.length>1000);
  let peak=0;for(let n=44;n+1<f.length;n+=2)peak=Math.max(peak,Math.abs(f.readInt16LE(n)));
  assert(peak>1000,"audible peak: "+k);
}
console.log("PASS direct-gesture sound-test and judge-voice handlers, fallback media playback request, non-silent bundled WAV files");
})().catch(e=>{console.error(e);process.exit(1)});
