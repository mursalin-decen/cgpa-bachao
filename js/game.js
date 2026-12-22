/* CGPA Bachao! — actions, update, render loop, HUD, flow, controls. Made by Mr. Stranger */
"use strict";
/* ================= Actions ================= */
function jump(){
  if(state!=="playing") return;
  var maxJumps = CHARS[charIdx].id==="bencher" ? 2 : 1;
  if(player.y<=0.5){
    player.vy=900; player.jumps=1; player.squash=1.16; sfx("jump");
    dust(playerX(),groundY(),5);
  }else if(player.jumps<maxJumps){
    player.vy=800; player.jumps++; player.squash=1.13;
    sfx("jump"); floater(playerX(),groundY()-player.y-112,"Double Jump! 🦘","#c4b5fd");
    burst(playerX(),groundY()-player.y,"#c4b5fd",12);
  }
}
function duck(on){
  if(state!=="playing") return;
  duckHeld=on;
  if(on && player.y>4) player.vy=Math.min(player.vy,-1250);
  if(on) sfx("duck");
}
function usePower(){
  if(state!=="playing") return;
  if(powerCdT>0){ showToast("Power recharge hocche… "+Math.ceil(powerCdT)+"s ⏳",1200); return; }
  var ch=CHARS[charIdx], px=playerX(), py=groundY()-player.y-62;
  powerCdT=ch.cd; player.squash=1.12; missionProgress("power",1);
  sfx(ch.id==="cr"?"freeze":ch.id==="proxy"?"ghost":ch.id==="warrior"?"paper":ch.id==="bencher"?"slurp":"magnet");
  if(ch.id==="cr"){
    freezeT=3; showBanner("📋 “Sir, ajke class hobe na?”",true,2400);
    floater(px,py-52,"Sob freeze! Ki koilam bujhla ni ❄️","#93c5fd"); burst(px,py,"#bae6fd",20);
  }else if(ch.id==="warrior"){
    projectiles.push({x:px+28,y:py,rot:0});
    floater(px,py-52,"Lab Report attack! 📁","#fca5a5");
  }else if(ch.id==="proxy"){
    ghostT=3; showBanner("🫥 Proxy Master invisible!",true,2000);
    floater(px,py-52,"Keu dekhte pacche na, huni na ni!","#6ee7b7"); burst(px,py,"#6ee7b7",16);
  }else if(ch.id==="bencher"){
    bonus+=45; burst(px,py,"#fbbf24",18);
    floater(px,py-52,"Cha sip! Energy full ☕ +CGPA","#fde68a");
    showToast("Last Bencher cha kheye fresh! Double Jump ready 🦘");
  }else if(ch.id==="pagla"){
    magnetT=5; floater(px,py-52,"Star Magnet ON! ⭐🧲","#fde68a");
    showBanner("⭐ CGPA Pagla magnet mode!",true,2000); burst(px,py,"#fbbf24",18);
  }
  updatePowerBtn();
}
function collect(p){
  var px=playerX(), py=groundY()-player.y-62, pagla=CHARS[charIdx].id==="pagla";
  if(p.type==="star"){
    var gain=pagla?2:1; credits+=gain; sfx("star"); missionProgress("credits",gain);
    floater(px,py-48,"+"+gain+" Credit ⭐","#fde68a"); burst(p.x,p.box.y+19,"#f59e0b",16);
  }else if(p.type==="cha"){
    bonus+=28; sfx("slurp"); missionProgress("cha",1);
    floater(px,py-48,"Cha power! ☕ +CGPA","#fed7aa"); burst(p.x,p.box.y+19,"#fb923c",14);
    playVoiceLine("cha");   /* cha collect always speaks (queued if busy) */
  }else{
    shield=true; sfx("shield"); missionProgress("notes",1);
    floater(px,py-48,"Friend-er Notes! Shield 🛡️","#93c5fd"); burst(p.x,p.box.y+19,"#3b82f6",16);
    showToast("Notes paiso — ekbar dhora khaileo bachba! 📒");
    if(zenMode){ playZenCalmVoice(); } else sayFunny("notes");
  }
}
function hitObstacle(o){
  if(ghostT>0 || invT>0) return false;
  if(zenMode){   /* Zen: bump + slow, never death */
    invT=1.3; zenBumpT=0.85; shakeT=.18; player.squash=0.86; sfx("shield");
    burst(o.box.x+o.box.w/2,o.box.y+o.box.h/2,"#6ee7b7",18);
    floater(playerX(),groundY()-player.y-120,"Aste! Cha khaw 🍵","#a7f3d0");
    playZenCalmVoice();   /* bump = calm voice; floater already shows text */
    return true;
  }
  if(shield){
    shield=false; invT=1.6; sfx("smash"); shakeT=.3; player.squash=0.82;
    burst(o.box.x+o.box.w/2,o.box.y+o.box.h/2,"#3b82f6",24);
    floater(playerX(),groundY()-player.y-120,"Notes diye beche geso! 📒💥","#93c5fd");
    showToast("Shield sesh! Friend-er notes kaj korse 😮‍💨");
    playVoiceLine("low");   /* shield save always speaks */
    return true;
  }
  gameOver(o);
  return true;
}
function gameOver(o){
  state="over"; stopMusic(); sfx("hit"); shakeT=.5;
  setTimeout(function(){ if(state==="over") playVoiceLine("over",true); },900); player.squash=0.78;
  lastReason = (CHARS[charIdx].id==="proxy" && o.type==="gate")
    ? "Proxy dhora porse! Sir roll call-e dhore felse 😱" : o.reason;
  var finalCgpa=cgpa();
  saveBestIfNeeded();
  if(finalCgpa>bestCgpa) bestCgpa=finalCgpa;
  storageSet(); renderBest(); renderMissions();
  burst(playerX(),groundY()-52,"#ef4444",28);
  if(finalCgpa>=3.40) confetti(W/2,H*0.32,70);
  $("overReason").textContent=lastReason;
  $("overCgpa").textContent=finalCgpa.toFixed(2);
  $("overCredits").textContent=credits;
  $("overDist").textContent=Math.round(meters())+"m";
  $("overBest").textContent=bestCgpa.toFixed(2);
  $("overVerdict").textContent =
    finalCgpa>=3.75 ? "🔥 Dean's List material! Bondhura score card dekhe jalbe, halay!" :
    finalCgpa>=3.40 ? "😎 Solid CGPA! Cha party pakka, ki koilam bujhla ni?" :
    finalCgpa>=3.00 ? "🙂 Bhaloi! Aro ek round-e 3.50 hobe, huni na ni?" :
    finalCgpa>=2.60 ? "😅 Probation theke beche geso, mor jala — aro dour dao!" :
                      "🥲 CGPA kanna kortese… Abar dour dilei hobe, halay!";
  var crEl=$("challengeResult");
  if(crEl){
    if(challengeCgpa>0){
      crEl.hidden=false;
      crEl.textContent = finalCgpa>challengeCgpa
        ? "🏆 Beat korecho! "+challengeBy+"-er "+challengeCgpa.toFixed(2)+
          " haraiso — ekhon tumi-i boss, halay kamda korlo ki!"
        : (Math.abs(finalCgpa-challengeCgpa)<0.005
          ? "🤝 Tie! "+challengeBy+"-er shathe soman soman — aro ek round-e faisala hobe!"
          : "😤 "+challengeBy+"-er "+challengeCgpa.toFixed(2)+
            " beat holo na re… Mor jala, abar dour dao!");
    }else crEl.hidden=true;
  }
  setTimeout(function(){
    if(state==="over"){
      var ov=$("over"); ov.hidden=false;
      var card=ov.querySelector(".card");
      card.style.animation="none"; void card.offsetWidth; card.style.animation="";
    }
  },650);
  updateHud();
}

