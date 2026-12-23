const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.join(__dirname,"../public");
const appSource=fs.readFileSync(path.join(root,"app.js"),"utf8").replace(/\}\)\(\);\s*$/,
  "window.t={receive,verdictClip,disputeClip,waitingClip,closingClip,armed:v=>{audioArmed=v}};})();");
const engineSource=fs.readFileSync(path.join(root,"engine.js"),"utf8");
function phone(missing=()=>false,blocked=false){
  const nodes={},played=[],players=[];
  const fake=(id,p={})=>nodes[id]={id,dataset:{},value:"",checked:false,hidden:false,textContent:"",innerHTML:"",setAttribute(){},...p};
  for(const id of ["main","aside","#audio","#mute","#audio-status","#name","#partner"])fake(id);
  fake("#vol",{value:"70"});fake("#voice",{checked:true});fake("#host",{value:"0"});fake("dialog",{open:false,close(){},showModal(){}});
  class Audio{constructor(){players.push(this)}pause(){}play(){
    played.push(this.src.replace(/^\/audio\/|\.mp3$/g,""));
    if(blocked)return Promise.reject(Object.assign(new Error,{name:"NotAllowedError"}));
    if(missing(this.src)){this.onerror?.({type:"error"});return Promise.reject(Object.assign(new Error,{name:"NotSupportedError"}));}
    return Promise.resolve();}}
  const store=new Map();
  const ctx={document:{querySelector:x=>nodes[x]||null,querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},Audio,
    localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    console,setInterval(){},setTimeout(){},clearTimeout(){},location:{origin:"https://example.com"},crypto:globalThis.crypto,Date,Math,alert(){}};
  vm.createContext(ctx);vm.runInContext(appSource,ctx);vm.runInContext(engineSource,ctx);ctx.window.t.armed(true);
  return {t:ctx.window.t,engine:ctx.window.SnowEngine,played,nodes,voice:()=>played.filter(x=>!x.endsWith(".wav")),end(){const p=players.find(x=>x.onended);p.onended();}};
}
let n=0;const id=()=>"hearing-"+(++n);
const court=(finding,delta,types=[5,5],hid=id())=>({id:hid,stage:"verdict",source:"Rules-based",verdict:"Ruling",finding,delta,submitted:[true,true],claims:types.map(type=>({type,text:"x"}))});
const collect=fn=>{const s=new Set();let last;for(let i=0;i<200;i++){const c=fn();s.add(c);last=c;}return [...s].sort();};

