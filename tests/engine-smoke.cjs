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
assert.equal(court.court.stage,"verdict");assert(court.court.verdict.includes("official"));
assert.equal(e.view(court,1).court.claims[0].text,"The answer was recorded properly.");
assert.deepEqual(Array.from(court.score),scores);
event(court,"court_done",null,0);assert.equal(court.court.stage,"verdict");assert.equal(e.view(court,0).court.ack,true);
event(court,"court_done",null,1);assert.equal(court.court.stage,"closed");
event(court,"next",0,0);event(court,"next",0,1);assert.equal(court.phase,"ready");assert.equal(court.court,null);
console.log("PASS court available after round, private arguments, no advance during hearing, verdict and both-player acknowledgement; scores preserved");
const skip=playRemote();
event(skip,"court_open",null,0);event(skip,"court_cancel",null,1);
assert.equal(skip.court.stage,"closed");event(skip,"next",0,0);event(skip,"next",0,1);assert.equal(skip.phase,"ready");
console.log("PASS court opt-out by either player");
const enabled=playRemote();enabled.aiEnabled=true;
event(enabled,"court_open",null,0);
event(enabled,"court_submit",{type:0,text:"The words were unclear",ai:true},0);
event(enabled,"court_submit",{type:1,text:"My timer was late",ai:false},1);
assert.equal(enabled.court.stage,"verdict");assert.equal(enabled.aiCalls,undefined);
console.log("PASS AI cannot run without consent from both players");
const consent=playRemote();consent.aiEnabled=true;
event(consent,"court_open",null,0);
event(consent,"court_submit",{type:0,text:"The words were unclear",ai:true},0);
event(consent,"court_submit",{type:1,text:"My timer was late",ai:true},1);
assert.equal(consent.court.stage,"deliberating");assert.equal(consent.aiCalls,1);assert(consent.court.verdict);
console.log("PASS dual consent stages AI deliberation and retains fallback");

// All 36 ordered category combinations must publish the authoritative finding.
for(let a=0;a<6;a++)for(let b=0;b<6;b++){
  const s=playRemote();const before=Array.from(s.score);
  event(s,"court_open",null,0);
  event(s,"court_submit",{type:a,text:"First claim",ai:false},0);
  assert.equal(e.view(s,1).court.finding,null);
  event(s,"court_submit",{type:b,text:"Second claim",ai:false},1);
  const expected=a===1||b===1?"timing":a===3&&b===3?"agreement":a===3||b===3?"record":a===4||b===4?"etiquette":[0,2].includes(a)||[0,2].includes(b)?"ambiguity":"unverified";
  for(const seat of [0,1])assert.equal(e.view(s,seat).court.finding,expected);
  assert.deepEqual(Array.from(s.score),before);
}
console.log("PASS authoritative ruling categories across all 36 objection pairs; scores preserved");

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