/* ================= Update ================= */
function update(dt,now){
  if(state==="menu" || state==="over"){
    menuPhase+=dt*11; bgX+=dt*60;
    player.squash+=(1-player.squash)*Math.min(1,dt*10);
    updateFx(dt); return;
  }
  if(state!=="playing") return;
  runTime+=dt;
  missionProgress("survive",Math.floor(runTime),true);
  speed=zenMode ? Math.min(435,252+runTime*2.4) : Math.min(760,340+runTime*7.5);
  if(eventT>0){
    eventT-=dt;
    if(eventKind==="hard") speed*=1.22;
    else if(eventKind==="sir"||eventKind==="load") speed*=0.72;
  }
  if(zenBumpT>0){ zenBumpT-=dt; speed*=0.55; }
  if(dimT>0) dimT-=dt;
  eventIn-=dt;
  if(eventIn<=0 && freezeT<=0) triggerEvent();
  if(zenMode){
    calmIn-=dt;
    if(calmIn<=0){
      if(playVoiceLine("zen")) calmIn=11+Math.random()*5;
      else calmIn=3.5;   /* cooldown/overlap: try again soon, no silent bubble */
    }
  }
  var worldSpeed = freezeT>0 ? 0 : speed;
  if(freezeT>0) freezeT-=dt;
  if(ghostT>0){ ghostT-=dt;
    if(ghostT<=0 && CHARS[charIdx].id==="proxy") playVoiceLine("proxy");
  }
  if(magnetT>0) magnetT-=dt;
  if(invT>0) invT-=dt;
  if(powerCdT>0){ powerCdT-=dt; updatePowerBtn(); }
  if(shakeT>0) shakeT-=dt;
  player.squash+=(1-player.squash)*Math.min(1,dt*13);

  distPx+=worldSpeed*dt; bgX+=worldSpeed*dt;
  missionDistAcc+=worldSpeed*dt/50;
  if(missionDistAcc>=10){ missionProgress("dist",Math.floor(missionDistAcc)); missionDistAcc%=1; }
  var newSem=Math.floor(meters()/600)+1;
  if(newSem>semester){
    semester=newSem; showBanner("🎉 Semester "+(semester-1)+" sesh! Cha party pakka!",true,2400);
    sfx("fanfare"); confetti(playerX()+80,groundY()-150,42);
    if(zenMode){ playVoiceLine("sirAbsent"); } else sayFunny("semester");
  }

  warnIn-=dt;
  if(warnIn<=0){
    warnIn=24+Math.random()*10;
    if(!zenMode){   /* Zen-e Final Exam-er tara nai */
      warnT=3.2; showBanner("⚠️ Final Exam ashtese! Palao halay!");
      sfx("warn");
      playVoiceLine(Math.random()<0.35?"palao":"warn");
    }
  }
  if(warnT>0) warnT-=dt;

  var ducking=isDucking(now);
  if(player.y>0 || player.vy>0){
    player.y+=player.vy*dt; player.vy-=2250*dt;
    if(player.y<=0){
      player.y=0; player.vy=0; player.jumps=0; player.squash=0.80;
      dust(playerX(),groundY(),7);
    }
  }
  player.phase+=dt*(ducking?7:12.5)*(0.7+speed/700);

  /* running dust puffs */
  dustIn-=dt;
  if(player.y<=0.5 && !ducking && worldSpeed>0 && dustIn<=0){
    dust(playerX()-16,groundY(),2); dustIn=quality>=2?0.11:(quality===1?0.17:0.24);
  }
  /* ghost trail snapshots */
  if(ghostT>0 || CHARS[charIdx].id==="proxy"){
    var snap=trail.length>=9?trail.pop():{};
    snap.x=playerX(); snap.y=player.y; snap.phase=player.phase; snap.duck=ducking;
    trail.unshift(snap);
  }else if(trail.length) trail.pop();

  spawnIn-=worldSpeed*dt;
  if(spawnIn<=0 && freezeT<=0){
    if(eventKind==="sir" && eventT>0){ spawnIn=160; }   /* sir nai, obstacle-o nai */
    else{
      spawnObstacle();
      spawnIn=(360+Math.random()*280)*(speed/380)*(zenMode?1.55:1);
    }
  }
  pickupIn-=worldSpeed*dt;
  if(pickupIn<=0 && freezeT<=0){
    spawnPickup();
    pickupIn=zenMode?(300+Math.random()*360):(430+Math.random()*520);
  }

  var px=playerX(), gy=groundY();
  if(ducking){ pBox.x=px-20; pBox.y=gy-54; pBox.w=46; pBox.h=54; }
  else { pBox.x=px-17; pBox.y=gy-player.y-90; pBox.w=38; pBox.h=88; }
  for(var i=obstacles.length-1;i>=0;i--){
    var o=obstacles[i]; o.x-=worldSpeed*dt;
    if(o.x<-190){ obstacles.splice(i,1); bonus+=6;
      if(o.type==="gate" && CHARS[charIdx].id==="proxy") playVoiceLine("proxy");
      else if(cgpa()<2.35) playVoiceLine("low");
      continue; }
    drawObstacleBoxOnly(o);
    /* Approach voice: assignment/viva reliably speak as they come into
       view -- every time (queued by priority if another line is on),
       never a chance roll and never silent text. */
    if(!o.voiceWarned && o.x<px+600 && o.x>px){
      if(o.type==="assignment"){ o.voiceWarned=true; playVoiceLine("assignment"); }
      else if(o.type==="viva"){ o.voiceWarned=true;
        playVoiceLine(Math.random()<0.30?"hard":"viva"); }
    }
    /* close-call bonus: squeaked past an obstacle by a hair */
    if(o.box && !o.counted && o.box.x+o.box.w < px-17){
      o.counted=true;
      var gap = o.type==="viva" ? (pBox.y-(o.box.y+o.box.h)) : (o.box.y-(gy-player.y));
      if(o.type==="viva" && ducking && freezeT<=0){
        missionProgress("duckviva",1);
        floater(px,gy-player.y-122,"Viva duck! 🎤 Matha nichu, bachso!","#fda4af");
      }
      if(gap>=0 && gap<28 && freezeT<=0){
        bonus+=4; missionProgress("nearmiss",1);
        floater(px,gy-player.y-122,"Close call! 😱 +CGPA","#fda4af");
        burst(px,gy-player.y-60,"#fda4af",8);
        var nearEv=Math.random()<0.40?"hard":(Math.random()<0.55?"palao":"low");
        playVoiceLine(nearEv);   /* close call always speaks */
      }
    }
    if(o.box && overlap(pBox,o.box)){
      if(hitObstacle(o)){ obstacles.splice(i,1); if(state!=="playing") return; }
    }
  }
  for(var j=pickups.length-1;j>=0;j--){
    var p=pickups[j]; p.x-=worldSpeed*dt;
    var py=gy-p.yOff;
    if(magnetT>0 && (p.type==="star"||p.type==="cha")){
      var dx=px-p.x, dy=(gy-player.y-55)-py, d=Math.hypot(dx,dy);
      if(d<230 && d>4){ p.x+=dx/d*430*dt; p.yOff-=dy/d*430*dt; }
    }
    if(p.x<-50){ pickups.splice(j,1); continue; }
    setBox(p,p.x-19,py-19,38,38);
    if(overlap(pBox,p.box)){ collect(p); pickups.splice(j,1); }
  }
  for(var k=projectiles.length-1;k>=0;k--){
    var pr=projectiles[k]; pr.x+=780*dt; pr.rot+=dt*14;
    var dead=pr.x>W+40;
    for(var m=obstacles.length-1;m>=0;m--){
      var ob=obstacles[m]; drawObstacleBoxOnly(ob);
      if(ob.box && pr.x>ob.box.x && pr.x<ob.box.x+ob.box.w && pr.y>ob.box.y-10 && pr.y<ob.box.y+ob.box.h+10){
        burst(ob.box.x+ob.box.w/2,ob.box.y+ob.box.h/2,"#fca5a5",26);
        floater(ob.box.x,ob.box.y-26,"Report-e bhenge gelo! 💥","#fecaca");
        bonus+=20; sfx("smash"); obstacles.splice(m,1); dead=true; break;
      }
    }
    if(dead) projectiles.splice(k,1);
  }
  updateFx(dt);
  updateHud();
}
function setBox(o,x,y,w,h){
  if(!o.box) o.box={x:0,y:0,w:0,h:0};
  o.box.x=x; o.box.y=y; o.box.w=w; o.box.h=h;
}
function drawObstacleBoxOnly(o){
  var gy=groundY();
  if(o.type==="viva") setBox(o,o.x+8,gy-114,o.w-16,o.h-2);
  else setBox(o,o.x+5,gy-o.h+4,o.w-10,o.h-4);
}
function overlap(a,b){ return a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y; }
function updateFx(dt){
  trimParticles();
  for(var i=particles.length-1;i>=0;i--){ var p=particles[i]; p.t+=dt;
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=(p.grav||520)*dt; p.rot+=dt*6;
    if(p.shape==="puff"){ p.r+=dt*16; p.vx*=0.92; }
    if(p.t>p.life) particles.splice(i,1); }
  for(var j=floaters.length-1;j>=0;j--){ var f=floaters[j]; f.t+=dt; f.y-=44*dt;
    if(f.t>1.25) floaters.splice(j,1); }
}