(async()=>{
const {t}=phone();
// Verdict mapping.
assert.deepEqual(collect(()=>t.verdictClip(court("favor",[2,0]))),["court_close_01","milton_029"]);
assert.deepEqual(collect(()=>t.verdictClip(court("favor",[2,-1]))),["milton_029","milton_033"]);
assert.deepEqual(collect(()=>t.verdictClip(court("fine",[-1,-1]))),["milton_030","milton_033"]);
assert.deepEqual(collect(()=>t.verdictClip(court("fine",[0,0]))),["milton_030"],"no penalty joke when nothing was deducted");
assert.deepEqual(collect(()=>t.verdictClip(court("bonus",[1,1]))),["milton_035"]);
assert.deepEqual(collect(()=>t.verdictClip(court("dismissed",[0,0]))),["milton_032"]);
// Complaint eligibility.
const dispute=(a,b,g=3)=>collect(()=>t.disputeClip(court("favor",[1,0],[a,b]),g));
assert.deepEqual(dispute(0,5),["milton_013","milton_015"]);
assert.deepEqual(dispute(1,5,5),["milton_019"]);
assert.deepEqual(dispute(1,5,3),[null],"button joke only in Quick Draw");
assert.deepEqual(dispute(2,5),["milton_023"]);
assert.deepEqual(dispute(5,6),["milton_012"]);
assert.deepEqual(dispute(7,3),["milton_024"]);
assert.deepEqual(dispute(8,4),["milton_027"]);
for(const x of [3,4,5])assert.deepEqual(dispute(x,x),[null]);
// Player One line only while Player One is outstanding.
assert(collect(()=>t.waitingClip({id:id(),submitted:[false,true]})).includes("milton_007"));
assert(!collect(()=>t.waitingClip({id:id(),submitted:[true,false]})).includes("milton_007"));
// Same hearing: stable for replays. Different hearings: never twice in a row.
const same=court("favor",[2,-1]);assert.equal(t.verdictClip(same),t.verdictClip(same));
let prev;for(let i=0;i<200;i++){const c=t.verdictClip(court("favor",[2,-1]));assert.notEqual(c,prev);prev=c;}
console.log("PASS verdict mapping, complaint eligibility and no immediate repeats");

// Whole hearings with the real engine, two phones, one player-visible history.
const engine=phone().engine;
let heardSock=0,noSock=0,adjourned=new Set(),types=[[0,5],[2,6],[7,8],[5,5]];
for(let round=0;round<120;round++){
  const A=phone(),B=phone();
  const cfg=engine.config();cfg.host=3;cfg.games=cfg.games.map((_,i)=>i===3?5:0);
  let at=Date.now();const g=engine.create({single:false,c:cfg,name:"Ann"},at);
  g.names.push("Bo");g.keys.push(crypto.randomUUID());engine.connection(g,0,true,at);engine.connection(g,1,true,at);
  const show=()=>{A.t.receive(engine.view(g,0));B.t.receive(engine.view(g,1));};
  const send=(type,value,seat)=>{const v=engine.view(g,seat);engine.act(g,seat,{i:v.i,phase:v.phase,roundId:v.roundId,eventId:crypto.randomUUID(),type,value},at);show();};
  show();for(const s of [0,1])send("ready",{bet:0,duel:false,power:null},s);
  at+=3100;engine.tick(g,at);send("answer",0,0);send("answer",1,1);assert.equal(g.phase,"result");
  const base=A.voice().length;
  send("court_open",null,0);const opening=A.voice().at(-1);
  assert(["court_open_02","milton_001","milton_003","milton-angry"].includes(opening));
  const finish=round%2===0;
  if(finish){A.end();B.end();assert(["court_plea_01","milton_006"].includes(A.voice().at(-1)));}
  const [x,y]=types[round%4];
  send("court_submit",{type:x,text:"one"},1);assert(["court_wait_01","milton_011","milton_007"].includes(A.voice().at(-1)));
  const beforeVerdict=A.voice().length;
  send("court_submit",{type:y,text:"two"},0);
  const view=engine.view(g,0),ruling=A.t.verdictClip(view.court,view.w),first=A.voice().at(-1);
  if(round%4===3)assert.equal(first,ruling);
  else{assert.notEqual(first,ruling);A.end();B.end();assert.equal(A.voice().at(-1),ruling,"ruling follows the complaint reaction");}
  assert.equal(A.voice().length-beforeVerdict,round%4===3?1:2,"one voice at a time");
  send("court_done",null,0);send("court_done",null,1);
  const bye=A.voice().at(-1);adjourned.add(bye);
  if(opening==="milton_001"&&finish){assert.equal(bye,"milton_040");heardSock++;}
  else{assert(["milton_038","milton_039"].includes(bye));noSock++;}
  assert.deepEqual(A.voice().slice(base),B.voice().slice(base),"both phones play the same recordings");
}
assert(heardSock&&noSock);assert.deepEqual([...adjourned].sort(),["milton_038","milton_039","milton_040"]);
console.log("PASS 120 two-phone hearings: same clips on both phones, no overlap, sock callback only after its setup");

// Every new recording missing: older audio plays, chains continue, the game proceeds.
for(const [missing,blocked] of [[s=>/milton_\d/.test(s),false],[()=>true,false],[()=>false,true]]){
  for(let k=0;k<20;k++){
    const A=phone(missing,blocked);
    const cfg=engine.config();cfg.host=3;cfg.games=cfg.games.map((_,i)=>i===3?5:0);
    let at=Date.now();const g=engine.create({single:false,c:cfg,name:"Ann"},at);
    g.names.push("Bo");g.keys.push(crypto.randomUUID());engine.connection(g,0,true,at);engine.connection(g,1,true,at);
    const send=(type,value,seat)=>{const v=engine.view(g,seat);engine.act(g,seat,{i:v.i,phase:v.phase,roundId:v.roundId,eventId:crypto.randomUUID(),type,value},at);A.t.receive(engine.view(g,0));};
    for(const s of [0,1])send("ready",{bet:0,duel:false,power:null},s);
    at+=3100;engine.tick(g,at);send("answer",0,0);send("answer",1,1);
    send("court_open",null,0);send("court_submit",{type:2,text:"a"},0);send("court_submit",{type:8,text:"b"},1);
    if(!blocked&&!missing("court_close_01"))assert.equal(A.voice().at(-1),"court_close_01","falls back to the older recording");
    await null;await null;
    send("court_done",null,0);send("court_done",null,1);assert.equal(g.court.stage,"closed");
    assert(A.played.length<60,"no retry loop");
  }
}
console.log("PASS missing files and blocked playback never stop the game");

// Client, browser engine and Worker engine must offer the same complaints.
const count=(f,re)=>JSON.parse(fs.readFileSync(path.join(__dirname,"..",f),"utf8").match(re)[1]).length;
const re=/courtTypes ?= ?(\[[^\]]+\])/;
assert.equal(count("public/app.js",re),9);assert.equal(count("public/engine.js",re),9);assert.equal(count("worker.js",re),9);
console.log("PASS complaint lists match in app, engine and Worker");
})().catch(e=>{console.error(e);process.exit(1)});
