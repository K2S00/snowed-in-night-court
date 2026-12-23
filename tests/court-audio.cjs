const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.join(__dirname,"../public"),read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const appSource=read("public/app.js").replace(/\}\)\(\);\s*$/,"window.t={receive,play:playJudgeClip,leave:clearSession};})();");
const engineSource=read("public/engine.js");
const mark=s=>s.replace(/^\/audio\/|\.mp3$/g,"");
// A phone with a controllable player. mode: ok | missing | blocked | stall | reject+error
function phone({mode=()=>"ok",armed=true,muted=false}={}){
  const nodes={},played=[],timers=new Map(),events={},store=new Map();let player,tid=0;
  const fake=(id,p={})=>nodes[id]={id,dataset:{},value:"",checked:false,hidden:false,textContent:"",innerHTML:"",setAttribute(){},...p};
  for(const id of ["main","aside","#audio","#audio-status","#name","#partner"])fake(id);
  fake("#mute",{checked:muted});fake("#vol",{value:"70"});fake("#voice",{checked:true});fake("#host",{value:"0"});fake("dialog",{open:false,close(){},showModal(){}});
  class Audio{
    constructor(){this.currentTime=0;this.ended=false;this.error=null}
    pause(){this.on=false}
    play(){
      if(this.src.endsWith(".wav"))return Promise.resolve();
      player=this;this.ended=false;this.error=null;this.on=true;
      const clip=mark(this.src),m=mode(clip);played.push(clip);
      const no=name=>Promise.reject(Object.assign(new Error,{name}));
      if(m==="blocked"){this.on=false;return no("NotAllowedError");}
      if(m==="missing"){this.on=false;this.error={code:4};this.onerror();return no("NotSupportedError");}
      if(m==="reject+error"){this.on=false;const p=no("NotAllowedError");Promise.resolve().then(()=>Promise.resolve()).then(()=>{this.error={code:4};this.onerror();});return p;}
      this.stalled=m==="stall";return Promise.resolve();
    }
  }
  const document={hidden:false,querySelector:x=>nodes[x]||null,querySelectorAll:()=>[],addEventListener:(k,f)=>events[k]=f};
  const ctx={document,window:{addEventListener(){}},Audio,
    localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    console,setInterval:(f,ms)=>{if(ms===1000)timers.set(++tid,f);return tid;},clearInterval:x=>timers.delete(x),setTimeout(){},clearTimeout(){},
    location:{origin:"https://example.com"},crypto:globalThis.crypto,Date,Math,alert(){}};
  vm.createContext(ctx);vm.runInContext(appSource,ctx);vm.runInContext(engineSource,ctx);
  const me={t:ctx.window.t,engine:ctx.window.SnowEngine,played,document,timers,
    click:action=>events.click({target:{dataset:{action}}}),
    end(){assert(player.on&&!player.stalled,"nothing is playing to finish");player.on=false;player.ended=true;player.onended();},
    seconds(n){for(let i=0;i<n;i++){if(player?.on&&!player.stalled)player.currentTime+=1;for(const f of [...timers.values()])f();}},
    get player(){return player}};
  if(armed)me.click("host-reaction"); // a real tap unlocks sound; no round yet, so nothing plays
  return me;
}
const E=phone({armed:false}).engine;
function match(name="Ann"){
  let at=Date.now();
  const cfg=E.config();cfg.host=3;cfg.minutes=0;cfg.games=cfg.games.map((_,i)=>i===3?5:0);
  const g=E.create({single:false,c:cfg,name},at);
  g.names.push("Bo");g.keys.push(crypto.randomUUID());E.connection(g,0,true,at);E.connection(g,1,true,at);
  const m={g,view:s=>JSON.parse(JSON.stringify(E.view(g,s))),
    send(type,value,seat){const v=E.view(g,seat);E.act(g,seat,{i:v.i,phase:v.phase,roundId:v.roundId,eventId:crypto.randomUUID(),type,value},at);},
    toResult(){
      for(let k=0;k<8&&g.phase!=="ready";k++){for(const s of [0,1])m.send("next",0,s);at+=1000;E.tick(g,at);}
      assert.equal(g.phase,"ready");
      for(const s of [0,1])m.send("ready",{bet:0,duel:false,power:null},s);
      at+=3100;E.tick(g,at);m.send("answer",0,0);m.send("answer",1,1);
      assert.equal(g.phase,"result");},
    file(type,seat){m.send("court_submit",{type,text:"x"},seat);},
    done(){m.send("court_done",null,0);m.send("court_done",null,1);}};
  return m;
}
const allowed={open:["court_open_02","milton_001","milton_003","milton-angry"],plea:["court_plea_01","milton_006"]};
const reactions={0:["milton_013","milton_015"],1:[],2:["milton_023"],3:[],4:[],5:[],6:["milton_012"],7:["milton_024"],8:["milton_027"]};
const flush=async()=>{for(let i=0;i<8;i++)await null;};