/* ================= Render ================= */
function render(now){
  /* subtle camera feel on PC: zoom breathes in as speed climbs
     (anchored on the player/ground so footing never drifts).
     Phones and reduced-motion keep a locked 1x camera. */
  var zoomTarget=1;
  if(VIEW>1.02 && !REDUCED_MOTION){
    if(state==="playing" && freezeT<=0)
      zoomTarget=1+Math.max(0,Math.min(1,(speed-340)/420))*0.05+Math.sin(runTime*2.2)*0.006;
    else if(state==="menu"||state==="over")
      zoomTarget=1.016+Math.sin(now/2400)*0.009;
  }
  camZoom+=(zoomTarget-camZoom)*0.045;
  if(Math.abs(zoomTarget-camZoom)<0.0004) camZoom=zoomTarget;
  var z=VIEW*camZoom, ax=playerX(), ay=groundY();
  ctx.setTransform(DPR*z,0,0,DPR*z,DPR*ax*(VIEW-z),DPR*ay*(VIEW-z));
  if(shakeT>0) ctx.translate((Math.random()-.5)*10*shakeT*2,(Math.random()-.5)*8*shakeT*2);
  drawBackground();
  if(zenMode){ ctx.fillStyle="rgba(167,243,208,.20)"; ctx.fillRect(0,0,W,H); }
  var gy=groundY(), px=playerX();
  for(var i=0;i<pickups.length;i++) drawPickup(pickups[i]);
  for(var j=0;j<obstacles.length;j++) drawObstacle(obstacles[j]);
  drawBoss();
  /* speed lines at high speed */
  if(state==="playing" && speed>520 && freezeT<=0){
    var rush=Math.max(0,Math.min(1,(speed-520)/240));
    ctx.lineCap="round";
    for(var sl=0;sl<(quality>=2?10:(quality===1?6:3));sl++){
      var sy=36+((sl*83+Math.floor(runTime*9)*37)%Math.max(120,gy-80));
      var sx=W-((runTime*(1150+rush*650)+sl*210)%(W+320));
      ctx.strokeStyle="rgba(255,255,255,"+(0.28+rush*0.38)+")";
      ctx.lineWidth=2.2+rush*1.8;
      ctx.beginPath(); ctx.moveTo(sx,sy);
      ctx.lineTo(sx+54+speed*0.05+rush*70,sy); ctx.stroke();
    }
  }
  for(var k=0;k<projectiles.length;k++){
    var pr=projectiles[k];
    ctx.save(); ctx.translate(pr.x,pr.y); ctx.rotate(pr.rot);
    if(quality>=2){ ctx.shadowColor="rgba(220,38,38,.5)"; ctx.shadowBlur=12; }
    ctx.fillStyle=grad(ctx,-14,-18,14,18,[[0,"#fffbeb"],[1,"#fde68a"]]);
    rr(ctx,-14,-18,28,36,3.5); ctx.fill();
    ctx.shadowBlur=0;
    ctx.fillStyle="#dc2626"; ctx.fillRect(-14,-18,28,9);
    ctx.strokeStyle="rgba(100,116,139,.65)"; ctx.lineWidth=1.6;
    for(var ln=0;ln<3;ln++){ ctx.beginPath(); ctx.moveTo(-9,-2+ln*7); ctx.lineTo(9,-2+ln*7); ctx.stroke(); }
    ctx.restore();
  }
  /* player contact shadow (shrinks with height) */
  var shScale=Math.max(0.35,1-player.y/260);
  ctx.fillStyle="rgba(15,23,42,"+(0.30*shScale+0.06)+")";
  ctx.beginPath(); ctx.ellipse(px,gy+8,34*shScale,7.5*shScale,0,0,7); ctx.fill();
  /* ghost trail */
  if(trail.length && state==="playing"){
    for(var ti=trail.length-1;ti>=2;ti-=(quality>=2?2:3)){
      var tp=trail[ti];
      drawCharacter(ctx,px-(ti*7),gy-tp.y,92,CHARS[charIdx],tp.phase,tp.duck,tp.y>2,
        (ghostT>0?0.20:0.10)*(1-ti/trail.length));
    }
  }
  if(shield && state==="playing"){
    var bub=56+Math.sin(runTime*5)*3;
    ctx.strokeStyle="rgba(59,130,246,.9)"; ctx.lineWidth=3;
    ctx.fillStyle="rgba(147,197,253,.16)";
    ctx.beginPath(); ctx.arc(px,gy-player.y-50,bub,0,7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle="rgba(255,255,255,.85)"; ctx.lineWidth=3.4; ctx.lineCap="round";
    ctx.beginPath(); ctx.arc(px,gy-player.y-50,bub-6,Math.PI*1.12,Math.PI*1.5); ctx.stroke();
  }
  var ducking=isDucking(now) && state==="playing";
  var phase = state==="playing" ? player.phase : menuPhase;
  var alpha = ghostT>0 ? 0.40 : (invT>0 && Math.floor(now/90)%2 ? 0.45 : 1);
  drawCharacter(ctx,px,gy-player.y,92,CHARS[charIdx],phase,ducking,player.y>2,alpha,
    {squash:player.squash});
  if(freezeT>0){
    ctx.fillStyle="rgba(186,230,253,.30)"; ctx.fillRect(0,0,W,H);
    ctx.font="27px sans-serif"; ctx.textAlign="left";
    ctx.fillText("❄️",40,52); ctx.fillText("❄️",W-82,92); ctx.fillText("❄️",W*0.55,46);
    ctx.fillText("❄️",W*0.3,86); ctx.fillText("❄️",W*0.78,52);
  }
  if(dimT>0){
    ctx.fillStyle="rgba(15,23,42,"+Math.min(0.55,dimT*0.28)+")";
    ctx.fillRect(0,0,W,H);
    ctx.font="26px sans-serif"; ctx.textAlign="left"; ctx.fillText("🔦",36,50);
  }
  /* particles */
  for(var a=0;a<particles.length;a++){ var p=particles[a];
    ctx.globalAlpha=Math.max(0,1-p.t/p.life); ctx.fillStyle=p.color;
    if(p.shape==="star"){
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot);
      ctx.beginPath();
      for(var si=0;si<10;si++){ var sa2=-Math.PI/2+si*Math.PI/5, sr2=si%2?p.r*0.5:p.r*1.5;
        var sx2=Math.cos(sa2)*sr2, sy2=Math.sin(sa2)*sr2;
        if(si===0)ctx.moveTo(sx2,sy2); else ctx.lineTo(sx2,sy2); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }else if(p.shape==="rect"){
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot);
      ctx.fillRect(-p.r,-p.r*0.55,p.r*2,p.r*1.1); ctx.restore();
    }else{
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,7); ctx.fill();
    }
  }
  ctx.globalAlpha=1;
  ctx.font="700 17.5px 'Fredoka','Baloo Da 2',sans-serif"; ctx.textAlign="center";
  for(var b=0;b<floaters.length;b++){ var f=floaters[b];
    var ft=f.t/1.25, fscale=ft<0.18?0.7+ft/0.18*0.45:1.15-(ft-0.18)*0.18;
    ctx.save(); ctx.translate(f.x,f.y); ctx.scale(fscale,fscale);
    ctx.globalAlpha=1-ft*ft;
    ctx.lineWidth=4.5; ctx.strokeStyle="rgba(15,23,42,.78)";
    ctx.strokeText(f.text,0,0); ctx.fillStyle=f.color; ctx.fillText(f.text,0,0);
    ctx.restore();
  }
  ctx.globalAlpha=1;
}

