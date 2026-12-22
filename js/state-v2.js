/* CGPA Bachao! — game state + V2 (best save, challenge, missions, zen, events). Made by Mr. Stranger */
"use strict";
/* ================= Game state ================= */
var W=960,H=540,DPR=1;
/* VIEW = proportional world zoom on PC: the logical world stays
   ~505 units tall, so a taller desktop stage renders character,
   obstacles and background bigger and crisp (never stretched),
   while the wider stage shows more road ahead. VIEW=1 on phones,
   so mobile gameplay/rendering is exactly as before. */
var VIEW=1,CSSW=960,CSSH=540,camZoom=1;
var REDUCED_MOTION=!!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
var state="menu"; /* menu | playing | paused | over */
var player, obstacles, pickups, particles, floaters, projectiles, trail;
var speed, distPx, credits, bonus, shield, semester, runTime;
var bgX, spawnIn, pickupIn, warnIn, warnT, freezeT, ghostT, magnetT, invT, powerCdT, shakeT, dustIn;
var eventIn=14, eventT=0, eventKind="", dimT=0, calmIn=7, zenBumpT=0, missionDistAcc=0;
var bestCgpa=0, bestCredits=0, lastReason="", duckHeld=false, duckUntil=0, menuPhase=0, lastPopCgpa=2;
var pBox={x:0,y:0,w:0,h:0};

function reset(){
  player={ y:0, vy:0, jumps:0, phase:0, squash:1 };
  obstacles=[]; pickups=[]; particles=[]; floaters=[]; projectiles=[]; trail=[];
  speed=340; distPx=0; credits=0; bonus=0; shield=false; semester=1; runTime=0;
  bgX=0; spawnIn=520; pickupIn=380; warnIn=22; warnT=0; dustIn=0;
  freezeT=0; ghostT=0; magnetT=0; invT=0; powerCdT=0; shakeT=0; duckHeld=false; lastPopCgpa=2;
  eventIn=zenMode?20:(12+Math.random()*7); eventT=0; eventKind=""; dimT=0;
  calmIn=8.5; zenBumpT=0; missionDistAcc=0;
}
reset();

/* ================= V2: best save, challenge, missions, zen, events, funny Bangla =================
   Best CGPA / daily missions / name persist in localStorage (this device
   only, no login). Challenge links use the canonical public URL so they
   work when copied from inside any preview/iframe too.                */
