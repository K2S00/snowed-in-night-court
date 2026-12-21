const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const context={window:{},crypto:globalThis.crypto,Date,Math,console};
vm.createContext(context);
vm.runInContext(fs.readFileSync(require("node:path").join(__dirname,"../public/engine.js"),"utf8"),context);
const e=context.window.SnowEngine;
let now=1_800_000_000_000;
const event=(s,t,v=null,seat=0)=>{const view=e.view(s,seat);e.act(s,seat,{i:view.i,phase:view.phase,roundId:view.roundId,eventId:crypto.randomUUID(),type:t,value:v},now);};
const open=(s)=>{if(!s.open) event(s,"open");};
const ready=(s)=>{for(let j=0;j<2;j++){open(s);event(s,"ready",{bet:0,duel:false,power:null});}};
const count=(s)=>{open(s);now+=3100;e.tick(s,now);assert.equal(s.phase,"play");};
function state(g,single=true){const c=e.config();c.games=c.games.map((_,i)=>i===g?5:0); c.rounds=1;c.minutes=0;
const s=e.create({single,c,name:"Becky",partner:"Konrad"},now);assert(s);if(!single){s.names.push("Konrad");s.keys.push(crypto.randomUUID());}e.connection(s,0,true,now);if(!single)e.connection(s,1,true,now);return s;}
for(let g=0;g<9;g++){
 const s=state(g);assert.equal(s.g,g);ready(s);count(s);let q=e.view(s,0).prompt;
 assert(q && q.q && q.options);
 if(g===7){event(s,"clue");count(s);event(s,"answer",0);}
 else{event(s,"answer",g===0?[0,0]:g===1?2:0);count(s);event(s,"answer",g===0?[0,0]:g===1?1:0);}
 assert.equal(s.phase,"result","game "+g);assert.equal(s.n,1);
 open(s);assert.equal(e.view(s,0).answered.length,2);assert(e.view(s,0).answered.every(Boolean));
 if(g===1){assert.deepEqual(Array.from(s.w),[true,false]);assert.equal(s.score[0],3);}
 for(let j=0;j<2;j++){open(s);event(s,"next",0);}
 assert.equal(s.phase,"done","round limit game "+g);
 console.log("PASS game",g);
}
const remote=state(1,false);for(let i=0;i<2;i++)event(remote,"ready",{bet:0,duel:false,power:null},i);
now+=3100;e.tick(remote,now);const before=remote.end[0];e.connection(remote,1,false,now);assert(remote.offline);now+=10000;e.tick(remote,now);assert.equal(remote.phase,"play");e.connection(remote,1,true,now);assert.equal(remote.offline,false);assert.equal(remote.end[0],before+10000);
event(remote,"answer",2,0);event(remote,"answer",1,1);assert.equal(remote.phase,"result");assert.equal(remote.score[0],3);
console.log("PASS two-seat engine disconnect/reconnect and scoring");
const restored=JSON.parse(JSON.stringify(state(0)));open(restored);assert(restored.open);console.log("PASS serializable local save state");
// Court cannot advance ordinary questions until both parties have been heard.
function playRemote(g=3,rounds=2){
 const s=state(g,false);s.c.rounds=rounds;
 for(let i=0;i<2;i++)event(s,"ready",{bet:0,duel:false,power:null},i);
 now+=3100;e.tick(s,now);
 event(s,"answer",0,0);event(s,"answer",1,1);
 assert.equal(s.phase,"result");
 return s;
}
const court=playRemote();
const scores=Array.from(court.score);
event(court,"next",0,1);
event(court,"court_open",null,0);
assert.equal(court.court.stage,"pleas");assert.equal(court.ready[1],false);
event(court,"court_submit",{type:3,text:"The answer was recorded properly.",ai:false},0);
let opponent=e.view(court,1);
assert.equal(opponent.court.claims,null);assert.equal(opponent.court.submitted[0],true);
event(court,"next",0,1);assert.equal(court.phase,"result");assert.equal(court.ready[1],false);
event(court,"court_submit",{type:0,text:"I believe the question was ambiguous.",ai:false},1);
assert.equal(court.court.stage,"verdict");assert(court.court.verdict.includes("points"));
assert.equal(e.view(court,1).court.claims[0].text,"The answer was recorded properly.");
assert.deepEqual(Array.from(court.score),scores.map((x,i)=>x+court.court.delta[i]));
const afterCourt=Array.from(court.score);
event(court,"court_submit",{type:3,text:"Try again",ai:true},1);
event(court,"court_cancel",null,1);
assert.deepEqual(Array.from(court.score),afterCourt);assert.equal(court.court.stage,"verdict");
event(court,"court_done",null,0);assert.equal(court.court.stage,"verdict");assert.equal(e.view(court,0).court.ack,true);
event(court,"court_done",null,1);assert.equal(court.court.stage,"closed");
event(court,"next",0,0);event(court,"next",0,1);assert.equal(court.phase,"ready");assert.equal(court.court,null);
console.log("PASS court available after round, private arguments, no advance during hearing, verdict and both-player acknowledgement; court score changes applied exactly once");
const skip=playRemote();
event(skip,"court_open",null,0);event(skip,"court_cancel",null,1);
assert.equal(skip.court.stage,"closed");event(skip,"next",0,0);event(skip,"next",0,1);assert.equal(skip.phase,"ready");
console.log("PASS court opt-out by either player");
// No legacy AI opt-in can cause runtime generation.
const consent=playRemote();consent.aiEnabled=true;
event(consent,"court_open",null,0);
event(consent,"court_submit",{type:0,text:"The words were unclear",ai:true},0);
event(consent,"court_submit",{type:1,text:"My timer was late",ai:true},1);
assert.equal(consent.court.stage,"verdict");assert.equal(consent.aiCalls,undefined);
assert.equal(e.view(consent,0).courtAI,false);
console.log("PASS AI disabled even for older clients");
for(let a=0;a<6;a++)for(let b=0;b<6;b++){
  const s=playRemote();const before=Array.from(s.score);
  event(s,"court_open",null,0);
  event(s,"court_submit",{type:a,text:"First claim"},0);
  assert.equal(e.view(s,1).court.finding,null);
  event(s,"court_submit",{type:b,text:"Second claim"},1);
  assert.equal(s.court.stage,"verdict");
  for(const seat of [0,1]){
    const v=e.view(s,seat).court;
    assert.equal(v.finding,s.court.finding);
    assert.deepEqual(Array.from(v.delta),Array.from(s.court.delta));
    assert.equal(v.favored,s.court.favored);
  }
  assert.deepEqual(Array.from(s.score),before.map((x,i)=>x+s.court.delta[i]));
  assert(s.score.every(x=>x>=0));
}
console.log("PASS both players see matching rulings and actual deltas for all 36 objection pairs");
// Test all 100 evenly-spaced probability bins using injected random draws.
const source=fs.readFileSync(require("node:path").join(__dirname,"../public/engine.js"),"utf8");
vm.runInContext(source.replace("window.SnowEngine = {","window.SnowEngine = {localVerdict,"),context);
const chaos=context.window.SnowEngine;let favored=0,fines=0,bonuses=0,dismissed=0;
for(let k=0;k<100;k++){
  const s=playRemote();s.score=[3,3];const c={claims:[{type:5,text:"First"},{type:5,text:"Second"}]};
  let draws=0;chaos.localVerdict(s,c,()=>draws++===0?(k+0.5)/100:0.6);
  if(c.finding==="favor"){favored++;assert(c.favored===0||c.favored===1);assert(c.delta[c.favored]>0);}
  else if(c.finding==="fine"){fines++;assert.deepEqual(Array.from(c.delta),[-1,-1]);}
  else if(c.finding==="bonus"){bonuses++;assert.deepEqual(Array.from(c.delta),[1,1]);}
  else{dismissed++;assert.deepEqual(Array.from(c.delta),[0,0]);}
}
assert.deepEqual([favored,fines,bonuses,dismissed],[80,10,5,5]);
console.log("PASS exact 80% favored, 10% fines, 5% bonus, 5% dismissal probability bands");

// A boo is emitted by the engine only for a valid replacement, for both seats.
const heckle=state(3,false);
for(let i=0;i<2;i++)event(heckle,"ready",{bet:0,duel:false,power:null},i);
now+=3100;e.tick(heckle,now);assert.equal(heckle.phase,"play");
const beforeBoo=heckle.roundId;
event(heckle,"boo",null,0);
assert.notEqual(heckle.roundId,beforeBoo);
assert.equal(e.view(heckle,0).hostEvent,"boo");
assert.equal(e.view(heckle,1).hostEvent,"boo");
console.log("PASS engine-confirmed boo event visible to both players");