/* ================= HUD ================= */
var lastHud="";
function updateHud(){
  var prog=Math.floor((meters()%600)/600*100), cur=cgpa();
  var key=[cur.toFixed(2),credits,prog,semester,shield,bestCgpa.toFixed(2)].join("|");
  if(key===lastHud) return; lastHud=key;
  hudCgpa.textContent=cur.toFixed(2);
  if(cur-lastPopCgpa>=0.05){
    lastPopCgpa=cur;
    hudCgpa.classList.remove("pop"); void hudCgpa.offsetWidth; hudCgpa.classList.add("pop");
  }
  hudCredits.textContent=credits;
  hudProg.textContent=prog+"%"; hudSem.textContent=semester;
  progBar.style.width=prog+"%";
  hudShield.textContent=shield?"❤️🛡️":"❤️";
  hudBest.textContent=bestCgpa>0?bestCgpa.toFixed(2):"—";
}
var powerBtnEl=$("btnPower"), powerHintEl=$("powerHint"), powerCdEl=$("powerCd"), lastPowerKey="";
function updatePowerBtn(){
  var ch=CHARS[charIdx];
  var pct=powerCdT>0?Math.min(100,powerCdT/ch.cd*100):0;
  var key=charIdx+"|"+Math.ceil(powerCdT)+"|"+Math.round(pct/2)+"|"+(powerCdT<=0&&state==="playing");
  if(key===lastPowerKey) return; lastPowerKey=key;
  powerHintEl.textContent= powerCdT>0 ? ("Recharge "+Math.ceil(powerCdT)+"s") : ch.desc.replace(/^⚡ Power: /,"").replace(/^🦘 /,"").replace(/^⭐ /,"");
  powerCdEl.style.width=pct+"%";
  powerBtnEl.classList.toggle("ready",powerCdT<=0 && state==="playing");
}

