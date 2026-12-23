const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.join(__dirname,"../public");
const events={},played=[],spoken=[],audioNodes={};
function fake(id,props={}){return audioNodes[id]={id,dataset:{},value:"",checked:false,hidden:false,textContent:"",innerHTML:"",setAttribute(){},...props};}
const main=fake("main"), aside=fake("aside",{hidden:true}), audio=fake("#audio"),
vol=fake("#vol",{value:"70"}),mute=fake("#mute"), voice=fake("#voice",{checked:true}),status=fake("#audio-status"),modal=fake("dialog",{open:false,close(){this.open=false},showModal(){this.open=true}});
const host=fake("#host",{value:"0"}), name=fake("#name"), partner=fake("#partner"), alerts=[];
const doc={querySelector:id=>audioNodes[id]||null,querySelectorAll:()=>[],addEventListener:(k,f)=>events[k]=f};
class Audio{play(){played.push(this.src);return Promise.resolve()}pause(){}}
class Speech{constructor(t){this.text=t}}
const storage=new Map([["snowAudio",JSON.stringify({vol:70,mute:false,ambient:true,voice:true})]]);
const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const window={addEventListener(){},speechSynthesis:{cancel(){},getVoices(){return[]},speak(u){spoken.push(u.text);u.onstart?.()}},SpeechSynthesisUtterance:Speech,SNOW_STATIC_ONLY:false};
const ctx={document:doc,window,Audio,SpeechSynthesisUtterance:Speech,localStorage,console,setInterval(){},clearInterval(){},setTimeout(){},clearTimeout(){},location:{origin:"https://example.com"},crypto:globalThis.crypto,Date,Math,alert:m=>alerts.push(m)};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,"app.js"),"utf8").replace(/\}\)\(\);\s*$/, "window.testReceive=receive;window.testVerdictClip=verdictClip;window.testJudgeClip=playJudgeClip;window.testGentlemanEvent=recordedHostEvent;window.testGentlemanClip=recordedHostClip;window.testGentlemanTimer=recordedHostTimer;})();"),ctx);
assert(main.innerHTML.includes("Snowed In"));
assert(!/drone|#ambient|frequency\.value = 98/.test(fs.readFileSync(path.join(root,"app.js"),"utf8")));
assert(!fs.readFileSync(path.join(root,"index.html"),"utf8").includes("Room tone"));
(async()=>{
for(const mode of ["single","create","join"]){
  await events.click({target:{dataset:{action:mode}}});
  assert.match(main.innerHTML,/id="name" type="text" value="" maxlength=40 required autocomplete=off/);
  if(mode==="single")assert.match(main.innerHTML,/id="partner" type="text" value="" maxlength=40 required autocomplete=off/);
  else assert(!main.innerHTML.includes('id="partner"'));
  assert(!main.innerHTML.includes('value="Becky"'));
  assert(!main.innerHTML.includes('value="Konrad"'));
  name.value="   ";
  await events.click({target:{dataset:{action:"start"}}});
  assert.equal(alerts.at(-1),"Please enter your name.");
  if(mode==="single"){
    name.value="Jordan";partner.value=" ";
    await events.click({target:{dataset:{action:"start"}}});
    assert.equal(alerts.at(-1),"Please enter your partner’s name.");
  }
}
name.value="";partner.value="";
await events.click({target:{dataset:{action:"create"}}});
console.log("PASS blank required lobby names in all three modes");
await events.click({target:{id:"audio",dataset:{}}});
assert.equal(aside.hidden,false);
assert.equal(played.length,0);assert.equal(spoken.length,0,"no generic computer welcome");
window.testJudgeClip("", "milton-angry");
assert.equal(played.at(-1),"/audio/milton-angry.mp3");
assert.equal(spoken.length,0,"no generic computer welcome");
assert.match(status.textContent,/recorded voice/);
const mp3=fs.readFileSync(path.join(root,"audio","milton-angry.mp3"));
assert(mp3.length>10000);
assert(mp3.toString("ascii",0,3)==="ID3" || (mp3[0]===255 && (mp3[1]&224)===224));

for(const clip of ["court_open_02","court_plea_01","court_wait_01","verdict_ambiguous_01","verdict_timing_01","verdict_etiquette_01","court_close_01"]){
  const file=fs.readFileSync(path.join(root,"audio",clip+".mp3"));
  assert(file.length>10000);
  window.testJudgeClip("fallback",clip);
  assert.equal(played.at(-1),"/audio/"+clip+".mp3");
}
// Actual state, not random reactions: test all host event families and 16 bundled assets.
const v={c:{host:1},phase:"ready",g:3,score:[0,0],answered:[true,true]};
const event=x=>window.testGentlemanEvent({...v,...x});
assert.equal(event({}),"intro");
assert.equal(event({phase:"result",w:[true,false],passed:[false,false]}),"win");
assert.equal(event({phase:"result",w:[true,true],passed:[false,false]}),"win");
assert.equal(event({phase:"result",w:[false,false],passed:[false,false]}),"wrong");
for(let g=0;g<9;g++){
  assert.equal(event({phase:"result",g,w:[false,false],passed:[false,false]}),[0,2,3,4,6,7].includes(g)?"wrong":null);
  assert.equal(event({phase:"result",g,w:[false,false],passed:[false,false],answered:[true,false]}),null);
  assert.equal(event({phase:"result",g,w:[false,false],passed:[false,false],answered:[false,false]}),null);
}
assert.equal(event({phase:"result",w:[false,false],passed:[false,false],answered:undefined}),null);

assert.equal(event({phase:"result",w:[false,false],passed:[true,false]}),null);
assert.equal(event({phase:"result",w:[false,false],passed:[false,false],court:{stage:"verdict"}}),null);
assert.equal(event({phase:"event",event:2}),"wheel");
assert.equal(event({phase:"event",event:-1}),null);
assert.equal(event({phase:"done",score:[3,3]}),"tie");
assert.equal(event({phase:"done",score:[3,4]}),"champion");
assert.equal(event({c:{host:4}}),null);
assert.equal(event({locked:true}),null);
assert.equal(window.testGentlemanTimer({...v,phase:"play",end:123},10),true);
for(const extra of [{sent:true},{manual:true},{offline:true},{g:5},{g:1},{g:8},{g:2,i:0,role:0},{clue:true},{c:{host:4}},{court:{stage:"pleas"}}])
  assert.equal(window.testGentlemanTimer({...v,phase:"play",end:123,...extra},10),false);
assert.equal(window.testGentlemanTimer({...v,phase:"play",end:123},9),false);
for(const family of ["intro","win","wrong","timer","boo","wheel","champion","tie"]){
  for(let i=1;i<=2;i++){
    const clip="gentleman-"+family+"_0"+i;
    assert.equal(window.testGentlemanClip(family,v),clip);
    const data=fs.readFileSync(path.join(root,"audio",clip+".mp3"));
    assert(data.length>10000);
    window.testJudgeClip("fallback",clip);
    assert.equal(played.at(-1),"/audio/"+clip+".mp3");
  }
}
assert.equal(window.testGentlemanClip("wrong",{g:1,c:{host:1}}),"gentleman-wrong_01");
await events.click({target:{dataset:{action:"choose-host",host:"1"}}});
assert.equal(host.value,"1");
assert.equal(played.at(-1),"/audio/gentleman-intro_01.mp3");
assert.match(status.textContent,/Underwhelming Gentleman/);
const sir={...v,c:{host:2}};
const sirEvent=x=>window.testGentlemanEvent({...sir,...x});
assert.equal(sirEvent({}),"intro");
assert.equal(sirEvent({phase:"result",w:[true,false],passed:[false,false]}),"win");
assert.equal(sirEvent({phase:"result",w:[false,false],passed:[false,false]}),"wrong");
for(let g=0;g<9;g++){
  assert.equal(sirEvent({phase:"result",g,w:[false,false],passed:[false,false]}),[0,2,3,4,6,7].includes(g)?"wrong":null);
  assert.equal(sirEvent({phase:"result",g,w:[false,false],passed:[false,false],answered:[true,false]}),null);
}
assert.equal(sirEvent({phase:"result",w:[false,false],passed:[true,false]}),null);
assert.equal(sirEvent({phase:"result",w:[false,false],passed:[false,false],court:{stage:"verdict"}}),null);
assert.equal(sirEvent({phase:"event",event:-1}),null);
assert.equal(sirEvent({phase:"event",event:2}),"wheel");
assert.equal(sirEvent({phase:"done",score:[3,3]}),"tie");
assert.equal(sirEvent({phase:"done",score:[3,4]}),"champion");
assert.equal(sirEvent({locked:true}),null);
assert.equal(window.testGentlemanTimer({...sir,phase:"play",end:123},10),true);
for(const extra of [{sent:true},{manual:true},{offline:true},{g:5},{g:1},{g:8},{g:2,i:0,role:0},{clue:true},{court:{stage:"pleas"}}])
  assert.equal(window.testGentlemanTimer({...sir,phase:"play",end:123,...extra},10),false);
for(const family of ["intro","win","wrong","timer","boo","wheel","champion","tie"]){
  for(let i=1;i<=2;i++){
    const clip="sir-"+family+"_0"+i;
    assert.equal(window.testGentlemanClip(family,sir),clip);
    const data=fs.readFileSync(path.join(root,"audio",clip+".mp3"));
    assert(data.length>10000);
    assert(data.toString("ascii",0,3)==="ID3" || (data[0]===255 && (data[1]&224)===224));
    window.testJudgeClip("fallback",clip);
    assert.equal(played.at(-1),"/audio/"+clip+".mp3");
  }
}
await events.click({target:{dataset:{action:"choose-host",host:"2"}}});
assert.equal(host.value,"2");
assert.equal(played.at(-1),"/audio/sir-intro_01.mp3");
assert.match(status.textContent,/Sir Absolutely Not/);
const professor={...v,c:{host:0}};
const professorEvent=x=>window.testGentlemanEvent({...professor,...x});
assert.equal(professorEvent({}),"intro");
assert.equal(professorEvent({phase:"result",w:[true,false],passed:[false,false]}),"win");
assert.equal(professorEvent({phase:"result",g:5,w:[true,false],passed:[false,false]}),null);
assert.equal(professorEvent({phase:"result",answered:[false,false],w:[true,false],passed:[false,false]}),null);
assert.equal(professorEvent({phase:"result",w:[false,false],passed:[false,false]}),"wrong");
assert.equal(professorEvent({phase:"result",w:[false,false],passed:[true,false]}),null);
assert.equal(professorEvent({phase:"event",event:2}),"wheel");
assert.equal(professorEvent({phase:"done",score:[3,3]}),"tie");
assert.equal(professorEvent({phase:"done",score:[3,4]}),"champion");
assert.equal(window.testGentlemanTimer({...professor,phase:"play",end:123},10),true);
assert.equal(window.testGentlemanTimer({...professor,phase:"play",end:123,sent:true},10),false);
for(const family of ["intro","win","wrong","timer","boo","wheel","champion","tie"]){
  for(let i=1;i<=2;i++){
    const clip="professor-"+family+"_0"+i;
    assert.equal(window.testGentlemanClip(family,professor),clip);
    const data=fs.readFileSync(path.join(root,"audio",clip+".mp3"));
    assert(data.length>10000);
    assert(data.toString("ascii",0,3)==="ID3" || (data[0]===255 && (data[1]&224)===224));
    window.testJudgeClip("fallback",clip);
    assert.equal(played.at(-1),"/audio/"+clip+".mp3");
  }
}
await events.click({target:{dataset:{action:"choose-host",host:"0"}}});
assert.equal(host.value,"0");
assert.equal(played.at(-1),"/audio/professor-intro_01.mp3");
assert.match(status.textContent,/Professor Bureaucracy/);
await events.click({target:{dataset:{action:"choose-host",host:"0"}}});
assert.equal(played.at(-1),"/audio/professor-intro_02.mp3");
assert.equal(JSON.parse(storage.get("snowHostHistory"))["professor:intro"],2);
await events.click({target:{dataset:{action:"choose-host",host:"0"}}});
assert.equal(played.at(-1),"/audio/professor-intro_01.mp3");
const petty={...v,c:{host:3}};
const pettyEvent=x=>window.testGentlemanEvent({...petty,...x});
assert.equal(pettyEvent({}),"intro");
assert.equal(pettyEvent({phase:"result",w:[true,false],passed:[false,false]}),"win");
assert.equal(pettyEvent({phase:"result",g:5,w:[true,false],passed:[false,false]}),null);
assert.equal(pettyEvent({phase:"result",w:[false,false],passed:[false,false]}),"wrong");
assert.equal(pettyEvent({phase:"event",event:2}),"wheel");
assert.equal(pettyEvent({phase:"done",score:[3,3]}),"tie");
assert.equal(pettyEvent({phase:"done",score:[3,4]}),"champion");
assert.equal(window.testGentlemanTimer({...petty,phase:"play",end:123},10),true);
for(const family of ["intro","win","wrong","timer","boo","wheel","champion","tie"]){
  for(let i=1;i<=2;i++){
    const clip="petty-"+family+"_0"+i;
    assert.equal(window.testGentlemanClip(family,petty),clip);
    const data=fs.readFileSync(path.join(root,"audio",clip+".mp3"));
    assert(data.length>10000);
    assert(data.toString("ascii",0,3)==="ID3" || (data[0]===255 && (data[1]&224)===224));
    window.testJudgeClip("fallback",clip);
    assert.equal(played.at(-1),"/audio/"+clip+".mp3");
  }
}
await events.click({target:{dataset:{action:"choose-host",host:"3"}}});
assert.equal(host.value,"3");
assert.equal(played.at(-1),"/audio/petty-intro_01.mp3");
assert.match(status.textContent,/Petty Commissioner/);
for(const [id,prefix] of [[0,"professor"],[1,"gentleman"],[2,"sir"],[3,"petty"]]){
  const previous=JSON.parse(storage.get("snowHostHistory"))[prefix+":intro"];
  await events.click({target:{dataset:{action:"choose-host",host:String(id)}}});
  assert.equal(played.at(-1),"/audio/"+prefix+"-intro_0"+(3-previous)+".mp3");
  await events.click({target:{dataset:{action:"choose-host",host:String(id)}}});
  assert.equal(played.at(-1),"/audio/"+prefix+"-intro_0"+previous+".mp3");
}
assert(!/speechSynthesis|SpeechSynthesisUtterance/.test(fs.readFileSync(path.join(root,"app.js"),"utf8")),"device TTS code removed completely");
console.log("PASS all 64 host recordings, event selection, timer guard, alternate voices and sound tests");
const verdict=(finding,a,b,w=[false,true],source="Rules-based",stage="verdict")=>window.testVerdictClip({stage,source,finding,verdict:"Actual ruling",claims:[{type:a},{type:b}]},w);
assert.equal(verdict("timing",1,3),"verdict_timing_01");
assert.equal(verdict("etiquette",4,2),"verdict_etiquette_01");
assert.equal(verdict("ambiguity",2,5),"verdict_ambiguous_01");
assert.equal(verdict("ambiguity",2,5,[true,false]),null);
assert.equal(verdict("ambiguity",2,5,[true,true]),null);
assert.equal(verdict("ambiguity",2,5,[false,false]),null);
assert.equal(verdict("ambiguity",2,0),null);
assert.equal(verdict("record",3,4),null);
assert.equal(verdict("agreement",3,3),null);
assert.equal(verdict("unverified",5,5),null);
assert.equal(verdict(null,1,2),null);
assert.equal(verdict("timing",1,2,[false,true],"AI-assisted"),null);
assert.equal(verdict("timing",1,2,[false,true],"Rules-based","deliberating"),null);
assert(main.innerHTML.includes("Choose your host"));
assert(!fs.readFileSync(path.join(root,"index.html"),"utf8").includes("Test sound"));
assert.equal(verdict("favor",1,2),"court_close_01","a hearing without shared choices uses the older recording");
assert.equal(spoken.length,0,"no automatic synthesized speech");
for(const k of ["win","count","buzz","boo","laugh","curse","heart","crickets","go","gavel"]){
  const f=fs.readFileSync(path.join(root,"audio",k+".wav"));assert.equal(f.toString("ascii",0,4),"RIFF");assert(f.length>1000);
  let peak=0;for(let n=44;n+1<f.length;n+=2)peak=Math.max(peak,Math.abs(f.readInt16LE(n)));
  assert(peak>1000,"audible peak: "+k);
}
// Use real engine views to check hands-free host and court audio.
vm.runInContext(fs.readFileSync(path.join(root,"engine.js"),"utf8"),ctx);
const engine=window.SnowEngine;
const cfg=engine.config();cfg.host=3;cfg.games=cfg.games.map((_,i)=>i===3?5:0);
let at=Date.now();
const game=engine.create({single:false,c:cfg,name:"Becky",partner:"Konrad"},at);
game.names.push("Konrad");game.keys.push(crypto.randomUUID());
engine.connection(game,0,true,at);engine.connection(game,1,true,at);
const opening=played.length;
window.testReceive(engine.view(game,0));
assert.equal(played.length,opening,"selection already introduced the host; no duplicate at match start");
window.testReceive({...engine.view(game,0),n:3,roundId:"later-round"});
assert.equal(played.length,opening,"no recurring intros on later rounds");
window.testReceive(engine.view(game,0));
assert.equal(played.length,opening,"no replay on first-round refresh");
const send=(t,v,seat)=>{const view=engine.view(game,seat);engine.act(game,seat,{i:view.i,phase:view.phase,roundId:view.roundId,eventId:crypto.randomUUID(),type:t,value:v},at);};
send("ready",{bet:0,duel:false,power:null},0);send("ready",{bet:0,duel:false,power:null},1);
at+=3100;engine.tick(game,at);send("answer",0,0);send("answer",1,1);
window.testReceive(engine.view(game,0));assert.equal(game.phase,"result");
send("court_open",null,1);window.testReceive(engine.view(game,0));
assert.match(played.at(-1),/\/(court_open_02|milton_001|milton_003)\.mp3$/);
send("court_submit",{type:5,text:"First objection"},0);window.testReceive(engine.view(game,0));
assert.match(played.at(-1),/\/(court_wait_01|milton_011)\.mp3$/);
send("court_submit",{type:5,text:"Second objection"},1);window.testReceive(engine.view(game,0));
assert.match(played.at(-1),/\/(court_close_01|milton_0(29|30|32|33|35))\.mp3$/);
console.log("PASS automatic host introduction and Milton opening, waiting and verdict reactions in real game views");
console.log("PASS direct-gesture host selection and judge-voice handlers, fallback media playback request, non-silent bundled WAV files");
})().catch(e=>{console.error(e);process.exit(1)});
