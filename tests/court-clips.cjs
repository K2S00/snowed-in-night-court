// Release gate: every recording the game can request must be a complete MP3.
// This walks every audio frame. It cannot confirm the words spoken: listen for that.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.join(__dirname,"../public"),RATES={3:[44100,48000,32000],2:[22050,24000,16000],0:[11025,12000,8000]};
const B1=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320],B2=[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
function seconds(d){
  let i=0,time=0;
  if(d.toString("latin1",0,3)==="ID3")i=10+((d[6]&127)<<21|(d[7]&127)<<14|(d[8]&127)<<7|d[9]&127);
  while(i<d.length){
    if(d.toString("latin1",i,i+3)==="TAG")break;
    const v=d[i+1]>>3&3,b=d[i+2]>>4,r=d[i+2]>>2&3;
    if(d[i]!==255||(d[i+1]&224)!==224||v===1||(d[i+1]>>1&3)!==1||!b||b===15||r===3)throw Error("bad audio frame at byte "+i);
    const rate=RATES[v][r],size=Math.floor((v===3?144000:72000)*(v===3?B1:B2)[b]/rate)+(d[i+2]>>1&1);
    if(i+size>d.length)throw Error("file is cut short");
    time+=(v===3?1152:576)/rate;i+=size;
  }
  return time;
}
const src=["app.js","engine.js"].map(f=>fs.readFileSync(path.join(root,f),"utf8")).join("");
const clips=[...new Set(src.match(/milton_\d{3}/g))].sort();
assert.equal(clips.length,20,"all 20 recordings are referenced");
const check=c=>{const t=seconds(fs.readFileSync(path.join(root,"audio",c+".mp3")));if(t<1.5||t>20)throw Error("unexpected length "+t.toFixed(1)+"s");};
for(const c of ["court_open_02","court_close_01","petty-intro_01"])check(c);
const bad=clips.flatMap(c=>{try{check(c);return [];}catch(e){return [c+": "+(e.code==="ENOENT"?"missing":e.message)];}});
assert.deepEqual(bad,[]);
console.log("PASS all 20 Milton court recordings are present and complete");