/* ================= Character select: animated 3D previews ================= */
var previews=[];
function buildChars(){
  var box=$("chars"); box.innerHTML=""; previews=[];
  CHARS.forEach(function(ch,i){
    var b=document.createElement("button");
    b.type="button"; b.className="char"+(i===charIdx?" sel":"");
    b.setAttribute("aria-label",ch.name+" select koro");
    var badge=document.createElement("span"); badge.className="badge"; badge.textContent="⭐";
    var cv=document.createElement("canvas"); cv.width=352; cv.height=352; /* 2x: crisp on big PC cards */
    cv.style.width="108px"; cv.style.height="108px";
    var nm=document.createElement("div"); nm.className="nm"; nm.textContent=ch.name;
    var pw=document.createElement("div"); pw.className="pw"; pw.textContent=ch.power+" · "+ch.desc;
    b.appendChild(badge); b.appendChild(cv); b.appendChild(nm); b.appendChild(pw);
    b.addEventListener("click",function(){
      charIdx=i; var selEv=zenMode?"zen":"start";
      primeAudio(selEv); sfx("click");
      playVoiceLine(selEv,true);   /* audible test in this tap gesture */
      var cards=box.children;
      for(var q=0;q<cards.length;q++) cards[q].classList.toggle("sel",q===i);
      updatePowerBtn(); showToast(ch.name+" ready! "+ch.desc);
    });
    box.appendChild(b);
    previews.push({ctx:cv.getContext("2d"),ch:ch,idx:i});
  });
}
function drawPreviews(now){
  if($("menu").hidden) return;
  var t=now/1000;
  for(var i=0;i<previews.length;i++){
    var pv=previews[i], c=pv.ctx, sel=pv.idx===charIdx;
    c.setTransform(2,0,0,2,0,0);
    c.clearRect(0,0,176,176);
    /* stage backdrop disc */
    var bg=c.createRadialGradient(88,74,10,88,88,86);
    bg.addColorStop(0,sel?"rgba(254,215,170,.95)":"rgba(186,230,253,.85)");
    bg.addColorStop(1,sel?"rgba(251,146,60,.25)":"rgba(125,211,252,.12)");
    c.fillStyle=bg; c.beginPath(); c.arc(88,88,84,0,7); c.fill();
    /* idle bounce + breathing */
    var bounce=Math.abs(Math.sin(t*3.4+i*1.1))*(sel?8:5);
    var breathe=1+Math.sin(t*3.4+i*1.1)*0.022;
    /* floating shadow */
    var shW=44-bounce*1.1;
    c.fillStyle="rgba(15,23,42,.28)";
    c.beginPath(); c.ellipse(88,160,shW,8,0,0,7); c.fill();
    c.fillStyle="rgba(15,23,42,.14)";
    c.beginPath(); c.ellipse(88,160,shW*1.35,10.5,0,0,7); c.fill();
    /* sparkles on selected */
    if(sel){
      c.fillStyle="rgba(245,158,11,.95)";
      for(var sp=0;sp<4;sp++){
        var sa=t*2.4+sp*1.57, sx=88+Math.cos(sa)*66, sy=84+Math.sin(sa)*58;
        c.save(); c.translate(sx,sy); c.rotate(sa);
        c.beginPath(); c.moveTo(0,-6); c.lineTo(1.8,-1.8); c.lineTo(6,0); c.lineTo(1.8,1.8);
        c.lineTo(0,6); c.lineTo(-1.8,1.8); c.lineTo(-6,0); c.lineTo(-1.8,-1.8);
        c.closePath(); c.fill(); c.restore();
      }
    }
    drawCharacter(c,84,160-bounce,140,pv.ch,t*7+i*1.3,false,false,1,
      {squash:breathe,idle:true});
  }
}