var CANONICAL_URL="https://cgpa-bachao.vercel.app/";
var V2_KEY="cgpaBachaoV2";
var v2={ badges:0, name:"", missions:null };
var challengeCgpa=0, challengeBy="";
function storageGet(){
  try{ var raw=window.localStorage.getItem(V2_KEY); return raw?JSON.parse(raw):null; }
  catch(e){ return null; }
}
function storageSet(){
  try{ window.localStorage.setItem(V2_KEY,JSON.stringify({
    bestCgpa:bestCgpa,bestCredits:bestCredits,name:v2.name,
    badges:v2.badges,missions:v2.missions })); }catch(e){}
}
function sanitizeName(v){
  return String(v||"").replace(/[<>"'&\\]/g,"").replace(/\s+/g," ").trim().slice(0,24);
}
function todayKey(){
  var d=new Date();
  return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();
}
/* ---- Daily missions: 3 per day, seeded by date ---- */
var MISSION_POOL=[
  {id:"cha",     label:"☕ 5ta cha khaw",              target:5,   unit:"cha"},
  {id:"duckviva",label:"🎤 3ta viva duck koro",        target:3,   unit:"viva"},
  {id:"survive", label:"⏱️ Ek run-e 30s bacho",       target:30,  unit:"s"},
  {id:"credits", label:"⭐ 10 credit nao",             target:10,  unit:"credit"},
  {id:"power",   label:"⚡ 2bar power use koro",       target:2,   unit:"bar"},
  {id:"nearmiss",label:"😱 3ta close call dao",        target:3,   unit:"bar"},
  {id:"notes",   label:"📒 2ta notes nao",             target:2,   unit:"notes"},
  {id:"dist",    label:"🏃 Mot 500m dour dao",         target:500, unit:"m"}
];
function missionDef(id){
  for(var i=0;i<MISSION_POOL.length;i++) if(MISSION_POOL[i].id===id) return MISSION_POOL[i];
  return null;
}
function seededMissions(dateStr){
  var seed=0,i;
  for(i=0;i<dateStr.length;i++) seed=(seed*31+dateStr.charCodeAt(i))>>>0;
  function rnd(){ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }
  var pool=MISSION_POOL.slice();
  for(i=pool.length-1;i>0;i--){ var j=Math.floor(rnd()*(i+1)), t=pool[i]; pool[i]=pool[j]; pool[j]=t; }
  return pool.slice(0,3).map(function(m){ return m.id; });
}
function ensureMissions(){
  var today=todayKey();
  if(!v2.missions || v2.missions.date!==today || !v2.missions.ids){
    v2.missions={ date:today, ids:seededMissions(today), progress:{}, done:{} };
    storageSet();
  }
}
function renderMissions(){
  ensureMissions();
  var grid=$("missionGrid"); if(!grid) return;
  grid.innerHTML="";
  v2.missions.ids.forEach(function(id){
    var def=missionDef(id); if(!def) return;
    var cur=Math.min(def.target,Math.floor(v2.missions.progress[id]||0));
    var done=!!v2.missions.done[id];
    var div=document.createElement("div");
    div.className="mission"+(done?" done":"");
    var lab=document.createElement("div"); lab.textContent=(done?"✅ ":"")+def.label;
    var pr=document.createElement("div"); pr.className="mp";
    pr.textContent=done?"Complete! 🏅":(cur+" / "+def.target+" "+def.unit);
    div.appendChild(lab); div.appendChild(pr); grid.appendChild(div);
  });
  var bc=$("badgeCount");
  if(bc) bc.textContent="🏅 Badge: "+v2.badges;
}
function missionProgress(id,amt,isSet){
  ensureMissions();
  if(v2.missions.ids.indexOf(id)<0 || v2.missions.done[id]) return;
  var def=missionDef(id); if(!def) return;
  var cur=v2.missions.progress[id]||0;
  if(isSet && amt<=cur) return;
  if(!isSet && !(amt>0)) return;
  cur=isSet?Math.max(cur,amt):cur+amt;
  v2.missions.progress[id]=Math.min(def.target,cur);
  if(cur>=def.target){
    v2.missions.done[id]=true; v2.badges++;
    showToast("🎯 Mission complete: "+def.label+" — badge paiso! 🏅",3400);
    sfx("fanfare");
    if(state==="playing") confetti(playerX()+60,groundY()-170,34);
  }
  storageSet(); renderMissions();
}
/* ---- Best CGPA (permanent, this device) ---- */
function renderBest(){
  var el=$("menuBest");
  if(el) el.textContent=bestCgpa>0
    ? "🏆 Best: "+bestCgpa.toFixed(2)+" · ⭐ "+bestCredits
    : "🏆 Best ekhono nai!";
}
function saveBestIfNeeded(){
  if(runTime<3 && credits<=0) return false;
  var cur=cgpa(), changed=false;
  if(cur>bestCgpa){ bestCgpa=cur; changed=true; }
  if(credits>bestCredits){ bestCredits=credits; changed=true; }
  if(changed){ storageSet(); renderBest(); }
  return changed;
}
/* ---- Funny Bangla / Banglish / Barishal-Noakhali flavour lines ----
   Extra text-only jokes. Recorded lines are NOT in these pools: a
   recorded line always speaks (queued if needed), never shows as
   silent text. Voice bubble always wins (see funnyBubbleUntil).    */
var FUNNY_LINES={
  viva:["Kire, huni na ni? Viva aise, palao!",
        "Ammu re, viva aise! Matha nichu kor!",
        "Ki koilam, bujhla ni? Duck koro ekhon!"],
  assignment:["Halay assignment diche abar? Deadline kalke!",
        "Assignment-er pahar, ami ekla manus!",
        "Kire, assignment huni na ni? Laf dao!"],
  near:["Uff! Ek chul-er jonno beche gelam!",
        "Mor jala, dhora khaitam ekhon-i!",
        "Halay kamda korlo ki! Close call re!",
        "Bachsi re bachsi, CGPA bachse!"],
  cha:["Cha mane energy, energy mane CGPA!",
        "Aha cha! Mon-ta thanda hoilo re.",
        "Canteen-er cha, semester-er jaan!"],
  notes:["Bondhur notes paiso, ekhon raja tumi!",
        "Notes haate, bhoy nai re!",
        "Huni na ni? Notes diye shield hoise!"],
  shieldhit:["Notes diye beche geso, halay kamda korlo ki!",
        "Shield sesh, kintu ami ekhono dourai!",
        "Mor jala! Ekbar bachlam, abar na!"],
  final:["Ammu re, Final Exam aise!",
        "Final Exam-er gondho paccho ni? Dour!"],
  over:["Mor jala, dhora khailam re!",
        "Halay kamda korlo ki! Abar try korbo!"],
  zen:["Mon thanda koro, cha-e chumuk dao.",
        "Aste aste dourao, tension nai ekhane.",
        "Ki koilam bujhla ni? Relax, relax.",
        "Huni na ni? Ekhane morte hobe na.",
        "Cha-er cup haate, semester dur-e."],
  zenbump:["Aste! Cha pore jabe to!",
        "Thanda mathay abar dourao.",
        "Mor jala na, Zen mode-e bhoy nai."],
  start:["Ki koilam bujhla ni? Palao ekhon!",
        "Kire, ready ni? Dour shuru!"],
  semester:["Semester sesh! Cha party pakka!",
        "Bachsi re! Next semester ashtese."],
  event:["Halay kamda korlo ki! Ki hoilo eita?",
        "Mor jala, ajke din-ta-i alada!",
        "Kire, huni na ni? Bhalo khobor!"]
};
var lastFunnyIdx={}, funnyTimer=null;
function sayFunny(trigger,force){
  var pool=FUNNY_LINES[trigger]; if(!pool||!pool.length) return false;
  var tNow=performance.now();
  if(voiceIsPlaying() || voiceQueue.length) return false; /* voice priority */
  if(!force && tNow<funnyBubbleUntil) return false;  /* anti-spam cooldown */
  var idx=Math.floor(Math.random()*pool.length);
  if(pool.length>1 && idx===lastFunnyIdx[trigger]) idx=(idx+1)%pool.length;
  lastFunnyIdx[trigger]=idx;
  var line=pool[idx], sp=$("speech");
  if(!sp) return false;
  sp.textContent=line;
  sp.setAttribute("data-who","💬 "+CHARS[charIdx].name);
  sp.className="speech show"+(state==="over"?" over":"");
  funnyBubbleUntil=tNow+5200;
  clearTimeout(funnyTimer);
  funnyTimer=setTimeout(function(){
    if(sp.textContent===line) sp.className="speech";
  },2500);
  return true;
}
/* ---- Challenge link ---- */
function parseChallenge(){
  try{
    var q=new URLSearchParams(window.location.search);
    var c=parseFloat(q.get("challenge"));
    if(isFinite(c) && c>=2 && c<=4){
      challengeCgpa=c;
      challengeBy=sanitizeName(q.get("by"))||"Bondhu";
    }
  }catch(e){}
  var b=$("challengeBanner");
  if(b && challengeCgpa>0){
    b.hidden=false;
    b.textContent="🏆 "+challengeBy+"-er CGPA "+challengeCgpa.toFixed(2)+
      " — parbi beat korte? Ki koilam, bujhla ni?";
  }
}
function challengeUrl(){
  var name=sanitizeName(($("playerName")||{}).value)||v2.name||"Bondhu";
  return CANONICAL_URL+"?challenge="+cgpa().toFixed(2)+"&by="+encodeURIComponent(name);
}
function copyText(text,btn,doneLabel){
  function done(){
    if(btn){ var old=btn.textContent; btn.textContent=doneLabel||"✅ Copy Hoise!";
      setTimeout(function(){ btn.textContent=old; },2200); }
    showToast("📋 Copy hoise! Bondhuke pathiye dao, huni na ni?",3000);
  }
  function fallback(){
    var ta=document.createElement("textarea"); ta.value=text;
    ta.style.position="fixed"; ta.style.opacity="0"; document.body.appendChild(ta);
    ta.select();
    var ok=false; try{ ok=document.execCommand("copy"); }catch(e){}
    document.body.removeChild(ta);
    if(ok) done(); else showToast(text,6000);
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done,fallback);
  }else fallback();
}
/* ---- Score card PNG (drawn art only, no external images) ---- */
function funnyTitle(score){
  var id=CHARS[charIdx].id;
  if(score>=3.75) return "Dean's List Pagla";
  if(score>=3.40) return id==="proxy"?"Proxy Legend":
    id==="pagla"?"CGPA Pagla Pro Max":id==="bencher"?"Last Bencher King":
    id==="cr"?"CR Bhai Boss":"Semester Survivor";
  if(score>=3.00) return "Cha Party Captain";
  if(score>=2.60) return "Probation Palano Hero";
  return "Last Bencher King";
}
function makeScoreCardBlob(cb){
  var cv=document.createElement("canvas"); cv.width=1080; cv.height=1350;
  var c=cv.getContext("2d"), ch=CHARS[charIdx], score=cgpa();
  var bg=c.createLinearGradient(0,0,0,1350);
  bg.addColorStop(0,"#38bdf8"); bg.addColorStop(0.55,"#7dd3fc"); bg.addColorStop(1,"#fef3c7");
  c.fillStyle=bg; c.fillRect(0,0,1080,1350);
  c.fillStyle="rgba(255,255,255,.85)";
  [[180,150,70],[880,120,54],[950,300,40],[120,340,44]].forEach(function(cl){
    c.beginPath(); c.arc(cl[0],cl[1],cl[2],0,7);
    c.arc(cl[0]+cl[2]*0.9,cl[1]+12,cl[2]*0.7,0,7); c.fill();
  });
  var sun=c.createRadialGradient(920,150,10,920,150,150);
  sun.addColorStop(0,"rgba(253,224,71,.95)"); sun.addColorStop(1,"rgba(253,224,71,0)");
  c.fillStyle=sun; c.beginPath(); c.arc(920,150,150,0,7); c.fill();
  /* card panel */
  c.fillStyle="rgba(15,23,42,.22)"; rr(c,64,84,952,1182,44); c.fill();
  c.fillStyle=grad(c,0,60,0,1240,[[0,"#ffffff"],[1,"#eff6ff"]]);
  rr(c,52,60,976,1182,44); c.fill();
  c.strokeStyle="#f59e0b"; c.lineWidth=6; rr(c,52,60,976,1182,44); c.stroke();
  c.textAlign="center";
  c.fillStyle="#dc2626"; c.font="700 92px 'Fredoka','Baloo Da 2',sans-serif";
  c.fillText("CGPA Bachao!",540,178);
  c.fillStyle="#475569"; c.font="800 37px 'Baloo Da 2',sans-serif";
  c.fillText("CSE Semester Jail theke palano score card",540,232);
  /* character on a disc */
  var disc=c.createRadialGradient(540,470,30,540,500,250);
  disc.addColorStop(0,"#ffedd5"); disc.addColorStop(1,"#fed7aa");
  c.fillStyle=disc; c.beginPath(); c.arc(540,500,238,0,7); c.fill();
  c.strokeStyle="#fb923c"; c.lineWidth=5; c.beginPath(); c.arc(540,500,238,0,7); c.stroke();
  c.fillStyle="rgba(15,23,42,.25)";
  c.beginPath(); c.ellipse(540,700,150,24,0,0,7); c.fill();
  drawCharacter(c,520,702,330,ch,2.2,false,false,1,{squash:1});
  c.fillStyle="#172554"; c.font="700 54px 'Fredoka','Baloo Da 2',sans-serif";
  c.fillText(ch.name,540,806);
  c.fillStyle="#b45309"; c.font="800 44px 'Baloo Da 2',sans-serif";
  c.fillText("“"+funnyTitle(score)+"”",540,866);
  c.fillStyle="#dc2626"; c.font="700 150px 'Fredoka','Baloo Da 2',sans-serif";
  c.fillText(score.toFixed(2),540,1018);
  c.fillStyle="#475569"; c.font="800 34px 'Baloo Da 2',sans-serif";
  c.fillText("FINAL CGPA",540,1066);
  c.fillStyle="#172554"; c.font="800 40px 'Baloo Da 2',sans-serif";
  c.fillText("Credits "+credits+"  ·  Dour "+Math.round(meters())+"m  ·  Best "+
    Math.max(bestCgpa,score).toFixed(2),540,1130);
  var d=new Date();
  c.fillStyle="#64748b"; c.font="700 31px 'Hind Siliguri',sans-serif";
  c.fillText(d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})+
    "  ·  cgpa-bachao.vercel.app",540,1186);
  c.fillStyle="#b45309"; c.font="800 33px 'Baloo Da 2',sans-serif";
  c.fillText("Made by Mr. Stranger",540,1232);
  if(cv.toBlob) cv.toBlob(function(b){ cb(b,cv); },"image/png");
  else cb(null,cv);
}
function downloadScoreCard(){
  makeScoreCardBlob(function(blob){
    if(!blob){ showToast("Score card banano gelo na re, abar try koro 😅"); return; }
    var fname="cgpa-bachao-"+cgpa().toFixed(2)+".png";
    function doDownload(){
      var url=URL.createObjectURL(blob);
      var a=document.createElement("a"); a.href=url; a.download=fname;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function(){ URL.revokeObjectURL(url); },4000);
      showToast("📸 Score card download hoise! Status-e dao, halay!",3200);
    }
    try{
      var file=new File([blob],fname,{type:"image/png"});
      if(navigator.canShare && navigator.canShare({files:[file]}) && navigator.share){
        navigator.share({files:[file],title:"CGPA Bachao!",
          text:"Amar CGPA "+cgpa().toFixed(2)+"! Tor koto uthlo? "+challengeUrl()})
          .then(function(){ showToast("📸 Share hoise! Bondhura jalbe ekhon 😎",3000); },
                function(err){ if(!err || err.name!=="AbortError") doDownload(); });
        return;
      }
    }catch(e){}
    doDownload();
  });
}
/* ---- Funny random events ---- */
function triggerEvent(forceKind){
  if(state!=="playing") return null;
  var kinds=zenMode?["sir","cha","cr","wifi"]:["sir","cha","wifi","load","cr","hard"];
  var kind=forceKind||kinds[Math.floor(Math.random()*kinds.length)];
  eventKind=kind; eventIn=(zenMode?24:17)+Math.random()*10;
  var px=playerX(), gy=groundY();
  if(kind==="sir"){
    eventT=4; obstacles=[];
    showBanner("🎉 Sir ajke ashbe na! Free dour!",true,2800);
    confetti(px+90,gy-170,40); sfx("fanfare");
  }else if(kind==="cha"){
    eventT=1;
    for(var i=0;i<5;i++)
      pickups.push({type:"cha",x:px+280+i*145,yOff:[46,96,146,96,46][i],phase:Math.random()*6});
    showBanner("☕ Canteen-e free cha! Nao nao!",true,2600); sfx("cha");
  }else if(kind==="wifi"){
    eventT=1; credits+=3; bonus+=50; missionProgress("credits",3);
    floater(px,gy-player.y-130,"+3 Credit ⭐ WiFi down bonus!","#fde68a");
    showBanner("📶 WiFi down — assignment submit holo na! Bonus!",true,2800); sfx("star");
  }else if(kind==="load"){
    eventT=2.6; dimT=2.6;
    showBanner("🔦 Load shedding! Aste dourao!",false,2600); sfx("warn");
  }else if(kind==="cr"){
    eventT=1; shield=true;
    showBanner("📋 CR bolse attendance hobe na! Shield paiso!",true,2800); sfx("shield");
  }else if(kind==="hard"){
    eventT=4; bonus+=35;
    showBanner("😱 Question hard korse re! Speed + bonus!",false,2800); sfx("warn");
  }
  var evVoice = kind==="sir" ? "sirAbsent" : (kind==="hard" ? "hard" :
    (kind==="cha" ? "cha" : null));
  var spoke = evVoice ? playVoiceLine(evVoice)
                      : (zenMode ? playZenCalmVoice() : false);
  if(!spoke && !zenMode) sayFunny("event",true);
  updateHud();
  return kind;
}
/* ---- Zen / Normal mode ---- */
function setMode(zen,announce){
  zenMode=!!zen;
  document.body.classList.toggle("zen-mode",zenMode);
  var bn=$("modeNormal"), bz=$("modeZen");
  if(bn) bn.className=zenMode?"":"on";
  if(bz) bz.className=zenMode?"on zen-on":"";
  var bs=$("btnStart");
  if(bs) bs.textContent=zenMode?"🍵 ZEN-E DOUR DAO!":"🏃 DOUR DAO!";
  var pt=$("pauseTag");
  if(pt) pt.textContent=zenMode
    ? "Zen mode-e acho — nishash naw, cha khaw. Menu-te giye mode change korte parba."
    : "Class bunk diye cha khaccho naki? CGPA wait kortese… Mor jala, abar dour dite hobe!";
  if(bgmAudio && !bgmAudio.paused && !voiceIsPlaying()) fadeBgmTo(bgmTarget(),500);
  if(announce) showToast(zenMode
    ? "🍵 Zen Relax: morte hobe na, aste dour, beshi cha. Nishash naw!"
    : "🏃 Normal mode: Final Exam tara korbe, palao halay!",3200);
}
/* ---- V2 init ---- */
(function initV2(){
  var saved=storageGet();
  if(saved){
    if(isFinite(saved.bestCgpa)) bestCgpa=Math.max(0,Math.min(4,saved.bestCgpa));
    if(isFinite(saved.bestCredits)) bestCredits=Math.max(0,Math.floor(saved.bestCredits));
    v2.name=sanitizeName(saved.name);
    v2.badges=Math.max(0,Math.floor(saved.badges||0));
    v2.missions=saved.missions||null;
  }
  ensureMissions(); renderMissions(); renderBest(); parseChallenge(); setMode(false,false);
  var nameEl=$("playerName");
  if(nameEl){
    nameEl.value=v2.name;
    nameEl.addEventListener("change",function(){
      v2.name=sanitizeName(nameEl.value); nameEl.value=v2.name; storageSet();
    });
  }
  $("modeNormal").addEventListener("click",function(){
    var was=zenMode; primeAudio("start",true); sfx("click"); setMode(false,true);
    if(was) playVoiceLine("start",true);   /* audible mode confirmation */
  });
  $("modeZen").addEventListener("click",function(){
    var was=zenMode; primeAudio("zen",true); sfx("click"); setMode(true,true);
    if(!was) playVoiceLine("zen",true);    /* "Nishash naw..." right away */
  });
  $("btnChallenge").addEventListener("click",function(){
    sfx("click");
    v2.name=sanitizeName(($("playerName")||{}).value)||v2.name; storageSet();
    copyText("🏆 CGPA Bachao challenge! Amar CGPA "+cgpa().toFixed(2)+
      " — parbi beat korte? Huni na ni, link-e dhuk: "+challengeUrl(),
      this,"✅ Challenge Copy Hoise!");
  });
  $("btnCard").addEventListener("click",function(){ sfx("click"); downloadScoreCard(); });
})();
/* small read-only hook so V2 features can be verified in a probe */
window.CGPA_V2={
  state:function(){ return { zen:zenMode, bestCgpa:bestCgpa, bestCredits:bestCredits,
    badges:v2.badges, missions:JSON.parse(JSON.stringify(v2.missions)),
    challengeCgpa:challengeCgpa, challengeBy:challengeBy,
    eventKind:eventKind, eventT:eventT, gameState:state, cgpa:cgpa(),
    credits:credits, runTime:runTime }; },
  triggerEvent:function(k){ return triggerEvent(k); },
  setMode:function(z){ setMode(!!z,false); },
  sayFunny:function(t){ return sayFunny(t,true); },
  scoreCard:function(cb){ makeScoreCardBlob(function(b){
    cb(b?{size:b.size,type:b.type}:null); }); },
  challengeUrl:challengeUrl
};

function meters(){ return distPx/50; }
function cgpa(){
  var v=2.00 + meters()*0.0016 + credits*0.025 + bonus*0.0012;
  return Math.min(4.00, v);
}
function groundY(){ return H-62; }
function playerX(){ return Math.max(84, W*(VIEW>1.02?0.135:0.16)); } /* PC: sit a bit left, more road ahead */
function isDucking(now){
  return (duckHeld || now<duckUntil) && player.y<=0.5;
}
