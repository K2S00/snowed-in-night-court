// Release gate: every recording the game can request must exist and be a real MP3.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.join(__dirname,"../public");
const src=fs.readFileSync(path.join(root,"app.js"),"utf8");
const clips=[...new Set(src.match(/milton_\d{3}/g))].sort();
assert.equal(clips.length,20,"all 20 recordings are referenced");
const bad=clips.filter(c=>{
  const f=path.join(root,"audio",c+".mp3");
  if(!fs.existsSync(f))return true;
  const d=fs.readFileSync(f);
  return d.length<10000||!(d.toString("ascii",0,3)==="ID3"||(d[0]===255&&(d[1]&224)===224));
});
assert.deepEqual(bad,[],"missing or invalid recordings: "+bad.join(", "));
console.log("PASS all 20 Milton court recordings are present and valid");