/* ================= Flow ================= */
var startCount=0;
function startGame(){
  primeAudio(zenMode?"zen":"start",true); stopVoice();
  startCount++;
  reset(); state="playing";
  $("menu").hidden=true; $("over").hidden=true; $("pauseOv").hidden=true;
  lastHud=""; updateHud(); updatePowerBtn();
  showBanner(zenMode?"🍵 Zen Mode — nishash naw, cha khaw":
    "🏃 "+CHARS[charIdx].name+" dour shuru, halay!",true,1700);
  showToast(zenMode?"Morte hobe na — aste dourao, cha nao, relax 🍵":CHARS[charIdx].desc,2600);
  sfx("whistle"); startMusic();
  /* start line immediately, inside the DOUR DAO gesture, every run */
  playVoiceLine(zenMode?"zen":"start",true);
  burst(playerX(),groundY()-70,"#f59e0b",18);
}
function toMenu(){
  stopMusic(); stopVoice();
  saveBestIfNeeded(); storageSet();
  reset(); state="menu";
  renderBest(); renderMissions();
  $("menu").hidden=false; $("over").hidden=true; $("pauseOv").hidden=true;
  lastHud=""; updateHud(); updatePowerBtn();
}
function togglePause(){
  if(state==="playing"){
    state="paused"; stopMusic(); stopVoice();
    $("pauseOv").hidden=false; $("btnPause").textContent="▶ Resume";
  }else if(state==="paused"){
    state="playing"; $("pauseOv").hidden=true; $("btnPause").textContent="⏸ Pause";
    sfx("whistle"); startMusic();
  }
}
$("btnStart").addEventListener("click",startGame);
$("btnRestart").addEventListener("click",startGame);
$("btnChange").addEventListener("click",toMenu);
$("btnQuit").addEventListener("click",toMenu);
$("btnResume").addEventListener("click",function(){ togglePause(); });
$("btnPause").addEventListener("click",function(){
  if(state==="playing"||state==="paused") togglePause();
  else showToast("Age DOUR DAO diye khela shuru koro! 🏃");
});
function syncSoundBtns(){
  var label=muted?"🔇 Sound OFF":"🔊 Sound ON";
  $("btnSound").textContent=label;
  var mb=$("btnSoundMenu"); if(mb) mb.textContent=label;
}
function toggleSound(){
  muted=!muted;
  ensureAudio();
  if(masterGain) masterGain.gain.setTargetAtTime(muted?0:1,audioCtx.currentTime,0.03);
  if(muted){ stopMusic(); stopVoice(); }
  else { primeAudio(zenMode?"zen":"start",state==="playing"); sfx("click");
    if(state==="playing") startMusic();
    else playVoiceLine(zenMode?"zen":"start",true); }
  syncSoundBtns();
}
$("btnSound").addEventListener("click",toggleSound);
function syncFullBtn(){
  var b=$("btnFull"); if(!b) return;
  b.textContent=document.fullscreenElement?"⛶ Exit Full":"⛶ Fullscreen";
}
(function(){
  var b=$("btnFull"); if(!b) return;
  b.addEventListener("click",function(){
    sfx("click");
    try{
      if(document.fullscreenElement){ document.exitFullscreen(); }
      else{
        var wrapEl=document.querySelector(".wrap");
        var req=wrapEl.requestFullscreen||wrapEl.webkitRequestFullscreen;
        if(!req) throw new Error("no fullscreen");
        var pr=req.call(wrapEl);
        if(pr && pr.catch) pr.catch(function(){ showToast("Fullscreen ekhane holo na — browser-er F11 chap dao ⛶"); });
      }
    }catch(e){ showToast("Fullscreen ekhane holo na — browser-er F11 chap dao ⛶"); }
  });
})();
$("btnSoundMenu").addEventListener("click",toggleSound);
syncSoundBtns();
$("btnCopy").addEventListener("click",function(){
  var text="🏃 CGPA Bachao! — Ami "+CHARS[charIdx].name+" hoye CGPA "+cgpa().toFixed(2)+
    " bachaisi, "+credits+" credits, "+Math.round(meters())+"m dour! Tor CGPA koto uthlo, huni na ni? 😎 "+
    challengeUrl();
  var btn=this;
  function done(){ btn.textContent="✅ Copy Hoise!"; setTimeout(function(){btn.textContent="📋 Score Copy Koro";},2000); }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done,function(){ fallback(); });
  }else fallback();
  function fallback(){
    var ta=document.createElement("textarea"); ta.value=text;
    ta.style.position="fixed"; ta.style.opacity="0"; document.body.appendChild(ta);
    ta.select(); try{ document.execCommand("copy"); done(); }catch(e){ showToast(text,4000); }
    document.body.removeChild(ta);
  }
});