(async()=>{
// 1. Outcome mapping, from thousands of real rulings.
const seen={};let last={};
for(let n=0;n<4000;n++){
  const m=match(),g=m.g;m.toResult();g.score=n%5?[9,9]:[0,0];g.g=n%2?5:3;g.milton={...last};
  const a=n%9,b=Math.floor(n/9)%9,first=n%2;
  m.send("court_open",null,0);const c=g.court;
  assert(allowed.open.includes(c.clips.open)&&allowed.plea.includes(c.clips.plea));
  assert(c.clips.open!=="milton-angry","counting joke only after a failed number round");
  m.file(a,first);assert(["court_wait_01","milton_011",...(first===1?["milton_007"]:[])].includes(c.clips.wait));
  (seen["wait"+first]||=new Set).add(c.clips.wait);
  m.file(b,1-first);
  const pool=[a,b].flatMap(x=>x===1&&g.g===5?["milton_019"]:reactions[x]);
  if(pool.length)assert(pool.includes(c.clips.dispute));else assert.equal(c.clips.dispute,undefined);
  const fined=c.delta.some(x=>x<0);
  (seen[c.finding+(fined?"-fined":"")]||=new Set).add(c.clips.verdict);
  assert.equal(c.clips.close==="milton_040",c.clips.open==="milton_001");
  for(const k of ["open","wait","plea"])assert.notEqual(c.clips[k],last[k],"never the same "+k+" twice in a row");
  if(["favor","fine"].includes(c.finding)&&(c.finding==="favor"||fined))assert.notEqual(c.clips.verdict,last.verdict);
  last=g.milton;
}
const is=(k,...v)=>assert.deepEqual([...seen[k]].sort(),v,k);
is("favor","court_close_01","milton_029");is("favor-fined","milton_029","milton_033");
is("fine-fined","milton_030","milton_033");is("fine","milton_030");is("bonus","milton_035");is("dismissed","milton_032");
is("wait0","court_wait_01","milton_011");is("wait1","court_wait_01","milton_007","milton_011");
console.log("PASS 4,000 rulings: every outcome and complaint uses only its own recordings");

// 2. Persistent phones with different histories: steady, muted, flaky, and reloading.
for(let run=0;run<15;run++){
  const m=match(),steady=phone(),muted=phone({muted:true}),flaky=phone();let reload=phone();
  const show=skip=>{steady.t.receive(m.view(0));muted.t.receive(m.view(1));if(!skip)flaky.t.receive(m.view(1));reload.t.receive(m.view(1));};
  for(let h=0;h<8;h++){
    m.toResult();show();
    m.send("court_open",null,h%2);show(h%2);
    assert.equal(steady.played.at(-1),m.g.court.clips.open);
    if(h%3===0)reload=phone(); // reloaded during pleas
    m.file(h%9,h%2);show(h%3===1);assert.equal(steady.played.at(-1),m.g.court.clips.wait);
    if(h%3===1)reload=phone();
    m.file((h*4+run)%9,1-h%2);
    if(h%3===2)reload=phone(); // reloaded as the verdict arrives
    show();
    for(const p of [steady,flaky,reload]){
      const c=m.g.court.clips;
      assert.equal(p.played.at(-1),c.dispute||c.verdict);
      if(c.dispute)p.end();
      assert.equal(p.played.at(-1),c.verdict,"same ruling on every phone");
    }
    m.done();show();
    for(const p of [steady,flaky,reload])assert.equal(p.played.at(-1),m.g.court.clips.close,"same closing on every phone");
    // Advance while the closing line is still playing: it stops.
    const closing=m.g.court.clips.close,n=steady.played.length;
    assert(steady.player.on);for(const s of [0,1])m.send("next",0,s);
    assert.notEqual(m.g.phase,"result","the game moves on without waiting for audio");show();
    assert(!steady.player.on||(steady.played.length>n&&steady.played.at(-1)!==closing));
  }
  assert.equal(muted.played.length,0,"a muted phone stays silent and still follows the game");
}
console.log("PASS consecutive hearings: identical choices despite mute, reloads and skipped updates");

// 3. Stalls, blocked playback and stale callbacks.
const hearing=(opts,types=[2,5])=>{
  const m=match(),p=phone(opts),show=()=>p.t.receive(m.view(0));
  m.toResult();show();m.send("court_open",null,0);show();
  return {m,p,show,rule(){m.file(types[0],0);show();m.file(types[1],1);show();}};
};
{ // A stalled reaction gives way to the ruling, once.
  const {m,p,rule}=hearing({mode:c=>c==="milton_023"?"stall":"ok"});rule();
  assert.equal(p.played.at(-1),"milton_023");const n=p.played.length;
  p.seconds(4);assert.equal(p.played.length,n);p.seconds(2);
  assert.equal(p.played.at(-1),m.g.court.clips.verdict);assert.equal(p.played.length,n+1);
  p.seconds(60);assert.equal(p.played.length,n+1,"healthy playback is never cut off");
}
{ // Everything stalls: bounded, and the game still finishes.
  const {m,p,show,rule}=hearing({mode:()=>"stall"});rule();
  const n=p.played.length;p.seconds(120);assert(p.played.length-n<=2);assert.equal(p.timers.size,0);
  m.done();show();assert.equal(m.g.court.stage,"closed");
}
{ // No timeout while the page is in the background.
  const {p,rule}=hearing({mode:()=>"stall"});rule();
  const n=p.played.length;p.document.hidden=true;p.seconds(60);assert.equal(p.played.length,n);
}
for(const mode of ["blocked","reject+error"]){
  const {m,p,show,rule}=hearing({mode:()=>mode});await flush();rule();const n=p.played.length;
  await flush();p.seconds(30);assert.equal(p.played.length,n,mode+": no retry loop");
  m.done();show();assert.equal(m.g.court.stage,"closed");
}
{ // Missing new recordings: older ones play instead.
  const {m,p,show,rule}=hearing({mode:c=>/milton_\d/.test(c)?"missing":"ok"});
  assert.equal(p.played.at(-1),"court_open_02");rule();assert.equal(p.played.at(-1),"court_close_01");
  await flush();m.done();show();assert.equal(p.played.at(-1),"court_close_01");
}
{ // Rapid replay presses: one player, one chain.
  const {m,p,rule}=hearing({});rule();
  for(let i=0;i<10;i++)p.click("court-reaction");
  assert.equal(p.timers.size,1);const n=p.played.length;p.end();
  assert.equal(p.played.length,n+1);assert.equal(p.played.at(-1),m.g.court.clips.verdict);
}
{ // Withdrawal during the opening, then a late event from the old recording.
  const {m,p,show}=hearing({}),stale=p.player.onended;
  m.send("court_cancel",null,0);show();
  assert(["court_close_01","milton_039"].includes(p.played.at(-1)));
  const n=p.played.length;p.player.ended=true;stale();assert.equal(p.played.length,n,"stale callback ignored");
}
{ // Accepting the ruling during the reaction: the reaction cannot restart the ruling.
  const {m,p,show,rule}=hearing({});rule();const stale=p.player.onended;m.done();show();
  const n=p.played.length;p.player.ended=true;stale();assert.equal(p.played.length,n);
}
{ // Leaving for the lobby, and a host line replacing Milton.
  for(const leave of [p=>p.t.leave(),p=>p.t.play("","petty-intro_01")]){
    const {p,rule}=hearing({});rule();const stale=p.player.onended;leave(p);
    const n=p.played.length;p.player.ended=true;stale();assert.equal(p.played.length,n);
  }
}
{ // A hearing already open when this version goes live has no shared choices.
  const m=match(),p=phone();m.toResult();m.send("court_open",null,0);delete m.g.court.clips;
  p.t.receive(m.view(0));assert.equal(p.played.at(-1),"court_open_02");
  m.file(5,0);m.file(5,1);assert.equal(m.g.court.stage,"verdict");
}
console.log("PASS stalled, blocked, missing, repeated, withdrawn and abandoned playback");

// 4. Same complaints, in the same order, and the same engine in the browser and Worker.
const list=f=>JSON.parse(read(f).match(/courtTypes ?= ?(\[[^\]]+\])/)[1]);
assert.deepEqual(list("worker.js"),list("public/engine.js"));
assert.deepEqual(list("public/app.js"),["Ambiguous answer","Timing / technical issue","Unclear rules","The game's recording is correct","Basic etiquette","Other petty grievance","Fishing for answers","Deliberate distraction","Snack crimes"]);
assert.deepEqual(list("public/engine.js"),["The answer was ambiguous","Timing / technical issue","The rules were unclear","The recording is correct","A matter of basic etiquette","Other petty grievance","Fishing for answers","Deliberate distraction","Snack crimes"]);
const court=f=>{const s=read(f);return s.slice(s.indexOf("var courtTypes"),s.indexOf("function act("));};
assert.equal(court("worker.js"),court("public/engine.js"));
console.log("PASS complaint order and court rules match in the app, engine and Worker");
})().catch(e=>{console.error(e);process.exit(1)});
