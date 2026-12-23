(() => {
  // src/shared.ts
  var titles = [
    "Predict Your Partner",
    "Straight Face Duel",
    "Bullshit Detector",
    "Trivia Blitz",
    "Dirty Minds",
    "Quick Draw",
    "Higher or Lower",
    "Two Brains, One Problem",
    "Truth or Trouble"
  ];
  var hosts = [
    "Professor Bureaucracy",
    "The Underwhelming Gentleman",
    "Sir Absolutely Not",
    "The Petty Commissioner",
    "The Menace"
  ];
  var presets = [
    "The Warm-Up",
    "The Pub Quiz",
    "The Comedy Club",
    "After Hours",
    "Absolute Nonsense",
    "Covert Operations",
    "The Full Experience"
  ];
  var categories = [
    "Screen & stage",
    "Games & fantasy",
    "Science",
    "History & numbers"
  ];
  var wheel = [
    "Dare",
    "Flirt",
    "Truth",
    "Fine",
    "Curse",
    "Mystery",
    "Sip",
    "Dealer\u2019s choice",
    "Sudden death"
  ];
  var powers = [
    "Double Trouble",
    "Time Thief",
    "Sabotage",
    "Plot Armor",
    "Petty Revenge",
    "Insider Information",
    "The Switcheroo",
    "Pandora\u2019s Box",
    "Questionable Insurance",
    "Personal Inconvenience"
  ];
  var effects = [
    "Double your base win",
    "Cut their clock by 3s",
    "Cancel their base win",
    "Block hostile effects and losses",
    "Steal 1 if you miss",
    "See a private hint",
    "Swap base results",
    "Random +3 or \u22122",
    "Protect your stake",
    "Freeze their inputs for 2s"
  ];
  var templates = [
    "Truth",
    "Dare",
    "Funny rule",
    "Transfer 2 to opponent"
  ];
  var weights = [
    "433212232",
    "111524531",
    "254121113",
    "441141113",
    "153123222",
    "515111211",
    "333333333"
  ];
  function config(p = 6) {
    return {
      preset: p,
      host: 0,
      humor: [1, 1, 2, 2, 2, 1, 2][p],
      flirt: [0, 0, 1, 2, 1, 1, 2][p],
      chaos: [0, 0, 1, 1, 2, 2, 1][p],
      timer: 100,
      minutes: 15,
      rounds: 0,
      games: [...weights[p]].map(Number),
      topics: [3, 3, 3, 3],
      wheel: [3, 2, 3, 2, 2, 3, 0, 2, 1]
    };
  }
  function valid(c) {
    const d = config();
    return c && Object.keys(c).length === Object.keys(d).length && Object.entries({
      preset: 6,
      host: 4,
      humor: 2,
      flirt: 2,
      chaos: 2,
      timer: 200,
      minutes: 60,
      rounds: 999
    }).every(([k, n]) => Number.isInteger(c[k]) && c[k] >= 0 && c[k] <= n) && c.timer >= 50 && [0, 15, 30, 60].includes(c.minutes) && !(c.minutes && c.rounds) && ["games", "topics", "wheel"].every(
      (k) => Array.isArray(c[k]) && c[k].length === d[k].length && c[k].some(Boolean) && c[k].every((x) => Number.isInteger(x) && x >= 0 && x <= 5)
    );
  }
  function targetsPlayer(text, names) {
    const normalize = (x) => x.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const phrase = " " + normalize(text) + " ";
    return /\b(?:seat|player) *(?:one|two|1|2|a|b)\b/.test(phrase) || ["becky", "konrad", ...names].some((n) => {
      const word = normalize(n);
      return word ? phrase.includes(" " + word + " ") : text.includes(n);
    });
  }

  // src/client.ts
  var $ = (x) => document.querySelector(x);
  var main = $("main");
  var modal = $("dialog");
  var esc = (x) => String(x ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  var btn = (a, t, c = "") => '<button class="' + c + '" data-action="' + a + '">' + esc(t) + "</button>";
  var input = (id, t, v = "", type = "text", attrs = "") => "<label>" + esc(t) + '<input id="' + id + '" type="' + type + '" value="' + esc(v) + '" ' + attrs + "></label>";
  var select = (id, t, arr, v = 0) => "<label>" + esc(t) + '<select id="' + id + '">' + arr.map(
    (x, i) => '<option value="' + i + '" ' + (v === i ? "selected" : "") + ">" + esc(x) + "</option>"
  ).join("") + "</select></label>";
  var val = (id) => $("#" + id)?.value;
  var num = (id) => Number(val(id));
  var r;
  var code = "";
  var socket;
  var mode = "create";
  var draft = config();
  var mine = -1;
  var stamp = 0;
  var last = "";
  var lastSound = "";
  var ctx;
  var gain;
  var audioArmed=false, fallbackPlayer, judgePlayer, judgePlaybackId=0, courtDraftKey="", courtDraft={type:5,text:"",ai:false};
  const courtTypes=["Ambiguous answer","Timing / technical issue","Unclear rules","The game's recording is correct","Basic etiquette","Other petty grievance","My partner looked to me for the answer","I was deliberately distracted","Snack crimes / double-dipping"];
  const judgeName="Milton Crank";
  function audioStatus(message) {
    const status=$("#audio-status");if(status)status.textContent=message;
  }
  function audioButton() {
    const b=$("#audio");if(!b)return;
    b.textContent=audioArmed?($("#mute").checked?"♫ Muted":"♫ Sound settings"):"♫ Enable sound";
    b.setAttribute("aria-pressed",String(audioArmed&&!$("#mute").checked));
  }
  function rememberAudio() {
    try { localStorage.setItem("snowAudio",JSON.stringify({vol:num("vol"),mute:$("#mute").checked,voice:$("#voice").checked})); } catch {}
  }
  function mediaClip(k) {
    if($("#mute").checked || num("vol")<=0)return;
    try {
      fallbackPlayer ||= new Audio();
      fallbackPlayer.preload="auto";
      fallbackPlayer.pause();
      fallbackPlayer.src="/audio/"+k+".wav";
      fallbackPlayer.volume=num("vol")/100;
      const play=fallbackPlayer.play();
      if(play?.catch)play.catch(()=>audioStatus("Sound was blocked. Check your media volume and sound settings."));
    }catch{audioStatus("Sound was blocked. Check your sound settings.");}
  }
  // The approved Milton recording is bundled locally; no generation request is made.
  function stopJudgeClip() {
    judgePlaybackId++;
    if(judgePlayer)judgePlayer.pause();
  }
  function playJudgeClip(fallback,clip="milton-angry",after=null,backup=null) {
    if(!audioArmed || !$("#voice").checked || $("#mute").checked || num("vol")<=0)return;
    stopJudgeClip();
    const id=judgePlaybackId;
    const recordedHost=clip.startsWith("professor-")?"Professor Bureaucracy":clip.startsWith("gentleman-")?"The Underwhelming Gentleman":clip.startsWith("sir-")?"Sir Absolutely Not":clip.startsWith("petty-")?"The Petty Commissioner":null;
    
    const failed=error=>{
      if(id!==judgePlaybackId)return;
      // A missing or damaged file falls back to an older recording, or skips to the
      // next line. A browser autoplay block does not: retrying cannot help there.
      if(error?.name==="AbortError")return;
      if(error?.name!=="NotAllowedError"){
        if(backup && backup!==clip){playJudgeClip(fallback,backup,after);return;}
        if(after){stopJudgeClip();after();return;}
      }
      audioStatus("Voice playback was blocked or unavailable. Select a host or replay the reaction to retry.");
    };
    try {
      judgePlayer ||= new Audio();
      judgePlayer.preload="auto";
      judgePlayer.src="/audio/"+clip+".mp3";
      judgePlayer.currentTime=0;
      judgePlayer.volume=num("vol")/100;
      judgePlayer.onerror=failed;
      judgePlayer.onended=()=>{if(id!==judgePlaybackId)return;if(clip==="milton_001")sockHearing=r?.court?.id||"";if(after)after();};
      audioStatus(recordedHost?"Playing "+recordedHost+".":"Playing Milton Crank's recorded voice.");
      const play=judgePlayer.play();
      if(play?.catch)play.catch(failed);
    }catch{failed();}
  }
  function activateAudio(test=false) {
    audioArmed=true;
    if(test) {
      $("#mute").checked=false;
      if(!num("vol"))$("#vol").value="65";
      rememberAudio();
    }
    unlock(); volume(); audioButton();
    if(test) {
      // Direct gesture plays a bundled file, independent of the AudioContext.
      mediaClip("win");
      audioStatus("Sound enabled. You should hear a chime. Select your host to hear their introduction.");
    }
  }

  var localGame = null, retryTimer, reconnectAttempts=0, remoteSeat;
  const localKey="snowed.single.v2";
  function storeLocal() { try { localStorage.setItem(localKey, JSON.stringify(localGame)); } catch {} }
  function readLocal() { try { return JSON.parse(localStorage.getItem(localKey)||"null"); } catch { return null; } }
  function loadSeat() { try { return JSON.parse(localStorage.getItem("seat")||"null"); } catch { return null; } }
  function clearSession() {
    clearTimeout(retryTimer);
    const old=socket; socket=null;
    old?.close();
    localGame=null;
    localStorage.removeItem(localKey);
    localStorage.removeItem("seat");
    stopJudgeClip();introHost=null;judgePicks={};judgeLast={};sockHearing="";r=null; last=""; lastSound=""; beat=""; lastBooRound="";lastTimerKey="";lastRecordedHostReaction=null; reconnectAttempts=0;
    if (modal.open) modal.close();
    lobby();
  }
  function receive(next) {
    stamp=Date.now()-next.now;
    const sig=JSON.stringify({...next,now:0});
    if(sig===last) return;
    last=sig;
    if(next.roundId!==r?.roundId || next.i!==r?.i) mine=-1;
    if(next.offline || next.manual || next.proposal || (r?.phase==="play" && next.phase==="play" && next.sent && !r.sent)){
      stopJudgeClip();
    }
    r=next; render();
  }
  function localRefresh() {
    if(!localGame) return;
    const before=localGame.phase+"|"+localGame.roundId+"|"+localGame.a?.join("|");
    SnowEngine.tick(localGame);
    if(before!==localGame.phase+"|"+localGame.roundId+"|"+localGame.a?.join("|")) storeLocal();
    receive(SnowEngine.view(localGame,0));
  }
  function startLocal(b) {
    if(typeof b.name!=="string" || !b.name.trim() || b.name.length>40) throw Error("Enter your name.");
    const state=SnowEngine.create(b);
    if(!state) throw Error("Check both names and game settings.");
    localGame=state; code=""; last=""; lastSound=""; mine=-1;
    SnowEngine.connection(localGame,0,true);
    storeLocal(); localRefresh();
  }
  setInterval(localRefresh,150);
  window.addEventListener("pagehide", () => { if(localGame){ SnowEngine.connection(localGame,0,false); storeLocal(); } });
  window.addEventListener("pageshow", () => { if(localGame){ SnowEngine.connection(localGame,0,true); storeLocal(); localRefresh(); } });

  function unlock() {
    if(!audioArmed)return;
    const AC=window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!ctx || ctx.state==="closed") {
        ctx = new AC();
        gain = ctx.createGain();
        gain.connect(ctx.destination);
        volume();
      }
      if (ctx.state !== "running") {
        const resume=ctx.resume();
        if(resume?.catch)resume.catch(()=>{});
      }
    } catch { /* Bundled audio remains available. */ }
  }
  function volume() {
    if (gain) gain.gain.value = $("#mute").checked ? 0 : num("vol") / 100;
    if (!num("vol") || $("#mute").checked || !$("#voice").checked) {
      stopJudgeClip();
    }
    if(judgePlayer)judgePlayer.volume=$("#mute").checked?0:num("vol")/100;

  }
  $("aside").oninput = () => {
    volume(); audioButton(); rememberAudio();
    if(fallbackPlayer){fallbackPlayer.volume=$("#mute").checked?0:num("vol")/100;if($("#mute").checked)fallbackPlayer.pause();}
  };
  try {
    const a=JSON.parse(localStorage.getItem("snowAudio")||"null");
    if(a){ $("#vol").value=a.vol; $("#mute").checked=!!a.mute; $("#voice").checked=a.voice!==false; }
  } catch {}
  var sounds = {
    count: [440],
    buzz: [135, 82],
    boo: [260, 220, 180, 122],
    laugh: [540, 380, 550, 370, 540],
    win: [392, 494, 587, 784],
    curse: [300, 283, 146, 93],
    heart: [440, 554, 659],
    crickets: [3200, 3300, 3200],
    go: [880],
    gavel: [96,72,110]
  };
  function sound(k) {
    if (!audioArmed || $("#mute").checked || !sounds[k]) return;
    if (!ctx || !gain || ctx.state!=="running") {mediaClip(k);return;}
    sounds[k].forEach((hz, i) => {
      const o = ctx.createOscillator(), a = ctx.createGain(), t = ctx.currentTime + i * 0.13;
      o.frequency.value = hz;
      o.type = k === "buzz" ? "sawtooth" : "sine";
      a.gain.setValueAtTime(0.12, t);
      a.gain.exponentialRampToValueAtTime(1e-3, t + 0.17);
      o.connect(a).connect(gain);
      o.start(t);
      o.stop(t + 0.18);
    });
  }
  // Milton's choices are derived from the shared hearing ID, not Math.random, so both
  // phones pick the same recording. Each choice is remembered for replays, and the
  // previous recording of the same kind is skipped whenever there is an alternative.
  var judgePicks={}, judgeLast={}, sockHearing="";
  function pickJudgeClip(court,kind,pool,detail="") {
    const key=(court.id||"")+":"+kind+":"+detail;
    if(judgePicks[key])return judgePicks[key];
    const options=pool.length>1?pool.filter(x=>x!==judgeLast[kind]):pool;
    let h=2166136261;
    for(const ch of key)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
    return judgePicks[key]=judgeLast[kind]=options[(h>>>8)%options.length];
  }
  function verdictPool(c) {
    const fined=Array.isArray(c.delta)&&c.delta.some(x=>x<0);
    if(c.finding==="favor")return ["milton_029",fined?"milton_033":"court_close_01"];
    // The engine's "fine" finding always rules against both players.
    if(c.finding==="fine")return fined?["milton_030","milton_033"]:["milton_030"];
    if(c.finding==="bonus")return ["milton_035"];
    return ["milton_032"];
  }
  // A reaction to what a player filed, never a finding about what really happened.
  function disputeClip(c,g) {
    if(!c || c.stage!=="verdict" || !Array.isArray(c.claims))return null;
    const pool=c.claims.flatMap(q=>
      q.type===0?["milton_013","milton_015"]:
      q.type===1&&g===5?["milton_019"]:
      q.type===2?["milton_023"]:
      q.type===6?["milton_012"]:
      q.type===7?["milton_024"]:
      q.type===8?["milton_027"]:[]);
    return pool.length?pickJudgeClip(c,"dispute",[...new Set(pool)]):null;
  }
  function waitingClip(c) {
    // "Player One. Your side." only when Player One is the one still to file.
    return pickJudgeClip(c,"wait",["court_wait_01","milton_011",...(c.submitted[0]?[]:["milton_007"])]);
  }
  function closingClip(c) {
    if(!c.verdict)return pickJudgeClip(c,"close",["court_close_01","milton_039"]);
    // The missing-sock callback needs its setup to have been heard in this hearing.
    if(sockHearing && sockHearing===c.id)return pickJudgeClip(c,"close",["milton_040"]);
    return pickJudgeClip(c,"close",["milton_038","milton_039"]);
  }
  function announceVerdict() {
    const c=r.court,clip=verdictClip(c,r.w),reaction=disputeClip(c,r.g);
    if(!clip){audioStatus("Milton’s exact ruling is displayed on screen.");return;}
    const rule=()=>{if(r?.court?.id===c.id && r.court.stage==="verdict")playJudgeClip(c.verdict,clip,null,"court_close_01");};
    if(reaction)playJudgeClip("",reaction,rule);else rule();
  }
  // Keep the recorded reaction aligned with the actual rules-based finding.
  function verdictClip(c,w) {
    // The actual ruling category comes from the same engine that writes its finding.
    // Unknown/older sessions, AI rulings and unavailable recordings remain on-screen.
    if(!c || c.source!=="Rules-based" || c.stage!=="verdict" || !c.verdict)return null;
    if(["favor","fine","bonus","dismissed"].includes(c.finding))return pickJudgeClip(c,"verdict",verdictPool(c),c.finding);
    if(c.finding==="timing")return "verdict_timing_01";
    if(c.finding==="etiquette")return "verdict_etiquette_01";
    if(c.finding==="ambiguity"){
      // This particular joke says the challenger lost. Don't accuse a winner or a tie.
      if(!Array.isArray(w)||w.length!==2||w.filter(Boolean).length!==1||!c.claims||c.claims.length!==2)return null;
      const challengers=c.claims.map((q,i)=>[0,2].includes(q.type)?i:-1).filter(i=>i!==-1);
      if(challengers.length===1 && w[challengers[0]]===false)return "verdict_ambiguous_01";
    }
    return null;
  }
  var currentJudgeOpening="milton-angry";
  function openingClip() {
    // The original recording jokes about counting: reserve it for a numerical
    // round where neither player succeeded, rather than an unrelated complaint.
    const countingFailure=r.g===7 && Array.isArray(r.answered) && r.answered.every(Boolean) &&
      Array.isArray(r.w) && !r.w.some(Boolean) && !r.passed?.some(Boolean);
    return pickJudgeClip(r.court,"open",["court_open_02","milton_001","milton_003",...(countingFailure?["milton-angry"]:[])]);
  }
  const pleaClip=c=>pickJudgeClip(c,"plea",["court_plea_01","milton_006"]);
  // Choose even while this phone is silent, so both phones share the same history.
  function primeCourtClips() {
    const c=r.court;
    if(c?.stage==="pleas"){
      if(c.submitted.some(Boolean))waitingClip(c);
      else{currentJudgeOpening=openingClip();pleaClip(c);}
    }else if(c?.stage==="verdict"){disputeClip(c,r.g);verdictClip(c,r.w);}
  }
  function announceCourtOpening() {
    const hearing=r.court.id;
    playJudgeClip("Milton Crank presiding. State your cases, please.",currentJudgeOpening,()=>{
      if(r?.court?.id===hearing && r.court.stage==="pleas" && !r.court.submitted.some(Boolean))
        playJudgeClip("One person talks, the other person experiences silence.",pleaClip(r.court),null,"court_plea_01");
    },"court_open_02");
  }
  // Recordings only supplement the real game data; rules and exact scores stay readable.
  const recordedHostPrefix=v=>v?.c?.host===0?"professor":v?.c?.host===1?"gentleman":v?.c?.host===2?"sir":v?.c?.host===3?"petty":null;
  const recordedHostVariants={intro:2,win:2,wrong:2,timer:2,boo:2,wheel:2,champion:2,tie:2};
  var recordedHostLast={}, lastBooRound="", lastTimerKey="", lastRecordedHostReaction=null;
  var introHost=null;
  try{
    const history=JSON.parse(localStorage.getItem("snowHostHistory")||"{}");
    for(const [key,value] of Object.entries(history||{})){
      if(/^(professor|gentleman|sir|petty):(intro|win|wrong|timer|boo|wheel|champion|tie)$/.test(key)&&[1,2].includes(value))recordedHostLast[key]=value;
    }
  }catch{}
  function recordedHostEvent(v) {
    if(!v || !recordedHostPrefix(v) || v.locked || v.offline || v.manual || v.proposal || v.court)return null;
    if(v.phase==="ready")return "intro";
    if(v.phase==="result"){
      if(!Array.isArray(v.w)||!Array.isArray(v.passed)||v.passed.some(Boolean))return null;
      if(v.w.some(Boolean)){
        // Professor’s successful-answer jokes refer to actual knowledge, not reflex or personal games.
        if([0,3].includes(v.c.host) && (![0,2,3,4,6,7].includes(v.g) || !v.answered?.some(Boolean)))return null;
        return "win";
      }
      // No winner is not necessarily an incorrect answer: laughs may tie,
      // reflex games may time out, and personal prompts may be declined.
      if(![0,2,3,4,6,7].includes(v.g) || !Array.isArray(v.answered) || !v.answered.every(Boolean))return null;
      return "wrong";
    }
    if(v.phase==="event" && Number.isInteger(v.event) && v.event>=0)return "wheel";
    if(v.phase==="done" && Array.isArray(v.score)&&v.score.length===2)return v.score[0]===v.score[1]?"tie":"champion";
    return null;
  }
  function recordedHostClip(event,v) {
    const prefix=recordedHostPrefix(v);
    if(!prefix || !recordedHostVariants[event])return null;
    const key=prefix+":"+event;
    let i=((recordedHostLast[key]||0)%2)+1;
    // The second wrong-answer line implies a factual answer, so only use it for question games.
    if(event==="wrong" && ![0,2,3,4,6,7].includes(v.g))i=1;
    recordedHostLast[key]=i;
    try{localStorage.setItem("snowHostHistory",JSON.stringify(recordedHostLast));}catch{}
    return prefix+"-"+event+"_0"+i;
  }
  function introduceHost(host) {
    if(!audioArmed||!$("#voice").checked||$("#mute").checked||num("vol")<=0)return false;
    const clip=recordedHostClip("intro",{c:{host}});
    if(!clip)return false;
    playJudgeClip("",clip);
    introHost=host;
    return true;
  }
  function playRecordedHost(event,v,fallback=v.line) {
    if(!audioArmed||!$("#voice").checked||$("#mute").checked||num("vol")<=0)return;
    const clip=recordedHostClip(event,v);
    if(!clip)return;
    lastRecordedHostReaction={round:v.roundId,host:v.c.host,event,clip,fallback};
    playJudgeClip(fallback,clip);
  }
  function recordedHostTimer(v,t) {
    return !!recordedHostPrefix(v) && v.phase==="play" && !v.court && !v.locked && !v.offline && !v.manual && !v.proposal && !v.sent && [0,2,3,4,6,7].includes(v.g) && !(v.g===2 && v.i===v.role) && !v.clue && Number.isFinite(v.end) && t===10;
  }
  function courtPanel() {
    const c=r.court,i=r.i;
    const key=r.roundId+":"+i;
    if(courtDraftKey!==key){courtDraftKey=key;courtDraft={type:5,text:"",ai:false};}
    const head='<div class="court-heading"><small>PETTY COURT</small><h2>Milton Crank</h2><p class="muted">An unnecessarily irritated etiquette referee</p></div>';
    if(c.stage==="pleas"){
      const status='<div class="court-status">'+r.names.map((n,j)=>'<span>'+esc(n)+(c.submitted[j]?' • Filed':' • Preparing case')+'</span>').join('')+'</div>';
      if(c.submitted[i])return '<div class="court">'+head+status+'<h3>Case filed.</h3><p>Waiting for your opponent. The question cannot advance yet.</p>'+btn("court-cancel","Withdraw hearing","alt")+'</div>';
      return '<div class="court">'+head+status+'<p>State your version of events. Both sides will be heard before the verdict.</p>'+select("court-type","Grounds of objection",courtTypes,courtDraft.type)+'<label for="court-text">Your side</label><textarea id="court-text" maxlength="480" rows="4" placeholder="Your very important complaint…">'+esc(courtDraft.text)+'</textarea>'+'<p class="muted">Milton can award or deduct points. Court rulings are final.</p>' +btn("court-submit","File my case","hot")+btn("court-cancel","Never mind • back to game","alt")+'</div>';
    }
    if(c.stage==="deliberating")return '<div class="court">'+head+'<h3>The Court is deliberating…</h3><p>Milton is looking for a reason to be annoyed. Please hold.</p>'+btn("court-cancel","Withdraw hearing","alt")+'</div>';
    if(c.stage==="verdict"){
      return '<div class="court">'+head+'<div class="court-stamp">VERDICT</div><p>'+esc(c.verdict)+'</p><small>'+esc(c.source)+' • '+(c.delta||[0,0]).map((v,j)=>esc(r.names[j])+': '+(v>0?'+':'')+v).join(' / ')+'</small>'+(verdictClip(c,r.w)?btn("court-reaction","Replay Milton’s reaction","alt"):"")+(c.claims?'<details><summary>View both statements</summary>'+c.claims.map((q,j)=>'<p><b>'+esc(r.names[j])+'</b> — '+esc(courtTypes[q.type])+': '+esc(q.text)+'</p>').join('')+'</details>':'')+(c.ack?'<p>Waiting for the other player to continue.</p>':btn("court-done","Accept and return to game"))+'</div>';
    }
    return '';
  }
  function courtEntry() {
    if(!r.court)return '<div class="court-invite"><span>Dispute the result?</span>'+btn("court-open","⚖ Call Milton Crank","court-button")+'</div>';
    if(r.court.stage==="closed" && r.court.verdict)return '<details class="court-closed"><summary>Court verdict</summary><p>'+esc(r.court.verdict)+'</p>'+'</details>';
    return "";
  }
  function hostChoices(host) {
    const selected=host>=0&&host<4?host:0;
    return '<fieldset><legend>Choose your host</legend><input type="hidden" id="host" value="'+selected+'"><div class="host-choices">'+hosts.slice(0,4).map((name,i)=>'<button type="button" data-action="choose-host" data-host="'+i+'" aria-pressed="'+(i===selected)+'" class="'+(i===selected?'on':'')+'">'+esc(name)+'</button>').join('')+'</div><p class="muted">Judge Milton Crank presides over disputes, whichever host you choose.</p></fieldset>';
  }
  function settings(c) {
    const group = (k, t, items) => "<details><summary>" + t + "</summary><p class=muted>0 disables \u2022 5 most frequent</p>" + items.map((x, i) => input(k + i, x, c[k][i], "number", "min=0 max=5")).join("") + "</details>";
    return select("preset", "Preset", presets, c.preset) + hostChoices(c.host) + select("onlygame", "Play", ["Mixed games", ...titles.map(t=>t==="Straight Face Duel"?"Pickup Line / Straight Face Duel":t)], c.games.filter(Boolean).length===1 ? c.games.findIndex(Boolean)+1 : 0) + select(
      "len",
      "Length",
      ["15 minutes", "30 minutes", "60 minutes", "Round limit", "Endless"],
      c.rounds ? 3 : [15, 30, 60, 999, 0].indexOf(c.minutes)
    ) + input(
      "rounds",
      "For round limit",
      c.rounds || 12,
      "number",
      "min=1 max=999"
    ) + "<details><summary>Fine-tune the evening</summary>" + ["humor", "flirt", "chaos"].map(
      (k, i) => select(
        k,
        ["Absurdity", "Flirtiness", "Chaos"][i],
        ["Low", "Medium", "High"],
        c[k]
      )
    ).join("") + input("timer", "Clock % (50\u2013200)", c.timer, "number") + group("games", "Games", titles) + group("topics", "Trivia categories", categories) + group("wheel", "Wheel \u2022 sips off by default", wheel) + "</details>";
  }
  function read() {
    let c = config(num("preset"));
    for (let k of ["host", "humor", "flirt", "chaos", "timer"]) c[k] = num(k);
    for (let k of ["games", "topics", "wheel"])
      c[k] = c[k].map((_, i) => num(k + i));
    c.minutes = [15, 30, 60, 0, 0][num("len")];
    c.rounds = num("len") === 3 ? num("rounds") : 0;
    if (!valid(c) || num("len") === 3 && !c.rounds)
      throw Error(
        "Check clock, rounds and weights. Enable at least one choice in each group."
      );
    return c;
  }
  function lobby() {
    if(window.SNOW_STATIC_ONLY) mode="single";
    const join = mode === "join";
    main.innerHTML = `<svg viewBox="0 0 110 125" fill="none" stroke="#ff75bc" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M9 37H99L54 83Z M54 83V113M32 114H76"/><path stroke="#ffcb69" d="M23 50H84M62 57L91 12"/><circle cx="79" cy="29" r="8" fill="#f65f99"/><path stroke="white" stroke-width="2" d="M27 4V28M15 16H39M18 7L36 25M18 25L36 7"/></svg><small>After dark \u2022 Table for two</small><h1>Snowed In<br><em>&amp; Unsupervised</em></h1><p>An Unnecessarily Competitive Couples Game</p><section><div class=row>` + (window.SNOW_STATIC_ONLY?["single"]:["single", "create", "join"]).map(
      (x, i) => btn(x, ["One phone", "Host", "Join"][i], mode === x ? "on" : "")
    ).join("") + "</div>" + input(
      "name",
      "Your name",
      "",
      "text",
      "maxlength=40 required autocomplete=off"
    ) + (mode === "single" ? input("partner", "Partner\u2019s name", "", "text", "maxlength=40 required autocomplete=off") : "") + (join ? input("room", "Room code", "", "text", "maxlength=8") : "<div id=config>" + settings(draft) + "</div>") + btn(
      "start",
      join ? "Join table" : mode === "single" ? "Start the show" : "Create private room",
      "hot"
    ) + "<div id=err></div></section>"+(window.SNOW_STATIC_ONLY?'<p class="muted">This version plays locally on one phone. For separate phones, <a href="https://snowed-in-unsupervised.rdearry.workers.dev/">open the original online game</a>.</p>':"")+"<p class=muted>Adults only \u2022 Fictional points \u2022 Skip any personal prompt. Cocktails always optional.</p>";
  }
  function send(type, value = null) {
    if(!r) return;
    if(localGame){
      SnowEngine.tick(localGame);
      SnowEngine.act(localGame,0,{i:r.i,roundId:r.roundId,phase:r.phase,eventId:crypto.randomUUID(),type,value});
      storeLocal(); localRefresh(); return;
    }
    if (socket?.readyState === 1)
      socket.send(
        JSON.stringify({
          i: r.i,
          roundId: r.roundId,
          phase: r.phase,
          eventId: crypto.randomUUID(),
          type,
          value
        })
      );
  }
  function connect() {
    if (localGame) return localRefresh();
    const seat = loadSeat();
    if (!seat) return lobby();
    remoteSeat=seat; code=seat.code;
    main.innerHTML='<section class=center><h2>Connecting to your table…</h2><p>Room '+esc(code)+'</p>'+btn("leave","Return to lobby")+'</section>';
    const w = socket = new WebSocket(location.origin.replace(/^http/, "ws") + "/api/" + code, seat.key);
    let openTimer=setTimeout(()=>{if(w===socket&&w.readyState!==1)w.close();},9000);
    w.onmessage = (e) => {
      if (w !== socket) return;
      clearTimeout(openTimer); reconnectAttempts=0;
      try { receive(JSON.parse(e.data)); } catch (err) { console.error(err); }
    };
    w.onclose = (e) => {
      clearTimeout(openTimer);
      if (w !== socket) return;
      last = "";
      if(modal.open) modal.close();
      reconnectAttempts++;
      const terminal=e.code===4000 || e.code===4001;
      main.innerHTML = "<section><h2>" + (e.code===4000?"Seat open elsewhere":e.code===4001?"Room expired":"Connection interrupted") + "</h2><p>Your room code is "+esc(code)+".</p>" + btn("retry","Reconnect now","hot")+btn("leave","Return to lobby")+"</section>";
      if(!terminal && reconnectAttempts<5) retryTimer=setTimeout(()=>{if(socket===w) connect();},Math.min(8000,1200*reconnectAttempts));
    };
    w.onerror = ()=>{};
  }
  function popup(html) {
    $("article").innerHTML = html;
    if (!modal.open) modal.showModal();
  }
  function panel() {
    const { phase: p, i, names, g, prompt: q } = r, name = esc(names[i]);
    if (r.locked)
      return "<div class=center><p>Private handoff</p><h2>Pass to " + name + "</h2>" + btn("open", "I\u2019m " + names[i], "hot") + "</div>";
    if (r.proposal) {
      const v = r.proposal.value;
      return r.proposal.by === i ? "<p>Waiting for agreement\u2026</p>" : "<h2>" + esc(names[r.proposal.by]) + " proposes " + (v === "pause" ? r.manual ? "resuming" : "a pause" : v === "end" ? "ending the match" : "new settings") + "</h2>" + (typeof v === "object" ? "<fieldset disabled>" + settings(v) + "</fieldset>" : "") + btn("yes", "Agree", "hot") + btn("no", "Decline");
    }
    if (r.manual) return "<h2>Intermission</h2>";
    if(p==="result"&&r.court&&r.court.stage!=="closed")return courtPanel();
    if (r.ready && ["event", "ready", "result"].includes(p) || r.sent)
      return "<h2>Locked in</h2>Waiting for " + esc(names[1 - i]) + "\u2026" + (p==="result"?courtEntry():"");
    if (p === "ready") {
      return (r.curse ? "<p>Curse \u2022 \u22121.5 seconds</p>" : "") + input(
        "bet",
        "Wager \u2022 0 to " + r.score[i],
        0,
        "number",
        "min=0 max=" + r.score[i]
      ) + (r.score[i] >= 2 ? input("duel", "Offer 2-point duel (both must opt in)", "", "checkbox") : "") + '<label>Secret power<select id=power><option value="">Save for later</option>' + powers.map(
        (x, j) => r.inv[j] ? '<option value="' + j + '" ' + (j === 2 && r.blocked ? "disabled" : "") + ">" + x + " \xD7" + r.inv[j] + "</option>" : ""
      ).join("") + "</select></label><div class=muted id=effect></div>" + btn("ready", "Ready \u2022 " + names[i], "hot");
    }
    if (p === "count") return '<div class="center big" id=clock></div>';
    if (p === "play") {
      return "<div class=row><small>" + name + "</small><span id=clock></span></div><h2>" + esc(q.q) + "</h2>" + (r.hint ? "<p>Insider \u2022 " + esc(r.hint) + "</p>" : "") + (g === 0 ? "<p>" + (mine < 0 ? "Choose yours" : "Predict " + esc(names[1 - i])) + "</p>" : "") + (r.clue ? btn("clue", "Clue memorised \u2022 hand over", "hot") : g === 5 ? "<button id=tap data-action=a0>Wait\u2026</button>" : q.options.map((x, j) => btn("a" + j, x, "pick")).join("")) + (g === 8 ? btn("pass", "Pass without penalty", "hot") : "") + btn("boo", "Boo \u2022 replace prompt", "alt");
    }
    if (p === "done") return btn("rematch", "Play again", "hot") + btn("leave", "Return to lobby", "alt");
    if (p === "event")
      return btn("neutral", "Continue", "hot") + btn("neutral", "Pass freely", "alt");
    if (p === "result")
      return "<p>" + esc(r.answer) + "</p>" + names.map(
        (x, j) => "<div>" + esc(x) + " \u2022 " + (r.passed[j] ? "Passed" : r.w[j] ? "Hit" : "Miss") + " " + (r.power[j] != null ? " \xB7 " + powers[r.power[j]] : "") + "</div>"
      ).join("") + courtEntry() + "<details><summary>Custom Card Paradox \u2022 3 pts</summary><p>Anyone can draw it, including you. No names. Cards stay in the deck. " + r.cards + " / 100</p>" + select("kind", "Template", templates) + input("card", "Prompt", "", "text", "maxlength=120") + btn("buy", "Add to deck") + "</details><p>Rate & continue \u2022 " + name + "</p><div class=row>" + btn("down", "Less") + btn("neutral", "Next", "hot") + btn("up", "More") + "</div>";
    return btn("leave", "Play again", "hot");
  }
  function spinner() {
    const total = r.c.wheel.reduce((a, b) => a + b, 0);
    let pct = 0, mid = 0;
    const segments = r.c.wheel.map((w, i) => {
      const start = pct;
      pct += 360 * w / total;
      if (i === r.event) mid = (start + pct) / 2;
      return [
        "#f55ca6",
        "#674bb6",
        "#ffac52",
        "#ac316a",
        "#4b2477",
        "#f1ca66",
        "#5699b1",
        "#cc5de7",
        "#df7245"
      ][i] + " " + start + "deg " + pct + "deg";
    });
    return '<div class=center>\u25BC<div class="center disc" style="background:conic-gradient(' + segments.join(",") + ");--turn:" + (1440 - mid) + 'deg"></div></div>';
  }
  function render() {
    if(r?.phase==="result"&&$("#court-text")&&courtDraftKey===r.roundId+":"+r.i){
      courtDraft={type:num("court-type"),text:val("court-text"),ai:!!$("#court-ai")?.checked};
    }
    if(modal.open) modal.close();
    const p = r.phase, done = p === "done", displayedDelta=r.court?.delta||r.delta;
    if (p === "waiting") {
      main.innerHTML = "<section class=center><small>Private room code</small><div class=big>" + code + "</div>Open this site on the other device and choose Join.</section>" + btn("leave", "Exit");
      return;
    }
    main.innerHTML = "<div class=row><small>" + (r.single ? "Pass & play" : code) + " \xB7 Round " + (r.n + (["result", "event", "done"].includes(p) ? 0 : 1)) + (r.c.rounds ? " / " + r.c.rounds : "") + "</small><span id=session></span></div><div class=row>" + r.names.map(
      (x, i) => "<div class=score>" + esc(x) + "<strong>" + r.score[i] + (displayedDelta ? "<small class=big> " + (displayedDelta[i] >= 0 ? "+" : "") + displayedDelta[i] + "</small>" : "") + "</strong><span class=muted>" + r.awards[i] + " \xB7 \u{1F525} " + r.streak[i] + "</span></div>"
    ).join("") + "</div><section>" + (r.offline ? "<h2>Paused \u2022 waiting for reconnect</h2>" : (p === "event" && r.event >= 0 ? spinner() : "") + "<small>" + esc(hosts[r.c.host]) + "</small><h2>" + (done ? "Last orders" : p === "event" ? r.event < 0 ? "Custom Card Paradox" : "Wheel of consequences" : r.title) + "</h2><div class=host>" + esc(r.line) + "</div>" + (!r.locked ? (r.court?.stage==="pleas"?btn("replay","♫ Replay Milton","audio-replay"):"") + (recordedHostEvent(r)&&!(p==="ready"&&r.n>0)?btn("host-reaction","♫ Replay host reaction","audio-replay"):"") : "") + (r.bets ? "<p class=muted>Stakes \xB7 " + r.bets.join(" / ") + (r.duel ? " + duel" : "") + "</p>" : "") + panel()) + "</section>" + (done ? "" : "<nav>" + btn("rules", "Rules") + (!r.locked && !r.offline && !r.proposal && !(r.court && r.court.stage!=="closed") && ["ready", "result", "event"].includes(p) ? btn("pause", r.manual ? "Resume" : "Pause") + (["ready","result"].includes(p) ? btn("settings", "Games & settings") : "") + btn("end", "End") : "") + btn("leave", "Lobby") + "</nav>");
    const id = r.roundId + ":" + r.c.host + ":" + p + (r.court?.stage||"") + (r.court?.stage==="pleas" && r.court.submitted.some(Boolean) ? ":waiting" : "");
    primeCourtClips();
    if (lastSound !== id && audioArmed && !r.locked && !r.offline && !r.manual && !r.proposal) {
      lastSound = id;
      if(r.court?.stage!=="pleas" && !(p==="ready" && r.n===0 && introHost===r.c.host))stopJudgeClip();
      const hostEvent=recordedHostEvent(r);
      if(r.court?.stage==="pleas"){
        if(r.court.submitted.some(Boolean))playJudgeClip("I have one statement. I need two.",waitingClip(r.court),null,"court_wait_01");
        else{sound("gavel");announceCourtOpening();}
      }
      else if(r.court?.stage==="verdict"){
        sound("gavel");
        announceVerdict();
      }
      else if(p==="result" && r.court?.stage==="closed"){playJudgeClip("We're done. Please move on.",closingClip(r.court),null,"court_close_01");}
      else if(hostEvent==="intro"){
        // Only introduce the host once per match/device. Never greet again each round.
        if(r.n===0 && introHost!==r.c.host)introduceHost(r.c.host);
      }
      else if(hostEvent)playRecordedHost(hostEvent,r);
      if (p === "count") {stopJudgeClip();}
      if (p === "result"&&!r.court)
        sound(r.g === 1 ? "laugh" : r.w.some(Boolean) ? "win" : "crickets");
      if (p === "event") sound(r.event === 1 ? "heart" : "curse");
      if (done) sound("win");
    }
    // Boo confirmation can arrive without changing the phase; react once to the confirmed event.
    if(recordedHostPrefix(r) && audioArmed && !r.locked && !r.offline && !r.manual && !r.proposal && !r.court && r.hostEvent==="boo" && p==="play" && lastBooRound!==r.roundId){
      lastBooRound=r.roundId;playRecordedHost("boo",r,r.line);
    }
    update();
  }
  var beat = "";
  function update() {
    if (!r || !$("section") || r.offline || r.manual) return;
    const now = Date.now() - stamp;
    if (r.stop && $("#session"))
      $("#session").textContent = Math.max(0, Math.ceil((r.stop - now) / 6e4)) + " min left";
    if (!$("#clock")) return;
    const count = r.phase === "count", t = Math.max(0, Math.ceil(((count ? r.until : r.end) - now) / 1e3));
    $("#clock").textContent = count ? t || "\u2733" : t + "s";
    const timerKey=r.roundId+":"+r.i;
    if(recordedHostTimer(r,t) && lastTimerKey!==timerKey && audioArmed && $("#voice").checked && !$("#mute").checked && num("vol")>0){
      lastTimerKey=timerKey;playRecordedHost("timer",r,"Ten seconds remaining.");
    }
    if (count && beat !== r.roundId + t) {
      beat = r.roundId + t;
      sound("count");
    }
    if ($("#tap")) {
      const d = r.prompt.signal - now;
      if (d <= 0 && !$("#tap").className) {
        $("#tap").className = "go";
        sound("go");
      }
      $("#tap").textContent = d <= 0 ? "GO" : d < 450 ? "Hold\u2026" : d < 850 ? "G00" : d < 1300 ? "GLOW" : "Wait\u2026";
    }
    for (const b of document.querySelectorAll(
      'button[data-action^="a"],button[data-action="clue"]'
    ))
      b.disabled = now < r.freeze;
  }
  setInterval(update, 35);
  document.addEventListener("change", (e) => {
    if (e.target.id === "preset"){
      const host=num("host"), next=config(num("preset"));
      next.host=Number.isInteger(host)&&host>=0&&host<4?host:0;
      $("#config").innerHTML=settings(next);
    }
    if(e.target.id==="onlygame") {
      const game=num("onlygame")-1;
      const weights=game<0?config(num("preset")).games:titles.map((_,i)=>i===game?5:0);
      weights.forEach((v,i)=> {const el=$("#games"+i); if(el)el.value=v;});
    }
    if(/^games\d+$/.test(e.target.id)) {
      const chosen=titles.map((_,i)=>num("games"+i)).map((v,i)=>v?i:-1).filter(i=>i>=0);
      $("#onlygame").value=chosen.length===1?chosen[0]+1:0;
    }
    if (e.target.id === "power")
      $("#effect").textContent = effects[val("power")] || "";
  });
  document.addEventListener("click", async (e) => {
    const el=e.target.closest?.("button") || e.target, a=el.dataset.action;
    if(audioArmed)unlock();
    if(el.id==="audio"){
      const first=!audioArmed;
      $("aside").hidden=!$("aside").hidden;
      if(first){$("aside").hidden=false;activateAudio(false);if(r&&!r.locked&&!r.offline){lastSound="";render();}}
      else audioButton();
      return;
    }
    if(a==="choose-host"){
      const chosen=Number(el.dataset.host);
      if(!Number.isInteger(chosen)||chosen<0||chosen>=4||!$("#host"))return;
      $("#host").value=String(chosen);
      for(const b of document.querySelectorAll('button[data-action="choose-host"]')){
        const on=Number(b.dataset.host)===chosen;
        b.className=on?"on":"";b.setAttribute("aria-pressed",String(on));
      }
      if(!r)draft.host=chosen;
      activateAudio(false);
      introduceHost(chosen);
      return;
    }
    if(a==="host-reaction"){
      activateAudio(false);
      const event=recordedHostEvent(r);
      if(event){
        if(lastRecordedHostReaction?.round===r.roundId && lastRecordedHostReaction.host===r.c.host && lastRecordedHostReaction.event===event)
          playJudgeClip(lastRecordedHostReaction.fallback,lastRecordedHostReaction.clip);
        else playRecordedHost(event,r);
      }
      return;
    }
    if(a==="court-reaction"){
      activateAudio(false);
      if(r?.court?.stage==="verdict")announceVerdict();
      return;
    }
    if(a==="replay"){
      activateAudio(false);
      if(r?.court?.stage==="pleas"){
        const clip=r.court.submitted.some(Boolean)?waitingClip(r.court):currentJudgeOpening;
        playJudgeClip("",clip,null,r.court.submitted.some(Boolean)?"court_wait_01":"court_open_02");
      }
      return;
    }
    if (el.id === "close") modal.close();
    if (!a) return;
    try {
      if (["single", "create", "join"].includes(a)) {
        mode = a;
        lobby();
        return;
      }
      if (a === "retry") { clearTimeout(retryTimer); reconnectAttempts=0; const old=socket;socket=null;old?.close();connect();return; }
      if (a === "leave") {
        if(r && !["waiting","done"].includes(r.phase) && !confirm("Leave this match and return to the lobby?")) return;
        clearSession(); return;
      }
      if (a === "rematch") {
        if(localGame){ const b={create:true,single:true,name:r.names[0],partner:r.names[1],c:r.c}; clearSession(); startLocal(b); }
        else { draft=r.c; clearSession(); mode="create"; lobby(); }
        return;
      }
      if (a === "start") {
        const name=val("name")?.trim()||"";
        const partner=val("partner")?.trim()||"";
        if(!name || name.length>40)throw Error("Please enter your name.");
        if(mode==="single" && (!partner || partner.length>40))throw Error("Please enter your partner’s name.");
        activateAudio(false);
        // The click itself unlocks the same player used for later recorded dialogue.
        if(mode!=="join"){
          const chosen=num("host");
          // A lobby introduction already counts, even if the player spent time configuring the match.
          if(introHost!==chosen)introduceHost(chosen);
        }
        else if(mode==="join"&&!judgePlayer){judgePlayer=new Audio();judgePlayer.src="/audio/heart.wav";judgePlayer.volume=$("#mute").checked?0:num("vol")/100;judgePlayer.play()?.catch(()=>{});}
        const create = mode !== "join";
        if(mode==="single") { startLocal({create:true,single:true,name,partner,c:read()}); return; }
        code = create ? Array.from(
          crypto.getRandomValues(new Uint8Array(4)),
          (x) => x.toString(16).padStart(2, "0")
        ).join("").toUpperCase() : val("room").trim().toUpperCase();
        if (!/^[A-F0-9]{8}$/.test(code))
          throw Error("Enter the eight-character room code.");
        const b = {
          create,
          single: mode === "single",
          name,
          partner,
          c: create ? read() : null
        };
        el.disabled = true;
        const res = await fetch("/api/" + code, {
          method: "POST",
          body: JSON.stringify(b), headers:{"Content-Type":"application/json"}
        });
        if(res.status===404 || res.status===503 || res.headers.get("content-type")?.includes("text/html")) throw Error("Two-phone rooms need the Cloudflare Room Worker. One-phone play works here without a server.");
        if (!res.ok)
          throw Error(
            "Check names and room code. Both seats may already be taken."
          );
        localStorage.seat = JSON.stringify({
          code,
          ...await res.json()
        });
        connect();
        return;
      }
      if(a==="court-open"){activateAudio(false);send("court_open");return;}
      if(a==="court-submit"){
        const statement=val("court-text")?.trim();
        if(!statement)throw Error("Tell the Court your side in one sentence.");
        courtDraft={type:num("court-type"),text:statement,ai:!!$("#court-ai")?.checked};
        send("court_submit",courtDraft);return;
      }
      if(a==="court-cancel"){send("court_cancel");return;}
      if(a==="court-done"){send("court_done");return;}
      if (a === "rules") {
        popup(
          "<h2>" + r.title + "</h2>" + esc(r.rules) + "<p>Hit +3, plus 1 from your third straight hit. Win or lose your wager. A mutual duel moves 2 points on a split result. Missed deadlines count as misses.</p>" + powers.map((p, i) => "<p>" + p + " \u2022 " + effects[i] + "</p>").join("")
        );
        return;
      }
      if (a === "settings") {
        popup(
          "<div id=config>" + settings(r.c) + "</div>" + btn("apply", "Propose changes", "hot")
        );
        return;
      }
      if (a === "apply") {
        send("request", read());
        modal.close();
        return;
      }
      if (a === "pause" || a === "end") {
        send("request", a);
        return;
      }
      if (a === "yes" || a === "no") {
        send("vote", a === "yes");
        return;
      }
      if (a === "ready") {
        let bet = num("bet"), duel = !!$("#duel")?.checked;
        if (!Number.isInteger(bet) || bet < 0 || bet + (duel ? 2 : 0) > r.score[r.i])
          throw Error("Keep your wager and duel within your balance.");
        send(a, { bet, duel, power: val("power") === "" ? null : num("power") });
        return;
      }
      if (a === "buy") {
        let text = val("card").trim();
        if (r.cards >= 100 || r.score[r.i] < 3 || !text || targetsPlayer(text, r.names))
          throw Error(
            "Use a nameless prompt, 3 points and an available deck slot."
          );
        send("card", { text, kind: num("kind") });
        el.disabled = true;
        return;
      }
      if (["down", "neutral", "up"].includes(a)) {
        send("next", ["down", "neutral", "up"].indexOf(a) - 1);
        return;
      }
      if (/^a\d+$/.test(a)) {
        const v = +a.slice(1);
        if (r.g === 0 && mine < 0) {
          mine = v;
          render();
          return;
        }
        if (r.g === 5 && Date.now() - stamp < r.prompt.signal) sound("buzz");
        send("answer", r.g === 0 ? [mine, v] : v);
        return;
      }
      if (a === "boo") sound("boo");
      send(a);
    } catch (err) {
      el.disabled = false;
      alert(err.message);
    }
  });
  audioButton();
  localGame=readLocal();
  if(localGame && localGame.single && localGame.expires>Date.now()){
    SnowEngine.connection(localGame,0,true);storeLocal();localRefresh();
  }else{localGame=null;if(window.SNOW_STATIC_ONLY)lobby();else connect();}
})();