/* button pops (start has its own whistle) */
["btnRestart","btnChange","btnQuit","btnResume","btnCopy"].forEach(function(id){
  $(id).addEventListener("click",function(){ sfx("click"); });
});
document.addEventListener("pointerdown",function(){ primeAudio(null,true); },{passive:true});
document.addEventListener("keydown",function(){ primeAudio(null,true); });

/* ================= Controls ================= */
function pressJump(e){ if(e) e.preventDefault(); if(state==="playing") jump(); }
$("btnJump").addEventListener("pointerdown",pressJump);
var duckBtn=$("btnDuck");
duckBtn.addEventListener("pointerdown",function(e){ e.preventDefault(); duck(true); });
["pointerup","pointerleave","pointercancel"].forEach(function(ev){
  duckBtn.addEventListener(ev,function(){ duckHeld=false; },{passive:true});
});
$("btnPower").addEventListener("pointerdown",function(e){ e.preventDefault(); usePower(); });

var touchStart=null;
canvas.addEventListener("pointerdown",function(e){
  touchStart={x:e.clientX,y:e.clientY,t:performance.now()};
  if(state==="playing") jump();
});
canvas.addEventListener("pointermove",function(e){
  if(!touchStart || state!=="playing") return;
  if(e.clientY-touchStart.y>42){ duckUntil=performance.now()+420; duck(true); touchStart=null; }
},{passive:true});
canvas.addEventListener("pointerup",function(){ touchStart=null; duckHeld=false; },{passive:true});
canvas.addEventListener("pointercancel",function(){ touchStart=null; duckHeld=false; },{passive:true});

document.addEventListener("keydown",function(e){
  var k=e.key;
  if([" ","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(k)>=0) e.preventDefault();
  if(e.repeat) return;
  if(k===" "||k==="ArrowUp"||k==="w"||k==="W"){
    if(state==="playing") jump();
    else if(state==="menu") startGame();
    else if(state==="over" && !$("over").hidden) startGame();
  }
  else if(k==="ArrowDown"||k==="s"||k==="S") duck(true);
  else if(k==="e"||k==="E"||k==="Shift") usePower();
  else if(k==="p"||k==="P"||k==="Escape"){ if(state==="playing"||state==="paused") togglePause(); }
});
document.addEventListener("keyup",function(e){
  if(e.key==="ArrowDown"||e.key==="s"||e.key==="S") duckHeld=false;
});
document.addEventListener("visibilitychange",function(){
  if(document.hidden && state==="playing") togglePause();
});

/* ================= Main loop =================
   Delta-time movement (capped, so a dropped frame never teleports
   the runner) + FPS monitor that steps quality down only while the
   device is actually struggling, and back up after sustained fast
   frames. Desktop therefore stays at full quality unless it proves
   it cannot hold it. Menu/pause screens render at half rate below
   full quality; gameplay always renders every frame.            */
var lastT=performance.now(), frameNo=0, lastPreviewT=0, pausedRendered=false;
var fpsAcc=0, fpsN=0, goodStreak=0, badStreak=0, lastQualityChange=performance.now()+1500;
function adaptQuality(now,rawMs){
  if(rawMs<=0 || rawMs>250 || state==="paused") return;
  fpsAcc+=rawMs; fpsN++;
  if(fpsN<50) return;
  var avg=fpsAcc/fpsN; fpsAcc=0; fpsN=0;
  /* PC is conservative: only a sustained drop under ~42fps (two bad
     windows in a row) steps it down, so a brief hitch never costs
     resolution. Phones react to one window under ~50fps. */
  if(avg>(IS_PHONE?20:24) && quality>0){
    if(++badStreak>=(IS_PHONE?1:2) && now-lastQualityChange>2500){
      quality--; goodStreak=0; badStreak=0; lastQualityChange=now; resize(true);
    }
  }else if(avg<17.4 && quality<2){
    /* holding vsync (60Hz = 16.7ms): step back up only after a
       sustained fast stretch, so borderline devices don't oscillate */
    badStreak=0;
    if(++goodStreak>=3 && now-lastQualityChange>8000){
      quality++; goodStreak=0; lastQualityChange=now; resize(true);
    }
  }else { goodStreak=0; badStreak=0; }
}
function loop(now){
  var rawMs=now-lastT;
  var dt=Math.min(0.033,rawMs/1000); lastT=now; frameNo++;
  adaptQuality(now,rawMs);
  update(dt,now);
  if(state==="paused"){
    if(!pausedRendered){ render(now); pausedRendered=true; }
  }else{
    pausedRendered=false;
    if(state==="playing" || frameNo%2===0) render(now); /* menu/over: 30fps bg is plenty on the big PC stage; gameplay every frame */
  }
  var previewGap=quality>=1?33:50; /* menu previews: 30fps is plenty, saves the big-stage menu */
  if(now-lastPreviewT>=previewGap){ lastPreviewT=now; drawPreviews(now); }
  requestAnimationFrame(loop);
}
resize();
buildChars();
updateHud(); updatePowerBtn();
requestAnimationFrame(function(now){ resize(); lastT=now; requestAnimationFrame(loop); });
