/* ============================================================
   CGPA Bachao! — game.js
   Made by Mr. Stranger
   A funny browser runner for CSE students: dodge Assignment,
   Viva and Attendance, collect Cha / Notes / Credits, and save
   your CGPA before Semester Break.

   Project structure:
     index.html            markup only
     assets/css/style.css  all styles
     assets/js/game.js     this file — characters, movement,
                           obstacles, power-ups, voice & BGM
     assets/images/        character faces, sprites, frames
     assets/audio/         BGM + voice packs (mp3)
   ============================================================ */
"use strict";
/* ================= Characters ================= */
/* Final lineup (real faces from their character sheets):
   Mursalin = BACKBENCHER, Afra = TOPPER, Rifat = LAST NIGHT PORUA,
   Roxy = CR BHAI, Shefaul = SIMP BHAI. Exactly these 5. */
var CHARS = [
  { id:"mursalin",name:"Mursalin", role:"🎒 BACKBENCHER", accent:"#2563eb",
    face:"assets/images/face-mursalin.jpg?v=5", sprite:"assets/images/sprite-mursalin-v4.png?v=6", frames:"assets/images/frames-mursalin-v6.webp?v=6", anchor:0.56,
    shirt:"#7fb0f0", shirtD:"#4a7fd4", shirtL:"#c7ddff",
    pants:"#8a8f98", pantsD:"#666c76", skin:"#e8b48c", skinD:"#c98d5f", hair:"#17130f", hairL:"#3d342a",
    shoe:"#f8fafc", shoeAccent:"#1e3a8a", desc:"🦘 Double Jump + cha boost", skill:"Cha Boost", cd:10 },
  { id:"afra",    name:"Afra",     role:"👑 TOPPER", accent:"#0e7490",
    face:"assets/images/face-afra.jpg?v=5", sprite:"assets/images/sprite-afra-v4.png?v=6", frames:"assets/images/frames-afra-v6.webp?v=6", anchor:0.62,
    shirt:"#17708e", shirtD:"#0d4a63", shirtL:"#3fa8c4",
    pants:"#14506e", pantsD:"#0c3a52", skin:"#f3c39b", skinD:"#d69a6e", hair:"#241a20", hairL:"#4a3542",
    shoe:"#f8fafc", shoeAccent:"#0e7490", desc:"📒 Notes Shield + ⭐ credit magnet", skill:"Notes Shield", cd:12 },
  { id:"rifat",   name:"Rifat",    role:"🌙 LAST NIGHT PORUA", accent:"#ea580c",
    face:"assets/images/face-rifat.jpg?v=5", sprite:"assets/images/sprite-rifat-v4.png?v=6", frames:"assets/images/frames-rifat-v6.webp?v=6", anchor:0.52,
    shirt:"#2b2f36", shirtD:"#15181d", shirtL:"#4b515b",
    pants:"#6d727b", pantsD:"#4c5158", skin:"#e2ac7c", skinD:"#c07f4e", hair:"#17130f", hairL:"#3d342a",
    shoe:"#f8fafc", shoeAccent:"#ea580c", desc:"🌙 Last Night Rush — speed boost!", skill:"Night Rush", cd:12 },
  { id:"roxy",    name:"Roxy",     role:"📋 CR BHAI", accent:"#1d4ed8",
    face:"assets/images/face-roxy.jpg?v=6", sprite:"assets/images/sprite-roxy-v4.png?v=6", frames:"assets/images/frames-roxy-v6.webp?v=6", anchor:0.52,
    shirt:"#f1f5f9", shirtD:"#cbd5e1", shirtL:"#ffffff",
    pants:"#1f2430", pantsD:"#11141c", skin:"#e2ac7c", skinD:"#c07f4e", hair:"#17130f", hairL:"#3d342a",
    shoe:"#f8fafc", shoeAccent:"#1d4ed8", desc:"❄️ CR Freeze — sob obstacle freeze!", skill:"CR Freeze", cd:13 },
  { id:"shefaul", name:"Shefaul",  role:"💘 SIMP BHAI", accent:"#db2777",
    face:"assets/images/face-shefaul.jpg?v=6", sprite:"assets/images/sprite-shefaul-v4.png?v=6", frames:"assets/images/frames-shefaul-v6.webp?v=6", anchor:0.52,
    shirt:"#f8fafc", shirtD:"#d7dee9", shirtL:"#ffffff",
    pants:"#26262b", pantsD:"#151519", skin:"#e8b48c", skinD:"#c98d5f", hair:"#17130f", hairL:"#3d342a",
    shoe:"#f8fafc", shoeAccent:"#334155", desc:"💘 Help Boost — speed + credit magnet!", skill:"Help Boost", cd:12 }
];
/* Hero images: preload + cache-bust retry. v6 frame sheets are the
   character; the whole sprite is only a loading fallback — never a
   poster photo-card, never a cartoon/vector character. */
var FACE_IMGS={}, SPRITE_IMGS={}, FRAME_IMGS={}, SPRITE_BAD={};
function imgReady(im){ return !!(im && im.complete && im.naturalWidth>0); }
function spriteHasPixels(im){
  try{
    var c=document.createElement("canvas"); c.width=48; c.height=48;
    var g=c.getContext("2d"); g.drawImage(im,0,0,48,48);
    var d=g.getImageData(0,0,48,48).data, hit=0;
    for(var i=3;i<d.length;i+=4) if(d[i]>16) hit++;
    return hit>40; /* >~1.7% opaque: a real character, not a blank */
  }catch(e){ return true; } /* tainted canvas: trust the load */
}
function loadHeroImg(url,isSprite,id){
  var im=new Image(), tries=0;
  im.decoding="async";
  function retry(){
    if(tries>=6){ if(isSprite) SPRITE_BAD[id]=true; return; }
    var wait=350*Math.pow(1.7,tries); tries++;
    setTimeout(function(){
      im.src=url+(url.indexOf("?")>=0?"&":"?")+"r="+Date.now()+"_"+tries;
    },wait);
  }
  im.onload=function(){
    if(isSprite && !spriteHasPixels(im)){ retry(); return; }
    if(isSprite) delete SPRITE_BAD[id];
    if(im.decode) im.decode().catch(function(){});
  };
  im.onerror=retry;
  im.src=url;
  return im;
}
CHARS.forEach(function(ch){
  if(ch.face)   FACE_IMGS[ch.id]  =loadHeroImg(ch.face,false,ch.id);
  if(ch.sprite) SPRITE_IMGS[ch.id]=loadHeroImg(ch.sprite,true,ch.id);
  if(ch.frames) FRAME_IMGS[ch.id]=loadHeroImg(ch.frames,false,ch.id);
});
var charIdx = 0;

/* ================= DOM ================= */
function $(id){ return document.getElementById(id); }
var canvas=$("game"), ctx=canvas.getContext("2d",{alpha:false,desynchronized:true}), stage=$("stage");
var hudCgpa=$("hudCgpa"), hudCredits=$("hudCredits"), hudProg=$("hudProg"), hudSem=$("hudSem"),
    progBar=$("progBar"), hudShield=$("hudShield"), hudBest=$("hudBest"),
    banner=$("banner"), toast=$("toast");

/* Animated title letters */
(function(){
  var h=$("gameTitle"), text=h.textContent; h.textContent="";
  for(var i=0;i<text.length;i++){
    var sp=document.createElement("span"); sp.className="lt";
    sp.textContent=text[i]===" "?"\u00a0":text[i];
    sp.style.animationDelay=(i*0.09)+"s";
    h.appendChild(sp);
  }
})();

/* ================= Audio: in-browser WebAudio music + cartoon SFX =================
   No external files. Starts only after first user tap/click.            */
var audioCtx=null, masterGain=null, musicGain=null, sfxGain=null, noiseBuf=null, muted=false;
function ensureAudio(){
  try{
    if(!audioCtx){
      audioCtx=new (window.AudioContext||window.webkitAudioContext)();
      masterGain=audioCtx.createGain(); masterGain.gain.value=muted?0:1;
      masterGain.connect(audioCtx.destination);
      musicGain=audioCtx.createGain(); musicGain.gain.value=0.15; musicGain.connect(masterGain);
      sfxGain=audioCtx.createGain(); sfxGain.gain.value=0.9; sfxGain.connect(masterGain);
      noiseBuf=audioCtx.createBuffer(1,audioCtx.sampleRate*1,audioCtx.sampleRate);
      var d=noiseBuf.getChannelData(0);
      for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    }
    if(audioCtx.state==="suspended") audioCtx.resume();
  }catch(e){}
  return !!audioCtx;
}
function tone(o){ /* {f,f2,t,dur,type,vol,dest,curve} */
  if(!audioCtx) return;
  var t=o.t||audioCtx.currentTime, osc=audioCtx.createOscillator(), g=audioCtx.createGain();
  osc.type=o.type||"sine"; osc.frequency.setValueAtTime(o.f,t);
  if(o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(30,o.f2),t+o.dur);
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(o.vol||0.12,t+(o.attack||0.008));
  g.gain.exponentialRampToValueAtTime(0.0001,t+o.dur);
  osc.connect(g); g.connect(o.dest||sfxGain);
  osc.start(t); osc.stop(t+o.dur+0.05);
}
function noiseHit(o){ /* {t,dur,vol,filter,f,f2,q,dest} */
  if(!audioCtx) return;
  var t=o.t||audioCtx.currentTime, src=audioCtx.createBufferSource();
  src.buffer=noiseBuf; src.loop=true;
  var fl=audioCtx.createBiquadFilter(); fl.type=o.filter||"bandpass";
  fl.frequency.setValueAtTime(o.f||1000,t); fl.Q.value=o.q||0.9;
  if(o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2,t+o.dur);
  var g=audioCtx.createGain();
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(o.vol||0.1,t+(o.attack||0.01));
  g.gain.exponentialRampToValueAtTime(0.0001,t+o.dur);
  src.connect(fl); fl.connect(g); g.connect(o.dest||sfxGain);
  src.start(t); src.stop(t+o.dur+0.05);
}
function now(){ return audioCtx?audioCtx.currentTime:0; }

/* ---- Funny cartoon SFX ---- */
function sfx(name){
  if(muted || !ensureAudio()) return;
  var t=now();
  if(name==="jump"){            /* boing spring */
    var o=audioCtx.createOscillator(), g=audioCtx.createGain();
    o.type="sine";
    o.frequency.setValueAtTime(190,t);
    o.frequency.exponentialRampToValueAtTime(560,t+0.09);
    o.frequency.exponentialRampToValueAtTime(330,t+0.16);
    o.frequency.exponentialRampToValueAtTime(470,t+0.23);
    o.frequency.exponentialRampToValueAtTime(410,t+0.3);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(0.16,t+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.32);
    o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t+0.36);
    tone({f:880,f2:1320,t:t+0.03,dur:0.14,type:"triangle",vol:0.045});
  }
  else if(name==="duck"){       /* slide-whistle down */
    tone({f:1450,f2:480,t:t,dur:0.3,type:"sine",vol:0.10});
    tone({f:1450,f2:480,t:t,dur:0.3,type:"triangle",vol:0.04});
  }
  else if(name==="star"){       /* pop + sparkle arpeggio */
    tone({f:620,f2:1180,t:t,dur:0.09,type:"sine",vol:0.14});
    [1318,1568,2093].forEach(function(f,i){
      tone({f:f,t:t+0.05+i*0.06,dur:0.22,type:"triangle",vol:0.09});
    });
  }
  else if(name==="cha"||name==="slurp"){  /* cha slurp + happy ding */
    noiseHit({t:t,dur:0.34,vol:0.10,filter:"bandpass",f:500,f2:1900,q:2.2,attack:0.06});
    tone({f:1046,t:t+0.30,dur:0.3,type:"sine",vol:0.09});
    tone({f:1568,t:t+0.30,dur:0.34,type:"sine",vol:0.05});
  }
  else if(name==="shield"){     /* bubble pop */
    tone({f:430,f2:980,t:t,dur:0.13,type:"sine",vol:0.17});
    tone({f:1500,f2:2100,t:t+0.07,dur:0.16,type:"triangle",vol:0.07});
    noiseHit({t:t+0.02,dur:0.08,vol:0.05,filter:"highpass",f:2600});
  }
  else if(name==="freeze"){     /* CR Bhai ice chime */
    [1568,2093,2637,3136].forEach(function(f,i){
      tone({f:f,t:t+i*0.07,dur:0.5,type:"sine",vol:0.08});
    });
    noiseHit({t:t,dur:0.5,vol:0.035,filter:"highpass",f:5200});
  }
  else if(name==="ghost"){      /* Proxy whoosh */
    noiseHit({t:t,dur:0.55,vol:0.13,filter:"bandpass",f:2400,f2:320,q:1.4,attack:0.12});
    tone({f:880,f2:220,t:t,dur:0.5,type:"sine",vol:0.05});
  }
  else if(name==="paper"){      /* report throw whoosh */
    noiseHit({t:t,dur:0.32,vol:0.14,filter:"bandpass",f:700,f2:3200,q:1.1,attack:0.05});
    tone({f:520,f2:1040,t:t+0.04,dur:0.2,type:"triangle",vol:0.04});
  }
  else if(name==="magnet"){     /* zap arpeggio */
    [523,784,1046,1568].forEach(function(f,i){
      tone({f:f,f2:f*1.5,t:t+i*0.055,dur:0.16,type:"square",vol:0.045});
    });
  }
  else if(name==="power"){
    noiseHit({t:t,dur:0.35,vol:0.11,filter:"bandpass",f:400,f2:2600,q:1.2,attack:0.04});
    tone({f:300,f2:980,t:t,dur:0.32,type:"sawtooth",vol:0.05});
  }
  else if(name==="smash"){      /* paper burst thud */
    noiseHit({t:t,dur:0.28,vol:0.20,filter:"lowpass",f:1400,f2:220});
    tone({f:190,f2:60,t:t,dur:0.3,type:"sine",vol:0.20});
    tone({f:1244,t:t+0.05,dur:0.18,type:"triangle",vol:0.06});
  }
  else if(name==="warn"){       /* Final Exam alarm sting */
    tone({f:98,f2:55,t:t,dur:0.55,type:"sine",vol:0.22});
    [0,0.22].forEach(function(off){
      tone({f:880,t:t+off,dur:0.16,type:"square",vol:0.055});
      tone({f:659,t:t+off+0.11,dur:0.16,type:"square",vol:0.055});
    });
  }
  else if(name==="hit"){        /* crash + sad trombone wah wah wah */
    noiseHit({t:t,dur:0.4,vol:0.24,filter:"lowpass",f:2200,f2:180});
    tone({f:220,f2:48,t:t,dur:0.45,type:"sine",vol:0.24});
    var notes=[311,294,277,262];   /* Eb D Db C */
    notes.forEach(function(f,i){
      var st=t+0.38+i*0.34, dur=i===3?0.85:0.32;
      var osc=audioCtx.createOscillator(), fl=audioCtx.createBiquadFilter(), g=audioCtx.createGain();
      osc.type="sawtooth";
      osc.frequency.setValueAtTime(f*1.06,st);
      osc.frequency.exponentialRampToValueAtTime(f,st+0.09);
      if(i===3) osc.frequency.exponentialRampToValueAtTime(f*0.94,st+dur);
      fl.type="lowpass"; fl.Q.value=2.2;
      fl.frequency.setValueAtTime(500,st);
      fl.frequency.exponentialRampToValueAtTime(1500,st+0.10);   /* "wah" open */
      fl.frequency.exponentialRampToValueAtTime(650,st+dur);
      g.gain.setValueAtTime(0.0001,st);
      g.gain.exponentialRampToValueAtTime(0.13,st+0.05);
      g.gain.setValueAtTime(0.13,st+dur-0.09);
      g.gain.exponentialRampToValueAtTime(0.0001,st+dur);
      osc.connect(fl); fl.connect(g); g.connect(sfxGain);
      osc.start(st); osc.stop(st+dur+0.05);
    });
  }
  else if(name==="click"){      /* button pop */
    tone({f:760,f2:340,t:t,dur:0.09,type:"sine",vol:0.13});
  }
  else if(name==="whistle"){    /* referee start whistle, two toots */
    [0,0.24].forEach(function(off,idx){
      var st=t+off, dur=idx===0?0.16:0.34;
      var osc=audioCtx.createOscillator(), g=audioCtx.createGain(), lfo=audioCtx.createOscillator(), lg=audioCtx.createGain();
      osc.type="triangle"; osc.frequency.value=2350;
      lfo.frequency.value=42; lg.gain.value=0.05;
      g.gain.setValueAtTime(0.0001,st);
      g.gain.exponentialRampToValueAtTime(0.085,st+0.02);
      g.gain.setValueAtTime(0.085,st+dur-0.04);
      g.gain.exponentialRampToValueAtTime(0.0001,st+dur);
      lfo.connect(lg); lg.connect(g.gain);
      osc.connect(g); g.connect(sfxGain);
      osc.start(st); osc.stop(st+dur+0.05); lfo.start(st); lfo.stop(st+dur+0.05);
    });
  }
  else if(name==="fanfare"){    /* semester clear */
    [523,659,784,1046].forEach(function(f,i){
      tone({f:f,t:t+i*0.09,dur:0.34,type:"triangle",vol:0.11});
      tone({f:f*2,t:t+i*0.09,dur:0.3,type:"sine",vol:0.04});
    });
  }
}

/* ---- Cheerful looping music: marimba plucks + bass + light percussion ---- */
var musicTimer=null, musicStep=0, musicNextTime=0, musicLoopCount=0;
var STEP_DUR=60/132/2;  /* 132 BPM eighth notes */
var CHORDS=[ [48,52,55], [43,47,50], [45,48,52], [41,45,48] ];        /* C G Am F (midi) */
var BASS=[36,43,45,41];
/* playful pentatonic melody, 4 bars x 8 eighths, 0 = rest (midi) */
var MELODY=[
  72,0,76,79, 76,0,72,74,
  71,0,74,79, 74,0,71,69,
  72,0,76,81, 79,76,74,72,
  74,0,72,69, 67,69,72,0
];
function midiF(m){ return 440*Math.pow(2,(m-69)/12); }
function pluck(f,t,vol,dur){
  tone({f:f,t:t,dur:dur||0.34,type:"sine",vol:vol,dest:musicGain,attack:0.004});
  tone({f:f*2,t:t,dur:(dur||0.34)*0.55,type:"triangle",vol:vol*0.38,dest:musicGain,attack:0.003});
  tone({f:f*3.98,t:t,dur:0.09,type:"sine",vol:vol*0.14,dest:musicGain,attack:0.002});
}
function scheduleStep(step,t){
  var bar=Math.floor(step/8)%4, beat=step%8;
  var mel=MELODY[step%32];
  if(mel) pluck(midiF(mel),t,0.20);
  if(beat===0||beat===4) pluck(midiF(BASS[bar]),t,0.26,0.5);            /* bass */
  if(beat===2||beat===6){                                                /* chord stab */
    CHORDS[bar].forEach(function(m){ pluck(midiF(m+12),t,0.075,0.3); });
  }
  if(beat%2===0) tone({f:150,f2:52,t:t,dur:0.14,type:"sine",vol:0.20,dest:musicGain}); /* kick */
  if(beat%2===1) noiseHit({t:t,dur:0.05,vol:0.045,filter:"highpass",f:6800,dest:musicGain}); /* hat */
  if(beat===4) noiseHit({t:t,dur:0.11,vol:0.07,filter:"bandpass",f:1900,q:0.8,dest:musicGain}); /* clap-ish */
  /* cartoon slide-whistle accent at end of every 2nd loop */
  if(step%32===30 && musicLoopCount%2===1){
    tone({f:620,f2:1480,t:t,dur:0.34,type:"sine",vol:0.055,dest:musicGain});
    tone({f:1480,f2:920,t:t+0.34,dur:0.3,type:"sine",vol:0.05,dest:musicGain});
  }
}
function musicScheduler(){
  if(!audioCtx) return;
  while(musicNextTime < audioCtx.currentTime + 0.28){
    scheduleStep(musicStep,musicNextTime);
    musicStep++;
    if(musicStep%32===0) musicLoopCount++;
    musicNextTime+=STEP_DUR;
  }
}
function startMusic(){
  if(muted) return;
  if(startBgmFile()) return;
  if(!ensureAudio()) return;
  if(musicTimer) return;                    /* never stack loops */
  musicStep=0; musicLoopCount=0;
  musicNextTime=audioCtx.currentTime+0.06;
  musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
  musicGain.gain.setTargetAtTime(0.15,audioCtx.currentTime,0.15);
  musicScheduler();
  musicTimer=setInterval(musicScheduler,90);
}
function stopMusic(){
  stopBgmFile();
  if(musicTimer){ clearInterval(musicTimer); musicTimer=null; }
}
/* ===== ElevenLabs audio: funny BGM loop + CUTE voice lines =====
   Shefaul: "Subhajit - Energetic Reels Creator" natural Bengali pack
   (assets/audio/shefaul-*.mp3?v=2, rate 1.00 — no robot pitch-up).
   Baki lines: "Binod - Energetic Bengali Social Media" (light/cute pack v2,
   replaces the old deep voice). All mp3s live in assets/audio/
   (bgm-loop.mp3 + v2-*.mp3 + shefaul-*.mp3) and load by relative
   path — same on GitHub Pages and Vercel.
   WebAudio cartoon SFX stay; WebAudio music is only a fallback.      */
var AUDIO_ASSETS={
  bgm:"assets/audio/bgm-loop.mp3",
  voice:{
    start:"assets/audio/v2-start.mp3",
    low:"assets/audio/v2-cg-low.mp3",
    viva:"assets/audio/v2-viva-bass.mp3",
    hard:"assets/audio/v2-question-hard.mp3",
    warn:"assets/audio/v2-final-exam.mp3",
    cha:"assets/audio/v2-cha-turbo.mp3",
    proxy:"assets/audio/v2-proxy.mp3",
    assignment:"assets/audio/v2-assignment.mp3",
    palao:"assets/audio/v2-noakhali-palao.mp3",
    sirAbsent:"assets/audio/v2-sir-absent.mp3",
    zen:"assets/audio/v2-zen-relax.mp3",
    shefSelect:"assets/audio/shefaul-apu-ami-achi.mp3?v=2",
    shefSkill:"assets/audio/shefaul-eka-parba-na.mp3?v=2",
    shefRun1:"assets/audio/shefaul-bag-ta-dao.mp3?v=2",
    shefRun2:"assets/audio/shefaul-notes-lagbe.mp3?v=2",
    shefRun3:"assets/audio/shefaul-cha-khaba-apu.mp3?v=2",
    over:"assets/audio/v2-gameover.mp3"
  }
};
/* bubble text matches the recorded line exactly */
var VOICE_LINES={
  start:"Dour dao! CGPA bachao!",
  low:"Kire, CG low ken?",
  viva:"Halay kamda korlo ki! Sir viva-te bass diye diche!",
  hard:"Question hard korse re, matha ghurtese!",
  warn:"Palao palao, Final Exam ashtese!",
  cha:"Cha khaisi, ekhon turbo!",
  proxy:"Proxy dhora porse!",
  assignment:"Mor jala, assignment abar ailo!",
  palao:"Kire, huni na ni? Palao!",
  sirAbsent:"Sir ajke ashbe na, party!",
  zen:"Nishash naw, cha khaw, relax.",
  shefSelect:"Apu, ami achi to!",
  shefSkill:"Tumi eka parba na, ami kore dicchi!",
  shefRun1:"Apu, bag ta dao, ami boye nicchi!",
  shefRun2:"Notes lagbe? Ami ready, sudhu bolo!",
  shefRun3:"Cha khaba apu? Ami ene dicchi!",
  over:"Ahare, CGPA shesh!"
};
/* character-wise voice feel: slight pitch-up per runner, always cute/light
   (preservesPitch=false, so rate>1 raises pitch; never pitch down/deep) */
var CHAR_VOICE_RATE={ mursalin:1.04, afra:1.20, rifat:1.16, roxy:1.00, shefaul:1.00 }; /* Shefaul: 1.00 = Subhajit-er ashol natural pitch, robot pitch-up na */
var BGM_VOLUME=0.13, BGM_DUCK_VOLUME=0.008;   /* deep duck: voice sits on top */
/* Voice engine v3 (reliability fix):
   - Primary playback is WebAudio decoded buffers. The AudioContext is
     resumed inside a real tap, after which buffer sources can start at
     any moment (spawn/approach/collect timers) without per-element
     autoplay rejection -- the old HTMLAudio-only path could be refused
     outside a gesture, leaving a silent text bubble.
   - A line that arrives while another is speaking (or in the short gap
     after one) is QUEUED by priority and spoken next, never dropped
     into a text-only fallback. Important lines preempt calm ones.
   - Per-line gain evens out loudness (measured mean -20..-25 dB across
     the 12 clips) through a gentle compressor so nothing clips.
   - HTMLAudio elements remain only as a fallback if decoding fails.  */
var VOICE_PRIORITY={ over:100, shefSelect:96, start:95, assignment:90, shefSkill:88, warn:86, palao:84,
  viva:82, hard:80, sirAbsent:72, proxy:68, low:62, cha:54, shefRun1:48, shefRun2:48, shefRun3:48, zen:44 };
var VOICE_GAIN={ start:1.05, low:1.55, viva:1.32, hard:1.50, warn:1.05,
  cha:1.25, proxy:1.05, assignment:1.08, palao:1.18, sirAbsent:1.20,
  zen:1.75, over:1.40, shefSelect:0.92, shefSkill:0.92, shefRun1:0.95, shefRun2:0.92, shefRun3:0.90 /* Subhajit clips ~3dB louder, tai gain kom */ };
/* same line will not repeat inside this window (bubble also stays away,
   so a repeat is never shown as silent text) */
var VOICE_REPEAT_MS={ assignment:6500, viva:6500, hard:9000, cha:6000,
  low:9000, proxy:7000, palao:9000, warn:9000, sirAbsent:9000, zen:8000,
  start:0, over:0, shefSelect:0, shefSkill:0, shefRun1:14000, shefRun2:14000, shefRun3:14000 };
var zenMode=false, funnyBubbleUntil=0;
function bgmTarget(){ return zenMode?0.05:BGM_VOLUME; }
var bgmAudio=null, bgmFileFailed=false, bgmFadeTimer=null;
var voiceEls={}, currentVoiceEl=null, currentVoiceSrc=null,
    currentVoiceEvent=null, currentVoiceVia=null, currentVoiceStartedAt=0,
    currentVoiceDurMs=0, lastVoiceEvent=null, lastVoicePlayedAt={},
    voiceQueue=[], voiceGapUntil=0, voiceDrainTimer=null,
    speechTimer=null, voiceDuckTimer=null, voiceLog=[], voiceSeq=0;
var voiceBuffers={}, voiceBufferState={}, voiceGainNode=null, voiceComp=null;
function voiceLogPush(e){
  e.t=Date.now(); voiceLog.push(e);
  if(voiceLog.length>80) voiceLog.shift();
}
function getBgmEl(){
  if(!bgmAudio){
    bgmAudio=new Audio(AUDIO_ASSETS.bgm);
    bgmAudio.loop=true; bgmAudio.preload="auto"; bgmAudio.volume=BGM_VOLUME;
    bgmAudio.addEventListener("error",function(){
      if(bgmFileFailed) return;
      bgmFileFailed=true; bgmAudio=null;
      if(state==="playing" && !muted) startMusic();   /* WebAudio fallback */
    });
  }
  return bgmAudio;
}
function getVoiceEl(event){
  if(!voiceEls[event]){
    var el=new Audio(AUDIO_ASSETS.voice[event]);
    el.preload="auto"; el.volume=1.0;
    voiceEls[event]=el;
  }
  return voiceEls[event];
}
/* ---- decode all clips to WebAudio buffers (idle, staggered by the
   decoder itself; ~350 KB total, no gameplay jank) ---- */
function decodeVoiceBuffers(){
  if(!ensureAudio() || !audioCtx.decodeAudioData) return;
  Object.keys(AUDIO_ASSETS.voice).forEach(function(ev){
    if(voiceBufferState[ev]) return;
    voiceBufferState[ev]="loading";
    var settled=false;
    function ok(buf){
      if(settled) return; settled=true;
      voiceBuffers[ev]=buf; voiceBufferState[ev]="ready";
    }
    function fail(){
      if(settled) return; settled=true;
      voiceBufferState[ev]="failed";
      voiceLogPush({event:ev,ok:false,via:"decode"});
    }
    try{
      var src=AUDIO_ASSETS.voice[ev];
      if(src.indexOf("data:")===0){
        var bin=atob(src.split(",")[1]);
        var ab=new ArrayBuffer(bin.length), bytes=new Uint8Array(ab);
        for(var i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
        var p=audioCtx.decodeAudioData(ab,ok,fail);
        if(p && p.then) p.then(ok,fail);
      }else{ /* owned asset file (Shefaul pack): fetch + decode */
        fetch(src).then(function(r){
          if(!r.ok) throw new Error("voice fetch "+r.status);
          return r.arrayBuffer();
        }).then(function(ab){
          var p2=audioCtx.decodeAudioData(ab,ok,fail);
          if(p2 && p2.then) p2.then(ok,fail);
        }).catch(fail);
      }
    }catch(e){ fail(); }
  });
}
function voiceDest(){
  if(!audioCtx) return null;
  if(!voiceGainNode){
    voiceComp=audioCtx.createDynamicsCompressor();
    voiceComp.threshold.value=-18; voiceComp.knee.value=24;
    voiceComp.ratio.value=8; voiceComp.attack.value=0.003;
    voiceComp.release.value=0.18;
    voiceGainNode=audioCtx.createGain(); voiceGainNode.gain.value=1;
    voiceGainNode.connect(voiceComp); voiceComp.connect(masterGain);
  }
  return voiceGainNode;
}
/* Warm up after first paint: BGM element + decoded voice buffers, so the
   first DOUR DAO tap already has every line ready to speak. */
setTimeout(function(){
  try{ ensureAudio(); decodeVoiceBuffers(); getBgmEl(); }catch(e){}
},900);

function setBgmVolume(v){ if(bgmAudio) bgmAudio.volume=Math.max(0,Math.min(1,v)); }
function fadeBgmTo(target,ms){
  if(!bgmAudio) return;
  clearInterval(bgmFadeTimer);
  var from=bgmAudio.volume, steps=Math.max(1,Math.round(ms/50)), n=0;
  bgmFadeTimer=setInterval(function(){
    n++; setBgmVolume(from+(target-from)*(n/steps));
    if(n>=steps) clearInterval(bgmFadeTimer);
  },50);
}
function duckMusic(on){
  if(bgmAudio && !bgmAudio.paused) fadeBgmTo(on?BGM_DUCK_VOLUME:bgmTarget(), on?120:420);
  if(audioCtx && musicGain)
    musicGain.gain.setTargetAtTime(on?0.02:0.15,audioCtx.currentTime,0.10);
}
function voiceIsPlaying(){
  return !!(currentVoiceSrc ||
    (currentVoiceEl && !currentVoiceEl.paused && !currentVoiceEl.ended));
}
function showVoiceBubble(event,durMs){
  var sp=$("speech"); if(!sp) return;
  sp.textContent=VOICE_LINES[event];
  sp.setAttribute("data-who","🎙️ "+CHARS[charIdx].name);
  sp.className="speech show"+(event==="over"?" over":"");
  clearTimeout(speechTimer);
  funnyBubbleUntil=performance.now()+durMs+500;
  speechTimer=setTimeout(function(){
    if(!voiceIsPlaying() && !voiceQueue.length) sp.className="speech";
  },durMs);
}
function stopCurrentVoice(){
  voiceSeq++;                       /* invalidate pending callbacks */
  if(currentVoiceSrc){
    try{ currentVoiceSrc.onended=null; currentVoiceSrc.stop(); }catch(e){}
    currentVoiceSrc=null;
  }
  if(currentVoiceEl){
    currentVoiceEl._primeToken=(currentVoiceEl._primeToken||0)+1;
    try{ currentVoiceEl.pause(); currentVoiceEl.currentTime=0; }catch(e){}
    currentVoiceEl=null;
  }
  currentVoiceEvent=null; currentVoiceVia=null;
  clearTimeout(voiceDuckTimer);
}
function stopVoice(){
  voiceQueue=[]; clearTimeout(voiceDrainTimer); voiceGapUntil=0;
  stopCurrentVoice(); duckMusic(false);
  var sp=$("speech"); if(sp) sp.className="speech";
  clearTimeout(speechTimer); funnyBubbleUntil=0;
}
function finishVoice(event,seq){
  if(seq!==voiceSeq) return;
  currentVoiceSrc=null; currentVoiceEl=null;
  currentVoiceEvent=null; currentVoiceVia=null;
  clearTimeout(voiceDuckTimer);
  voiceGapUntil=performance.now()+(zenMode?1100:650);
  if(voiceQueue.length){ duckMusic(true); scheduleVoiceDrain(); }
  else duckMusic(false);
}
function scheduleVoiceDrain(){
  clearTimeout(voiceDrainTimer);
  var wait=Math.max(0,voiceGapUntil-performance.now());
  voiceDrainTimer=setTimeout(drainVoiceQueue,wait+20);
}
function drainVoiceQueue(){
  if(muted || voiceIsPlaying()) return;
  var tNow=performance.now();
  voiceQueue=voiceQueue.filter(function(q){ return tNow-q.at<8000; });
  if(!voiceQueue.length){ duckMusic(false); return; }
  if(tNow<voiceGapUntil){ scheduleVoiceDrain(); return; }
  voiceQueue.sort(function(a,b){ return b.pri-a.pri || a.at-b.at; });
  var next=voiceQueue.shift();
  startVoiceNow(next.event);
}
function startVoiceNow(event){
  var seq=++voiceSeq, rate=CHAR_VOICE_RATE[CHARS[charIdx].id]||1;
  lastVoiceEvent=event; currentVoiceEvent=event;
  lastVoicePlayedAt[event]=performance.now();
  currentVoiceStartedAt=performance.now();
  var buf=voiceBuffers[event], durMs=2600;
  if(buf && isFinite(buf.duration) && buf.duration>0)
    durMs=Math.max(1800,buf.duration/rate*1000);
  else{
    try{ var d=getVoiceEl(event).duration;
      if(isFinite(d)&&d>0) durMs=Math.max(1800,d/rate*1000); }catch(e){}
  }
  currentVoiceDurMs=durMs;
  showVoiceBubble(event,durMs+350);   /* bubble and voice start together */
  duckMusic(true);
  clearTimeout(voiceDuckTimer);
  voiceDuckTimer=setTimeout(function(){ finishVoice(event,seq); },durMs+1200);
  if(buf && audioCtx){
    try{
      if(audioCtx.state==="suspended") audioCtx.resume();
      var src=audioCtx.createBufferSource(); src.buffer=buf;
      src.playbackRate.value=rate;
      var g=audioCtx.createGain(); g.gain.value=VOICE_GAIN[event]||1;
      src.connect(g); g.connect(voiceDest());
      src.onended=function(){ finishVoice(event,seq); };
      currentVoiceSrc=src; currentVoiceVia="webaudio";
      src.start();
      voiceLogPush({event:event,ok:true,via:"webaudio",gain:VOICE_GAIN[event]||1});
      return;
    }catch(e){ currentVoiceSrc=null; }
  }
  currentVoiceVia="element";
  attemptVoice(getVoiceEl(event),event,false,seq);
}
function playVoiceLine(event,force){
  var line=VOICE_LINES[event]; if(!line) return false;
  var tNow=performance.now(), pri=VOICE_PRIORITY[event]||50;
  if(muted){                          /* Sound OFF: bubble only, by choice */
    showVoiceBubble(event,2600);
    voiceLogPush({event:event,ok:false,via:"muted"});
    return true;
  }
  ensureAudio();
  if(audioCtx && audioCtx.state==="suspended") audioCtx.resume();
  decodeVoiceBuffers();
  if(force){                          /* start / game-over / tap test wins */
    voiceQueue=[]; clearTimeout(voiceDrainTimer); voiceGapUntil=0;
    stopCurrentVoice();
    startVoiceNow(event);
    return true;
  }
  /* same line already speaking or queued: already covered, no duplicate */
  if(currentVoiceEvent===event && voiceIsPlaying()) return true;
  for(var i=0;i<voiceQueue.length;i++)
    if(voiceQueue[i].event===event) return true;
  /* repeat guard: stay quiet entirely rather than show silent text */
  var repeatMs=VOICE_REPEAT_MS[event]||0;
  if(repeatMs && tNow-(lastVoicePlayedAt[event]||0)<repeatMs){
    voiceLogPush({event:event,ok:false,via:"repeat-guard"});
    return true;
  }
  if(voiceIsPlaying() || tNow<voiceGapUntil){
    /* important line preempts a calm one instead of waiting behind it */
    var curPri=VOICE_PRIORITY[currentVoiceEvent]||0;
    if(voiceIsPlaying() && pri>=82 && curPri<=56){
      voiceLogPush({event:event,ok:true,via:"preempt",over:currentVoiceEvent});
      stopCurrentVoice(); voiceGapUntil=0;
      startVoiceNow(event);
      return true;
    }
    voiceQueue.push({event:event,pri:pri,at:tNow});
    voiceQueue.sort(function(a,b){ return b.pri-a.pri || a.at-b.at; });
    if(voiceQueue.length>3) voiceQueue.length=3;  /* keep 3 most important */
    voiceLogPush({event:event,ok:true,via:"queued"});
    scheduleVoiceDrain();
    return true;                      /* accepted: caller must not text-fallback */
  }
  startVoiceNow(event);
  return true;
}
/* HTMLAudio fallback (decode unavailable): play one element; on rejection
   retry once fresh, then wait briefly for the decoded buffer to rescue. */
function attemptVoice(el,event,isRetry,seq){
  try{
    el._primeToken=(el._primeToken||0)+1;   /* prime callback cannot kill this */
    el.pause(); el.currentTime=0;
    el.muted=false; el.volume=1.0;
    el.playbackRate=CHAR_VOICE_RATE[CHARS[charIdx].id]||1;
    el.preservesPitch=false; el.webkitPreservesPitch=false;
    currentVoiceEl=el; voiceEls[event]=el;
    el.onended=function(){ finishVoice(event,seq); };
    var p=el.play();
    if(p&&p.then) p.then(function(){
      el._primed=true;
      voiceLogPush({event:event,ok:true,via:"element",retry:!!isRetry});
    },function(){
      voiceLogPush({event:event,ok:false,via:"element",retry:!!isRetry});
      if(seq!==voiceSeq) return;
      if(!isRetry){
        var fresh=new Audio(AUDIO_ASSETS.voice[event]);
        fresh.preload="auto"; fresh.volume=1.0;
        attemptVoice(fresh,event,true,seq); return;
      }
      rescueWithBuffer(event,seq,0);
    });
  }catch(e){
    if(seq!==voiceSeq) return;
    if(!isRetry) attemptVoice(new Audio(AUDIO_ASSETS.voice[event]),event,true,seq);
    else rescueWithBuffer(event,seq,0);
  }
}
function rescueWithBuffer(event,seq,tries){
  if(seq!==voiceSeq || muted) return;
  if(voiceBuffers[event] && audioCtx){
    currentVoiceEl=null;
    voiceLogPush({event:event,ok:true,via:"buffer-rescue"});
    startVoiceNow(event);
    return;
  }
  if(tries>=8){ finishVoice(event,seq); return; }
  decodeVoiceBuffers();
  setTimeout(function(){ rescueWithBuffer(event,seq,tries+1); },180);
}
/* Shefaul Simp Bhai voice pack (Subhajit - Energetic Reels Creator,
   natural Bengali, eleven_v4): select / skill /
   rotating run help-lines. Other characters keep their lines. */
var shefRunIdx=0;
function nextShefRun(){
  var pool=["shefRun1","shefRun2","shefRun3"];
  var ev=pool[shefRunIdx%pool.length]; shefRunIdx++;
  return ev;
}
var zenCalmIdx=0;
function playZenCalmVoice(){
  var pool=["zen","cha","sirAbsent","start"];
  var ev=pool[zenCalmIdx%pool.length];
  if(playVoiceLine(ev)){ zenCalmIdx++; return true; }
  return false;
}
/* Unlock audio inside a real user gesture: resume the context and make
   sure buffers are decoding. HTMLAudio elements are primed (muted play)
   ONLY when WebAudio decoding is unavailable, so a tap never fires 12
   competing muted plays that could race the real line. Race-safe: a
   prime callback whose token was superseded by real playback does
   nothing. exceptEvent is about to play for real in this same gesture. */
var audioPrimed=false;
function primeOne(el){
  if(!el || el._primed) return;
  if(el===currentVoiceEl && voiceIsPlaying()){ el._primed=true; return; }
  var token=(el._primeToken=(el._primeToken||0)+1);
  try{
    el.muted=true; el.volume=1.0;
    var done=function(ok){
      if(el._primeToken!==token) return;  /* real playback took over */
      try{ el.pause(); el.currentTime=0; }catch(e){}
      el.muted=false; el.volume=1.0;
      if(ok) el._primed=true;
    };
    var p=el.play();
    if(p&&p.then) p.then(function(){ done(true); },function(){ done(false); });
    else done(true);
  }catch(e){ if(el._primeToken===token){ try{ el.muted=false; }catch(e2){} } }
}
function primeAudio(exceptEvent,skipBgm){
  ensureAudio();
  if(audioCtx && audioCtx.state==="suspended") audioCtx.resume();
  decodeVoiceBuffers();
  if(muted) return;
  audioPrimed=true;
  var decodeDead=!audioCtx || !audioCtx.decodeAudioData ||
    Object.keys(AUDIO_ASSETS.voice).every(function(ev){
      return voiceBufferState[ev]==="failed"; });
  if(decodeDead){
    for(var ev in AUDIO_ASSETS.voice){
      if(ev!==exceptEvent) primeOne(getVoiceEl(ev));
    }
  }
  if(!skipBgm && bgmAudio && bgmAudio.paused && !bgmAudio._primed){
    var bel=bgmAudio, btoken=(bel._primeToken=(bel._primeToken||0)+1);
    try{
      bel.muted=true;
      var bdone=function(ok){
        if(bel._primeToken!==btoken) return;
        try{ bel.pause(); bel.currentTime=0; }catch(e){}
        bel.muted=false; if(ok) bel._primed=true;
      };
      var bp=bel.play();
      if(bp&&bp.then) bp.then(function(){ bdone(true); },function(){ bdone(false); });
      else bdone(true);
    }catch(e){ if(bel._primeToken===btoken) bel.muted=false; }
  }
}
/* small hidden debug hook (no visible UI): verify every line in a probe */
window.CGPA_BACHAO_AUDIO={
  voiceState:function(){
    var el=currentVoiceEl;
    return { primed:audioPrimed, muted:muted, event:currentVoiceEvent,
      lastEvent:lastVoiceEvent, via:currentVoiceVia,
      playing:voiceIsPlaying(),
      queued:voiceQueue.map(function(q){ return q.event; }),
      paused:el?el.paused:(currentVoiceSrc?false:null),
      ended:el?el.ended:(currentVoiceSrc?false:null),
      currentTime:el?el.currentTime:
        (currentVoiceSrc?(performance.now()-currentVoiceStartedAt)/1000:null),
      duration:el?el.duration:
        (currentVoiceSrc?currentVoiceDurMs/1000:null),
      volume:el?el.volume:
        (currentVoiceEvent?(VOICE_GAIN[currentVoiceEvent]||1):null),
      ctxState:audioCtx?audioCtx.state:null,
      buffersReady:Object.keys(voiceBuffers),
      bgmPaused:bgmAudio?bgmAudio.paused:null,
      bgmTime:bgmAudio?bgmAudio.currentTime:null,
      bgmVolume:bgmAudio?bgmAudio.volume:null };
  },
  log:function(){ return voiceLog.slice(); },
  lines:function(){ return Object.assign({},VOICE_LINES); },
  play:function(ev){ return playVoiceLine(ev,true); },
  primedEvents:function(){ var out=[];
    for(var ev in voiceEls){ if(voiceEls[ev]._primed) out.push(ev); } return out; }
};
function startBgmFile(){
  if(bgmFileFailed || !AUDIO_ASSETS.bgm) return false;
  try{
    var el=getBgmEl();
    el._primeToken=(el._primeToken||0)+1; el.muted=false;
    if(!el.paused) return true;                         /* already looping — never stack */
    setBgmVolume(0.02);
    var p=el.play();
    if(p&&p.catch) p.catch(function(){
      /* file could not play: fall back to the WebAudio music loop */
      bgmFileFailed=true; bgmAudio=null;
      if(state==="playing" && !muted) startMusic();
    });
    fadeBgmTo(voiceIsPlaying()?BGM_DUCK_VOLUME:bgmTarget(),900);
    return true;
  }catch(e){ return false; }
}
function stopBgmFile(){
  clearInterval(bgmFadeTimer);
  if(bgmAudio) bgmAudio.pause();                        /* pause keeps position for resume */
}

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
var boostT=0, boostMul=1; /* Rifat Night Rush / Shefaul Help Boost speed */
var eventIn=14, eventT=0, eventKind="", dimT=0, calmIn=7, shefIn=13, zenBumpT=0, missionDistAcc=0, leafIn=0.5;
function gy0(){ return groundY(); }
var bestCgpa=0, bestCredits=0, lastReason="", duckHeld=false, duckUntil=0, menuPhase=0, lastPopCgpa=2;
var pBox={x:0,y:0,w:0,h:0};

function reset(){
  player={ y:0, vy:0, jumps:0, phase:0, squash:1, duckT:0, duckVel:0, airT:0 };
  obstacles=[]; pickups=[]; particles=[]; floaters=[]; projectiles=[]; trail=[];
  speed=340; distPx=0; credits=0; bonus=0; shield=false; semester=1; runTime=0;
  bgX=0; spawnIn=520; pickupIn=380; warnIn=22; warnT=0; dustIn=0;
  freezeT=0; ghostT=0; magnetT=0; invT=0; powerCdT=0; shakeT=0; duckHeld=false; lastPopCgpa=2;
  boostT=0; boostMul=1;
  eventIn=zenMode?20:(12+Math.random()*7); eventT=0; eventKind=""; dimT=0;
  calmIn=8.5; shefIn=13; zenBumpT=0; missionDistAcc=0;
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
  {id:"duckviva",label:"🎤 3ta viva slide koro",        target:3,   unit:"viva"},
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
/* 5 character-er nijer line: backbencher, topper, last night porua, CR, simp */
var CHAR_LINES={
  mursalin:{
    start:["Backbench theke dour shuru, sir dekhlei shesh! 🎒",
           "Last bench-e ghumaitam, ekhon CGPA-r jonno dourai!"],
    near:["Uff! Backbench-e lukaiya bachlam! 😮‍💨","Ek chul-er jonno! Tie-ta ure gelo re!"],
    cha:["Cha na khaile backbench-e ghum ashe! ☕","Cha sip, double jump ready! 🦘"],
    notes:["Bondhur notes! Backbencher-er jaan! 📒"],
    over:["Dhora khailam… backbench-e lukaiya thakle hoito! 😭"],
    power:["Cha power! Backbencher turbo mode! ☕🦘"],
    semester:["Semester sesh! Backbench-e cha party! 🎉"]},
  afra:{
    start:["Notes ready, CGPA 4.00 target! 👑","Topper ashtese, rasta chharo! 📚"],
    near:["Topper-der dhora jay na, bujhla? 😎","Saree samliye douracchi, tao first! 👑"],
    cha:["Cha kheye aro 2 chapter revision! ☕📖"],
    notes:["Amar notes-i amar shield! 📒✨","Notes haate, exam-e bhoy nai!"],
    over:["Eita syllabus-e chilo na! 😱📚"],
    power:["Notes Shield ON — credit gula asho! ⭐👑"],
    semester:["Semester top! Dean's List pakka! 🏆"]},
  rifat:{
    start:["Sesh raate pora shuru, exam-e boss! 🌙","Sara raat jege porsi, ekhon dour! 😴➡️🏃"],
    near:["Uff! Ghum chokhe niyeo beche gelam! 🌙","Last night pora mathay, pa-e speed!"],
    cha:["Cha na khaile raat jagbo kemne! ☕🌙"],
    notes:["Bondhur notes! Sesh raater jaan! 📒🌙"],
    over:["Ghumiye porsi re… syllabus sesh hoilo na! 😭🌙"],
    power:["Last Night Rush! Exam hall-e age pouchai! 🌙⚡"],
    semester:["Ek raate pore semester par! Legend! 🏆🌙"]},
  roxy:{
    start:["CR asche, sobai line-e daraw! 📋","Class-er dayitto amar, CGPA-o amar! 😎"],
    near:["CR-ke dhora jay na, bujhla ni? 📋","Sir-er kache report jabe kintu! 😤"],
    cha:["Cha khaye class-er khobor ni! ☕📋"],
    notes:["Notes gula group-e diye dicchi, tension nai! 📒"],
    over:["CR hoyeo dhora khailam… lojja re! 😭📋"],
    power:["Sir, ajke class hobe na! Sob freeze! ❄️📋"],
    semester:["Semester sesh! CR party arrange korbe! 🎉📋"]},
  shefaul:{
    start:["Apu, ami achi to! 💘","Apu, bag ta dao, ami boye nicchi! 🎒💘"],
    near:["Apu dekhse to? Hero hoye gelam! 😍","Help korte giye nijei beche gelam! 💘"],
    cha:["Cha khaba apu? Ami ene dicchi! ☕💘"],
    notes:["Notes lagbe? Ami ready, sudhu bolo! 📒💘"],
    over:["Apu… help korte giye dhora khailam! 😭💘"],
    power:["Tumi eka parba na, ami kore dicchi! 💘⚡"],
    semester:["Semester sesh! Apura thanks bolse! 🏆💘"]}
};
var lastFunnyIdx={}, funnyTimer=null;
function sayFunny(trigger,force){
  var mine=(CHAR_LINES[CHARS[charIdx].id]||{})[trigger];
  var pool=(mine&&mine.length&&(force||Math.random()<0.75))?mine:FUNNY_LINES[trigger];
  if(!pool||!pool.length) return false;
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
  if(score>=3.40) return id==="rifat"?"Last Night Legend Rifat 🌙":
    id==="afra"?"Topper Queen Afra 👑":id==="mursalin"?"Backbencher King Mursalin":
    id==="roxy"?"CR Bhai Boss Roxy 📋":id==="shefaul"?"Simp Bhai Hero Shefaul 💘":"Semester Survivor";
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
  drawCharacter(c,520,706,330,ch,2.2,false,false,1,{squash:1,spriteH:440,wind:0.8});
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
  if(bs) bs.textContent=zenMode?"🍵 START · ZEN-E DOUR DAO!":"▶ START · DOUR DAO!";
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
function playerX(){ return Math.max(108, W*(VIEW>1.02?0.135:0.21)); } /* PC: sit a bit left, more road ahead */
/* Highest the feet may rise: character (~153 tall) + margin stays
   fully inside the stage at double-jump apex, on every screen. */
function jumpCeiling(){ return Math.max(196, groundY()-248); }
function isDucking(now){
  return (duckHeld || now<duckUntil) && player.y<=0.5;
}

/* ================= Adaptive quality =================
   Desktop/PC: full quality exactly as before (DPR up to 2, all effects).
   Phones / small touch screens start one step lighter (DPR 1.5, no
   shadowBlur). If frame times stay slow on ANY device, quality steps
   down; if FPS recovers and stays fast, it steps back up. Never a
   blanket downgrade.  quality: 2=full, 1=balanced, 0=light        */
var IS_PHONE=(window.matchMedia && matchMedia("(pointer:coarse)").matches) || window.innerWidth<=760;
var quality=IS_PHONE?1:2;
var DPR_CAP=[1.0,1.3,2]; /* phone: lighter render res; PC: full */
function particleScale(){ return quality>=2?1:(quality===1?0.65:0.4); }
function particleCap(){ return quality>=2?220:(quality===1?130:70); }
window.CGPA_PERF=function(){
  return { quality:quality, phone:IS_PHONE, dpr:DPR, view:+VIEW.toFixed(3),
    canvasW:canvas.width, canvasH:canvas.height,
    cssW:Math.round(CSSW), cssH:Math.round(CSSH),
    worldW:Math.round(W), worldH:Math.round(H) };
};

/* ================= Resize ================= */
var bgCache=null;
function resize(force){
  var r=canvas.getBoundingClientRect();
  var cssW=Math.max(320,r.width), cssH=Math.max(280,r.height);
  var newDPR=Math.min(DPR_CAP[quality], window.devicePixelRatio||1);
  /* PC (matches the >=1024px CSS layout): zoom the world with stage
     height, capped so at least ~980 world units stay visible across
     (fair obstacle warning) and never beyond 1.82x. Phones: 1. */
  var newVIEW=1;
  if(cssW>=1024){
    /* ~560 world units tall: character + obstacles stay big, and a
       double jump has real sky above it; >=1040 units across keeps
       obstacle warning fair */
    newVIEW=Math.min(cssH/560, cssW/1040, 1.65);
    if(newVIEW<1) newVIEW=1;
  }else if(cssW>=641){
    newVIEW=Math.max(1,Math.min(cssH/560,1.25));
  }
  if(!force && bgCache && Math.abs(cssW-CSSW)<1 && Math.abs(cssH-CSSH)<1 &&
     newDPR===DPR && Math.abs(newVIEW-VIEW)<0.001) return;
  CSSW=cssW; CSSH=cssH; VIEW=newVIEW; DPR=newDPR;
  W=cssW/VIEW; H=cssH/VIEW;
  canvas.width=Math.round(cssW*DPR); canvas.height=Math.round(cssH*DPR);
  buildBgCache();
}
var resizeQueued=false;
window.addEventListener("resize",function(){
  if(resizeQueued) return; resizeQueued=true;
  requestAnimationFrame(function(){ resizeQueued=false; resize(); });
});
window.addEventListener("orientationchange",function(){ setTimeout(resize,120); });
document.addEventListener("fullscreenchange",function(){ setTimeout(resize,60); syncFullBtn(); });

/* ================= Drawing helpers ================= */
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function grad(c,x0,y0,x1,y1,stops){
  var g=c.createLinearGradient(x0,y0,x1,y1);
  for(var i=0;i<stops.length;i++) g.addColorStop(stops[i][0],stops[i][1]);
  return g;
}
function capsule(c,x1,y1,x2,y2,w,fill){
  c.strokeStyle=fill; c.lineWidth=w; c.lineCap="round";
  c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke();
}
var shadeCache={};
function shadeOf(hex,amt){ /* amt -1..1, memoized */
  var key=hex+"|"+amt, hit=shadeCache[key];
  if(hit) return hit;
  var n=parseInt(hex.slice(1),16), r=(n>>16)&255, g=(n>>8)&255, b=n&255;
  function f(v){ return Math.max(0,Math.min(255,Math.round(amt<0?v*(1+amt):v+(255-v)*amt))); }
  return shadeCache[key]="rgb("+f(r)+","+f(g)+","+f(b)+")";
}

/* ================= Character: cute pseudo-3D =================
   Local space: feet at (0,0), up is negative Y, facing right.
   size = nominal standing height. opts: {squash, idle}      */
var WARRIOR_FILES=[["#ffffff",-9,-30,-0.18],["#fef3c7",0,-34,0.05],["#dbeafe",8,-29,0.22]];
/* Hero trio: realistic photo sprites cut into articulated pieces
   (thigh/shin/arm/tie/anchal) and rigged with a Temple-Run style
   run cycle: alternating leg swing, knee bend, opposite arm swing,
   body bob/lean, foot-contact lift, wind flutter on tie/saree.
   CLEAN-RIG RULE: the sprite is PARTITIONED, never duplicated —
   every pixel is drawn at most once, so each character always has
   exactly 1 head, 2 arms, 2 legs. No shifted-image refill (that
   painted ghost heads/arms), no separate hair piece (the head and
   hair stay in the upper body, drawn once), no ghost trail.
   Arm/leg rotation stays inside natural joint limits: arms turn
   only at the shoulder (baked elbow bend is preserved), far
   forearms barely turn, legs oscillate around the baked stride.
   Pieces are pre-rendered once to offscreen canvases, so per-frame
   cost is a handful of drawImage calls (phone-safe). */
var RIGS={
  /* empty hands, natural running fists (no cup / paper / clipboard).
     cloth/torsoClip: where a moving arm uncovers the torso, the hole
     is filled with plain shirt cloth (gradient only, no image), and
     only inside the torso silhouette — never a floating blob. */
  mursalin:{ hip:[205,310], cut:312, waist:36,
    cloth:["#93a5e2","#7c8ed2"], refillSrc:[176,232,26,62], torsoClip:[[192,108],[288,104],[302,205],[278,312],[172,312],[180,205]],
    /* duck = deep lunge-crouch: front thigh near-horizontal, front shin
       vertical with shoe flat on the ground (knee bends forward, never
       folded back under the thigh), back leg trailing toe-off. Angles
       verified against the sprite pieces: front sole ~565 + drop 75
       lands exactly on the 640 ground line, back toe just above it. */
    duckPose:{front:[-38,-1],back:[26,18],drop:110},
    legs:{
      back:{ thigh:{poly:[[140,315],[215,310],[205,400],[185,460],[135,455],[130,375]],pivot:[185,325]},
             shin:{poly:[[130,420],[190,435],[120,520],[75,580],[95,635],[20,638],[0,590],[35,545],[85,480]],pivot:[165,430]},
             ankle:[55,565], shoe:73 },
      front:{ thigh:{poly:[[160,300],[260,300],[340,380],[335,430],[275,440],[195,365],[165,335]],pivot:[210,315]},
              shin:{poly:[[280,415],[345,400],[305,475],[260,535],[275,590],[225,585],[185,520],[205,500],[240,460]],pivot:[325,405]},
              ankle:[235,515], shoe:73 }
    },
    arms:[
      {poly:[[195,115],[255,110],[265,175],[240,235],[285,205],[345,150],[368,150],[365,188],[300,228],[235,252],[205,205]],pivot:[225,140],kind:"near"},
      {poly:[[245,222],[278,238],[322,255],[318,297],[280,297],[248,262]],pivot:[258,238],kind:"far"}
    ],
    tie:{poly:[[118,172],[288,158],[296,186],[132,196]],pivot:[290,170]},
    /* v3 skeletal template: ONE photographic leg/arm (the near one)
       re-posed for BOTH sides (far side darkened), so the legs truly
       pass each other in a stride instead of a baked pose wobbling */
    tpl:{ hip:[212,332], knee:[328,418], ankle:[244,518], thigh0:53.5, shin0:-40, footBaked:39,
      thighPoly:[[185,305],[255,302],[338,378],[332,428],[278,438],[205,368],[180,332]],
      shinPoly:[[302,405],[345,400],[334,450],[278,520],[242,526],[215,495],[240,450],[270,425]],
      shoePoly:[[195,490],[240,500],[262,525],[272,585],[248,602],[200,562],[172,522],[178,500]],
      shoulder:[222,140], elbow:[212,222], upper0:-7, fore0:118, shoulderFar:[240,158],
      upperPoly:[[198,108],[268,104],[282,168],[272,236],[232,248],[196,208],[192,150]],
      forePoly:[[198,204],[252,184],[332,140],[368,140],[372,190],[322,220],[246,246],[204,240]],
      pelvis:[208,340,66,42], pants:["#8f949c","#5f646d"], down:50, legScale:1.08,
      recolor:{upper:"tie",thigh:"shirt"} }
  },
  rifat:{ hip:[215,305], cut:305, waist:35,
    cloth:["#2c2f36","#191b20"], refillSrc:[158,228,26,64], torsoClip:[[158,104],[302,108],[308,305],[166,305],[150,205]],
    /* same natural crouch: front shin near-vertical, shoe flat (sole
       ~582 + drop 58 = ground), back knee bent with shin trailing low */
    duckPose:{front:[-36,28],back:[20,-38],drop:79},
    legs:{
      back:{ thigh:{poly:[[150,305],[225,310],[205,410],[190,480],[140,475],[135,380]],pivot:[190,320]},
             shin:{poly:[[135,430],[200,445],[195,490],[120,478],[55,472],[60,507],[5,507],[0,413],[45,406],[50,440]],pivot:[165,465]},
             ankle:[45,445], shoe:62 },
      front:{ thigh:{poly:[[165,300],[265,305],[325,410],[305,465],[245,450],[185,370]],pivot:[215,310]},
              shin:{poly:[[255,430],[330,420],[345,540],[340,600],[406,613],[402,640],[300,638],[295,580],[280,490]],pivot:[300,435]},
              ankle:[325,585], shoe:55 }
    },
    arms:[
      {poly:[[285,182],[332,188],[376,178],[382,226],[336,242],[288,236]],pivot:[292,210],kind:"far"},
      {poly:[[168,112],[242,118],[248,200],[216,252],[276,256],[296,286],[260,306],[194,272],[163,208]],pivot:[205,132],kind:"near"}
    ],
    tpl:{ hip:[218,332], knee:[304,448], ankle:[332,588], thigh0:36.5, shin0:11.3, footBaked:-11,
      thighPoly:[[188,305],[262,306],[322,408],[303,462],[248,448],[198,368],[182,332]],
      shinPoly:[[276,422],[334,414],[341,538],[337,598],[296,598],[284,500],[272,452]],
      shoePoly:[[290,572],[346,566],[408,598],[403,640],[300,640],[287,610]],
      shoulder:[212,142], elbow:[192,248], upper0:-10.7, fore0:64, shoulderFar:[240,160],
      upperPoly:[[168,108],[252,112],[262,198],[232,260],[182,254],[160,190],[160,138]],
      forePoly:[[166,226],[214,248],[272,264],[306,278],[298,316],[236,312],[184,276]],
      pelvis:[212,340,64,42], pants:["#6d727b","#454a52"], down:36, legScale:1.06,
      recolor:{thigh:"shirt"} }
  },
  afra:{ hip:[320,232], cut:9999, waist:38, splitY:248,
    cloth:["#2e6b7a","#1d4a56"], refillSrc:[292,190,26,60], patternSrc:[330,340,76,76], torsoClip:[[284,104],[388,112],[402,262],[302,278],[280,182]],
    duckPose:{drop:122},
    /* anchal only — head/hair are NOT a separate piece (that drew a
       second head); they stay in the upper body, drawn exactly once */
    anchal:{poly:[[0,0],[150,6],[208,96],[264,192],[306,232],[258,290],[92,286],[0,224]],pivot:[298,228]},
    arms:[
      {poly:[[293,112],[366,118],[382,180],[352,216],[436,194],[457,206],[451,242],[350,252],[298,242],[288,178]],pivot:[330,134],kind:"near"},
      {poly:[[352,238],[398,242],[402,278],[366,286],[348,264]],pivot:[358,252],kind:"far"}
    ],
    feet:[
      {poly:[[62,413],[118,424],[112,508],[68,512],[58,458]],kind:"back",hem:[132,445]},
      {poly:[[412,588],[512,594],[514,638],[422,638],[408,614]],kind:"front",hem:[432,584]}
    ],
    /* Afra: generic arm (both sides) + generic sandal foot stepping
       in a large stride under a wave-animated saree skirt */
    tpl:{ shoulder:[332,142], elbow:[348,232], upper0:10, fore0:97, shoulderFar:[358,162],
      upperPoly:[[298,108],[374,112],[388,182],[370,242],[312,242],[292,182]],
      forePoly:[[312,206],[364,228],[442,198],[462,204],[456,250],[368,260],[322,250]],
      footPoly:[[406,584],[512,592],[514,640],[420,640],[406,612]], ankle:[440,600], footBaked:-5,
      down:0 }
  }
};
var RIG_CACHE={};
function polyPath(g,poly){
  g.beginPath(); g.moveTo(poly[0][0],poly[0][1]);
  for(var i=1;i<poly.length;i++) g.lineTo(poly[i][0],poly[i][1]);
  g.closePath();
}
function makePiece(im,poly){
  var minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9,i;
  for(i=0;i<poly.length;i++){
    minX=Math.min(minX,poly[i][0]); maxX=Math.max(maxX,poly[i][0]);
    minY=Math.min(minY,poly[i][1]); maxY=Math.max(maxY,poly[i][1]);
  }
  minX=Math.max(0,Math.floor(minX)-2); minY=Math.max(0,Math.floor(minY)-2);
  maxX=Math.min(im.naturalWidth,Math.ceil(maxX)+2); maxY=Math.min(im.naturalHeight,Math.ceil(maxY)+2);
  var c=document.createElement("canvas"); c.width=maxX-minX; c.height=maxY-minY;
  var g=c.getContext("2d");
  g.translate(-minX,-minY); polyPath(g,poly); g.clip();
  g.drawImage(im,0,0);
  keepLargest(c);
  return {c:c,x:minX,y:minY};
}
/* Keep only the largest connected blob of a cut piece / upper body.
   Polygon cuts can leave tiny detached slivers (anchal tip, hem
   flecks) that float beside the character when pieces move; this
   erases them at load so nothing detached is ever drawn. */
function keepLargest(cv){
  try{
    var w=cv.width,h=cv.height,g=cv.getContext("2d");
    var img=g.getImageData(0,0,w,h), d=img.data, n=w*h;
    var label=new Int32Array(n), stack=new Int32Array(n);
    var best=0,bestSize=0,cur=0;
    for(var i=0;i<n;i++){
      if(label[i]||d[i*4+3]<12) continue;
      cur++; var sp=0,size=0; stack[sp++]=i; label[i]=cur;
      while(sp>0){
        var p=stack[--sp]; size++;
        var px=p%w;
        if(px>0   && !label[p-1] && d[(p-1)*4+3]>=12){ label[p-1]=cur; stack[sp++]=p-1; }
        if(px<w-1 && !label[p+1] && d[(p+1)*4+3]>=12){ label[p+1]=cur; stack[sp++]=p+1; }
        if(p>=w   && !label[p-w] && d[(p-w)*4+3]>=12){ label[p-w]=cur; stack[sp++]=p-w; }
        if(p<n-w  && !label[p+w] && d[(p+w)*4+3]>=12){ label[p+w]=cur; stack[sp++]=p+w; }
      }
      if(size>bestSize){ bestSize=size; best=cur; }
    }
    if(cur<=1) return;
    for(var j=0;j<n;j++) if(label[j]!==best) d[j*4+3]=0;
    g.putImageData(img,0,0);
  }catch(err){ /* cleanup is cosmetic; never break the rig */ }
}
function rigPieces(ch){
  if(RIG_CACHE[ch.id]!==undefined) return RIG_CACHE[ch.id];
  var im=SPRITE_IMGS[ch.id], rig=RIGS[ch.id];
  if(!rig || !imgReady(im)) return null;
  var P={rig:rig};
  /* upper body: sprite minus legs/arms/feet holes */
  var uc=document.createElement("canvas"); uc.width=im.naturalWidth; uc.height=im.naturalHeight;
  var ug=uc.getContext("2d"); ug.drawImage(im,0,0);
  ug.globalCompositeOperation="destination-out"; ug.fillStyle="#000";
  if(rig.cut<9999) ug.fillRect(0,rig.cut,uc.width,uc.height-rig.cut);
  var holes=[];
  if(rig.legs){ holes.push(rig.legs.back.thigh.poly,rig.legs.back.shin.poly,
                           rig.legs.front.thigh.poly,rig.legs.front.shin.poly); }
  if(rig.tpl && rig.tpl.upperPoly){ holes.push(rig.tpl.upperPoly,rig.tpl.forePoly);
    if(rig.arms) rig.arms.forEach(function(a){ if(a.kind==="far") holes.push(a.poly); }); }
  else if(rig.arms) rig.arms.forEach(function(a){ holes.push(a.poly); });
  if(rig.feet) rig.feet.forEach(function(f){ holes.push(f.poly); });
  if(rig.anchal) holes.push(rig.anchal.poly); /* anchal streams behind body */
  holes.forEach(function(poly){ polyPath(ug,poly); ug.fill(); });
  if(rig.cloth && rig.torsoClip){ /* fill arm/tie holes with PLAIN cloth
                       (gradient only — never a shifted copy of the sprite,
                       which painted ghost heads/arms), clipped to the
                       torso silhouette so nothing floats over the sky.
                       The anchal is not filled: it hangs over sky and
                       its own piece behind the body fills the space. */
    ug.globalCompositeOperation="source-over";
    var refill=[];
    if(rig.tpl && rig.tpl.upperPoly){ refill.push(rig.tpl.upperPoly,rig.tpl.forePoly);
      if(rig.arms) rig.arms.forEach(function(a){ if(a.kind==="far") refill.push(a.poly); }); }
    else if(rig.arms) rig.arms.forEach(function(a){ refill.push(a.poly); });
    /* Feathered cloth: holes are painted on a temp layer and blurred
       into the torso, so no hard polygon edge ever shows. A hard-edged
       patch (or stretched/tiled photo texture) is exactly what read
       as torn clothing when the arm swung away. */
    var rc=document.createElement("canvas"); rc.width=uc.width; rc.height=uc.height;
    var rg=rc.getContext("2d");
    var cg=rg.createLinearGradient(120,90,320,330);
    cg.addColorStop(0,rig.cloth[0]); cg.addColorStop(1,rig.cloth[1]);
    rg.fillStyle=cg;
    refill.forEach(function(poly){ polyPath(rg,poly); rg.fill(); });
    if(rig.patternSrc){ /* floral cloth: natural-scale pattern over the fill */
      var pc2=document.createElement("canvas");
      pc2.width=rig.patternSrc[2]; pc2.height=rig.patternSrc[3];
      pc2.getContext("2d").drawImage(im,rig.patternSrc[0],rig.patternSrc[1],
        rig.patternSrc[2],rig.patternSrc[3],0,0,pc2.width,pc2.height);
      rg.fillStyle=rg.createPattern(pc2,"repeat");
      refill.forEach(function(poly){ polyPath(rg,poly); rg.fill(); });
    }else if(ch.id==="mursalin"){ /* soft fold shading so the fill reads as worn cloth */
      rg.strokeStyle="rgba(40,55,110,.30)"; rg.lineWidth=11; rg.lineCap="round";
      [[215,120,255,300],[255,115,290,295],[195,150,225,305]].forEach(function(l){
        rg.beginPath(); rg.moveTo(l[0],l[1]); rg.lineTo(l[2],l[3]); rg.stroke(); });
    }
    ug.save();
    if(rig.cut<9999){ ug.beginPath(); ug.rect(0,0,uc.width,rig.cut); ug.clip(); }
    polyPath(ug,rig.torsoClip); ug.clip();
    try{ ug.filter="blur(7px)"; }catch(e){}
    ug.drawImage(rc,0,0); ug.drawImage(rc,0,0); /* twice: solid core, soft edge */
    try{ ug.filter="none"; }catch(e){}
    ug.restore();
  }
  keepLargest(uc);
  /* if the cut upper body came out (near-)transparent, abandon the
     rig: caller draws the whole sprite instead of an invisible man */
  try{
    var ud=ug.getImageData(0,0,uc.width,uc.height).data, uhit=0;
    for(var ui=3;ui<ud.length;ui+=64) if(ud[ui]>16) uhit++;
    if(uhit<30){ RIG_CACHE[ch.id]=null; return null; }
  }catch(e){}
  P.upper={c:uc,x:0,y:0};
  if(rig.splitY){ /* Afra: torso folds at the waist, saree skirt stays
                     grounded — no whole-body tilt, no hem swing-up */
    var tc=document.createElement("canvas"); tc.width=uc.width; tc.height=uc.height;
    var tg=tc.getContext("2d");
    tg.beginPath(); tg.rect(0,0,uc.width,rig.splitY+10); tg.clip();
    tg.drawImage(uc,0,0);
    var lc=document.createElement("canvas"); lc.width=uc.width; lc.height=uc.height;
    var lg=lc.getContext("2d");
    lg.beginPath(); lg.rect(0,rig.splitY-10,uc.width,uc.height-rig.splitY+10); lg.clip();
    lg.drawImage(uc,0,0);
    P.torso={c:tc,x:0,y:0}; P.lower={c:lc,x:0,y:0};
  }
  if(rig.legs){
    P.legs={};
    ["back","front"].forEach(function(k){
      P.legs[k]={ thigh:makePiece(im,rig.legs[k].thigh.poly),
                  shin:makePiece(im,rig.legs[k].shin.poly) };
    });
  }
  if(rig.arms) P.arms=rig.arms.map(function(a){ return makePiece(im,a.poly); });
  if(rig.anchal) P.anchal=makePiece(im,rig.anchal.poly);
  if(rig.feet) P.feet=rig.feet.map(function(f){ return makePiece(im,f.poly); });
  if(rig.tpl){ /* skeletal template pieces + darkened far-side copies */
    var tp=rig.tpl, T={};
    if(tp.thighPoly){ T.thigh=makePiece(im,tp.thighPoly); T.shin=makePiece(im,tp.shinPoly);
                      T.shoe=makePiece(im,tp.shoePoly); }
    T.upper=makePiece(im,tp.upperPoly); T.fore=makePiece(im,tp.forePoly);
    if(tp.footPoly) T.foot=makePiece(im,tp.footPoly);
    /* Recolor baked foreign-cloth pixels inside a segment (tie band
       across the sleeve, shirt hem on the thigh) to the segment's own
       cloth, preserving luminance so folds/shading survive — the
       segment then reads as intact cloth when re-posed, with no
       flat rectangle patch and no duplicated tie/hem fragment. */
    function recolorPiece(pc,kind){
      if(!pc) return;
      try{
        var pg=pc.c.getContext("2d");
        var img=pg.getImageData(0,0,pc.c.width,pc.c.height), d=img.data;
        for(var i=0;i<d.length;i+=4){
          if(d[i+3]<20) continue;
          var r=d[i],g=d[i+1],b=d[i+2], lum=(r+g+b)/3;
          if(kind==="tie"){ d[i]=r*0.93; d[i+1]=g*0.93; d[i+2]=b*0.93; r=d[i]; g=d[i+1]; b=d[i+2]; }
          if(kind==="tie" && b>r+26 && b>70 && r<95){ /* navy tie -> shirt blue */
            var t=Math.max(0.55,Math.min(1.5,lum/62));
            d[i]=Math.min(255,138*t); d[i+1]=Math.min(255,152*t); d[i+2]=Math.min(255,224*t);
          }else if(kind==="shirt" && b>r+34 && b>110){ /* shirt blue -> trouser grey */
            var t2=Math.max(0.5,Math.min(1.45,lum/150));
            d[i]=Math.min(255,132*t2); d[i+1]=Math.min(255,137*t2); d[i+2]=Math.min(255,145*t2);
          }
        }
        pg.putImageData(img,0,0);
      }catch(err){ /* cosmetic; never break the rig */ }
    }
    if(tp.recolor){ recolorPiece(T.upper,tp.recolor.upper);
                    recolorPiece(T.fore,tp.recolor.upper);
                    recolorPiece(T.thigh,tp.recolor.thigh); }
    function tinted(pc){ /* far limb: same photo segment, shaded back */
      var c2=document.createElement("canvas"); c2.width=pc.c.width; c2.height=pc.c.height;
      var g2=c2.getContext("2d"); g2.drawImage(pc.c,0,0);
      g2.globalCompositeOperation="source-atop";
      g2.fillStyle="rgba(10,16,38,.48)"; g2.fillRect(0,0,c2.width,c2.height);
      return {c:c2,x:pc.x,y:pc.y};
    }
    T.far={};
    ["thigh","shin","shoe","upper","fore","foot"].forEach(function(k){
      if(T[k]) T.far[k]=tinted(T[k]);
    });
    P.tpl=T;
  }
  RIG_CACHE[ch.id]=P;
  return P;
}
function drawPiece(c,piece,pivot,rotDeg,dx,dy){
  c.save();
  c.translate((pivot?pivot[0]:0)+(dx||0),(pivot?pivot[1]:0)+(dy||0));
  if(rotDeg) c.rotate(rotDeg*Math.PI/180);
  c.translate(-(pivot?pivot[0]:0),-(pivot?pivot[1]:0));
  c.drawImage(piece.c,piece.x,piece.y);
  c.restore();
}
/* ---- v3 skeletal gait -------------------------------------------------
   Angles are degrees from straight-down, + = forward. One full cycle
   (phase 0..2PI) = two steps. Leg A keys: heel strike -> loading knee
   bend -> push-off -> toe-off -> heel-kick recovery -> knee lift ->
   reach -> strike. Leg B is the same cycle half a turn later, so the
   legs visibly PASS each other; arms swing opposite their same-side
   leg. This replaces the old baked-stride wobble that read as a
   moving photo card. */
/* v5 CHARACTER MOD (Mursalin/Afra/Rifat): Temple-Run gait, exaggerated
   so the legs READ at game size — huge alternating stride, deep knee
   lift, heel-kick to the seat, toe-off, opposite arm pump. Duck is a
   SLIDE (see legPose/armPose/torso below), not a crouch. */
var GAIT_KEYS=[ /* f, thigh, shin, foot — big stride, joint-safe extremes
   so trousers/shirt hem never stretch or tear at the hip */
  [0.00, 54, 32,-10],[0.10, 28,-2, 0],[0.20,-6,-16, 4],[0.30,-40,-28,32],
  [0.40,-56,-48,52],[0.52,-24,-118,42],[0.64, 34,-90,-6],[0.76, 70,-32,-12],
  [0.88, 64, 12,-12],[1.00, 54, 32,-10]
];
var ARM_KEYS=[ /* f, upper-arm angle — natural pump, sleeves stay
   attached to the shirt/hoodie (no wild shoulder swing) */
  [0.00,-44],[0.16,-4],[0.32,40],[0.50,18],[0.68,-40],[0.86,-46],[1.00,-44]
];
var FOOTX_KEYS=[ /* Afra foot stride offset from hip centre */
  [0.00,150],[0.16,44],[0.32,-128],[0.48,-86],[0.64,18],[0.80,104],[0.92,146],[1.00,150]
];
var FOOTY_KEYS=[ /* Afra foot lift above ground */
  [0.00,0],[0.16,0],[0.32,16],[0.48,104],[0.64,92],[0.80,38],[0.92,8],[1.00,0]
];
function keyAt(keys,f,col){
  f=f-Math.floor(f);
  for(var i=0;i<keys.length-1;i++){
    var a=keys[i], b=keys[i+1];
    if(f>=a[0] && f<=b[0]){
      var u=(f-a[0])/Math.max(0.0001,b[0]-a[0]);
      u=0.5-0.5*Math.cos(u*Math.PI); /* smooth in/out of every key */
      return a[col]+(b[col]-a[col])*u;
    }
  }
  return keys[keys.length-1][col];
}
function drawSpriteCharacter(c, x, gy, size, ch, phase, duck, air, alpha, opts){
  var im=SPRITE_IMGS[ch.id];
  var h=opts.spriteH||size*1.66;
  var squash=opts.squash||1;
  var dt01=(opts.duckT==null?(duck?1:0):Math.max(0,Math.min(1,opts.duckT)));
  var e=dt01*dt01*(3-2*dt01);                 /* smoothstep duck */
  var dVel=opts.duckVel||0;
  var P=rigPieces(ch);
  if(!P || !P.tpl){ /* fallback while loading: whole sprite */
    var w0=h*im.naturalWidth/im.naturalHeight;
    var bob0=air?0:Math.abs(Math.sin(phase))*size*0.075*(1-e*0.7);
    c.save(); c.globalAlpha=(alpha==null?1:alpha);
    c.translate(x+e*size*0.14,gy-bob0+e*size*0.22); c.rotate(0.035-e*0.34);
    c.scale(1+(1-squash)*0.5,squash);
    c.drawImage(im,-w0*(ch.anchor||0.5),-h,w0,h); c.restore(); return;
  }
  var rig=P.rig, tp=rig.tpl, T=P.tpl;
  var wind=Math.min(0.55,opts.wind==null?0.4:opts.wind); /* cloth: gentle air, never a gale */
  var dVelC=Math.max(-1,Math.min(1,dVel)); /* slide-entry cloth lag, clamped so fabric never whips */
  var airT=(opts.airT==null?(air?1:0):Math.max(0,Math.min(1,opts.airT)));
  var eD=e*(1-airT);                          /* duck only on ground */
  function lerp(a,b,t){ return a+(b-a)*t; }
  var f=phase/(Math.PI*2);
  var k=h/640, D=Math.PI/180;
  /* ---- leg poses (near = A, far = B half-cycle later) ---- */
  function legPose(ff,isFar){
    var th=keyAt(GAIT_KEYS,ff,1), sh=keyAt(GAIT_KEYS,ff,2), ft=keyAt(GAIT_KEYS,ff,3);
    /* PUBG SLIDE: BOTH legs shoot forward together, parallel, heels
       leading, toes up, knees almost straight (tiny soft bend).
       Far leg sits a touch behind/lower so both shoes read clearly.
       No stepping, no folded-under leg — just a low glide. */
    var shuf=Math.sin(phase*2.6+(isFar?Math.PI:0))*0.7;
    var dTh=(isFar?80:84)+shuf;
    var dSh=(isFar?74:78)+shuf;
    var dFt=isFar?-24:-28;
    th=lerp(th,dTh,eD); sh=lerp(sh,dSh,eD); ft=lerp(ft,dFt,eD);
    /* air: front knee up, back leg trailing */
    var aTh=isFar?-42:52, aSh=isFar?-62:-42, aFt=isFar?40:-14;
    th=lerp(th,aTh+Math.sin(phase)*5,airT);
    sh=lerp(sh,aSh,airT); ft=lerp(ft,aFt,airT);
    return {th:th,sh:sh,ft:ft};
  }
  var poseA=legPose(f,false), poseB=legPose(f+0.5,true);
  /* ---- body height: the support shoe PLANTS on the ground ---- */
  var down=(tp.down||0)+176*eD; /* slide: seat nearly on the ground, body reclined low */
  if(airT>0) down=lerp(down,(tp.down||0)*0.35,airT);
  var hipBase=rig.hip;
  function legJoints(pose,hipX,hipY,scale){
    var lt=Math.hypot(tp.knee[0]-tp.hip[0],tp.knee[1]-tp.hip[1])*scale;
    var ls=Math.hypot(tp.ankle[0]-tp.knee[0],tp.ankle[1]-tp.knee[1])*scale;
    var kx=hipX+lt*Math.sin(pose.th*D), ky=hipY+lt*Math.cos(pose.th*D);
    var ax=kx+ls*Math.sin(pose.sh*D),  ay=ky+ls*Math.cos(pose.sh*D);
    return {kx:kx,ky:ky,ax:ax,ay:ay,sole:ay+30*scale*Math.cos(pose.ft*D)};
  }
  var bodyY=down, swayX=Math.sin(phase)*5*(1-eD);
  if(tp.thighPoly){
    var jA0=legJoints(poseA,hipBase[0],hipBase[1]+down,tp.legScale||1);
    var jB0=legJoints(poseB,hipBase[0]-20+6*eD,hipBase[1]+7-5*eD+down,(tp.legScale||1)*0.97);
    var gap=640-Math.max(jA0.sole,jB0.sole); /* + = shoe hovering, - = sunk */
    var shift=Math.max(-54,Math.min(28+24*eD,gap)); /* slide: let both heels settle onto the ground */
    bodyY=down+shift*(1-airT); /* fade out in the air; duck keeps the plant */
  }
  var hipX=hipBase[0]+swayX+eD*28, hipY=hipBase[1]+bodyY; /* slide carries hips forward */
  /* torso rides its own bob (2 per cycle, foot-strike dip) and
     counter-rotates against the hips, while the leg hip stays
     planted — a rigid translating torso is what read as a photo
     card gliding over moving legs */
  var bobAmp=(1-eD)*(1-airT);
  var tHipX=hipX+Math.sin(phase)*3*bobAmp;
  var tHipY=hipY+Math.sin(phase*2+0.6)*7*bobAmp; /* soft bob — cloth rides, never jolts */
  /* torso lean + waist fold (majha bend) + run counter-rotation */
  var lean=lerp(0.14+0.025*Math.sin(phase*2)+0.02*wind,-0.38,eD); /* slide: reclined back, chest open */
  if(airT>0) lean=lerp(lean,Math.max(-0.06,Math.min(0.20,-(opts.vy||0)/3800)),airT);
  /* run: counter-rotation; SLIDE: torso reclines back over the hips,
     chest open, head low because the whole body is low — no broken
     waist fold, no head buried in the knees */
  var torsoRot=lean+0.04*Math.sin(phase)*bobAmp;
  function torsoPoint(px,py){ /* sprite point carried by torso fold */
    var dx=px-hipBase[0], dy=py-hipBase[1];
    var cs=Math.cos(torsoRot), sn=Math.sin(torsoRot);
    return [tHipX+dx*cs-dy*sn, tHipY+dx*sn+dy*cs];
  }
  c.save();
  c.globalAlpha=(alpha==null?1:alpha);
  c.imageSmoothingEnabled=true;
  if(c.imageSmoothingQuality) c.imageSmoothingQuality="high";
  c.translate(x,gy); c.scale(k,k*squash);
  c.translate(-(ch.anchor||0.5)*im.naturalWidth,-640);
  /* sprite-pixel space; ground line y=640 */
  function drawSeg(piece,rootX,rootY,root0,rotDeg,scale){
    c.save();
    c.translate(rootX,rootY); c.rotate(rotDeg*D); c.scale(scale,scale);
    c.translate(-root0[0],-root0[1]);
    c.drawImage(piece.c,piece.x,piece.y);
    c.restore();
  }
  function drawLeg(pose,far){
    var scale=(tp.legScale||1)*(far?0.97:1);
    var hx=hipX+(far?-20+6*eD:0), hy=hipY+(far?7-5*eD:0);
    var j=legJoints(pose,hx,hy,scale);
    var pc=far?T.far:T;
    drawSeg(pc.shin,j.kx,j.ky,tp.knee,tp.shin0-pose.sh,scale);
    drawSeg(pc.shoe,j.ax,j.ay,tp.ankle,pose.ft-tp.footBaked,scale);
    drawSeg(pc.thigh,hx,hy,tp.hip,tp.thigh0-pose.th,scale);
  }
  function armPose(ff,far){
    var up=keyAt(ARM_KEYS,ff,1);
    var flex=66-0.10*up;                      /* elbow pump: fist cheek-to-hip, sleeve intact */
    up=lerp(up,far?-46:-58,eD); flex=lerp(flex,far?30:18,eD); /* PUBG slide: both arms trail back for balance */
    up=lerp(up,far?38:-56,airT); flex=lerp(flex,far?72:112,airT);
    return {up:up,fore:up+flex};
  }
  function drawArm(far){
    var pose=armPose(f+(far?0.5:0),far);
    var sh0=far?tp.shoulderFar:tp.shoulder;
    var sp=torsoPoint(sh0[0],sh0[1]); if(far) sp[0]-=14;
    var scale=far?0.88:1;
    var lu=Math.hypot(tp.elbow[0]-tp.shoulder[0],tp.elbow[1]-tp.shoulder[1])*scale;
    var ex=sp[0]+lu*Math.sin(pose.up*D), ey=sp[1]+lu*Math.cos(pose.up*D);
    var pc=far?T.far:T;
    drawSeg(pc.upper,sp[0],sp[1],tp.shoulder,tp.upper0-pose.up,scale);
    drawSeg(pc.fore,ex,ey,tp.elbow,tp.fore0-pose.fore,scale*(far?0.96:1));
  }
  var flutter=Math.sin(phase*2.3-0.8)*(1.5+3*wind)+dVelC*3; /* subtle cloth flutter only */
  if(ch.id==="afra"){
    /* anchal streams behind with cloth lag (single piece) */
    var ap=torsoPoint(rig.anchal.pivot[0],rig.anchal.pivot[1]);
    drawSeg(P.anchal,ap[0],ap[1],rig.anchal.pivot,
      2+3*wind+Math.sin(phase*2-1.2)*(1.2+2*wind)+eD*5+dVelC*3,1);
    drawArm(true);
    /* stepping feet: large alternating stride under the hem,
       swing foot lifts and toes point, planted foot flat */
    function drawFoot(ff,far,footOnly){
      var stride=lerp(1,0.06,eD); /* slide: stride closes, BOTH feet forward together */
      var fx=345+keyAt(FOOTX_KEYS,ff,1)*stride+eD*(far?138:170);
      var lift=keyAt(FOOTY_KEYS,ff,1)*(1-eD)+(airT>0?(far?30:64):0);
      var fy=640-lift;
      var ft=keyAt(GAIT_KEYS,ff,3);
      ft=lerp(ft,far?-24:-28,eD); /* slide: both heels lead, toes up */
      /* shin from under the hem to the ankle */
      var hemX=fx+(far?-46:-58)+Math.sin(phase*2+(far?2:0))*3*(1-eD);
      var hemY=fy-118+eD*26;
      if(!footOnly) capsule(c,hemX,hemY,fx-6,fy-34,far?34:38,far?"#c98d5f":"#e0aa7c");
      drawSeg(far?T.far.foot:T.foot,fx,fy-40,tp.ankle,ft-tp.footBaked,far?0.94:1);
    }
    drawFoot(f+0.5,true);
    /* saree skirt: horizontal slice wave so the fabric itself
       ripples and the hem swings opposite the stride; duck
       compresses the skirt as she folds down into it */
    (function(){
      var top=rig.splitY-10, bot=640, step=7;
      var sway=Math.sin(phase)*4*(1-eD*0.5);
      for(var y=top;y<bot;y+=step){
        var u=(y-top)/(bot-top);
        var dx=sway*u+Math.sin(phase*2-y*0.014)*(1+3.5*u)*(1-eD*0.5)-eD*22*u; /* gentle ripple; skirt trails softly in slide */
        var hemLift=(7+5*Math.max(0,Math.sin(phase*2+0.6)))*(1-eD)+airT*12;
        var dy=(bodyY*0.62+eD*28)*(1-u*0.92)-hemLift*u*u+eD*16*u; /* skirt settles low, never stretches */
        c.drawImage(P.lower.c,0,y,P.lower.c.width,step+3,
                    dx,y+dy,P.lower.c.width,step+3);
      }
    })();
    drawFoot(f,false,true); /* near sandal plants in front of the hem */
    /* waist sash: saree cloth bridging torso fold and skirt */
    if(eD>0.12) (function(){
      c.globalAlpha=(alpha==null?1:alpha)*Math.min(1,eD*1.6);
      var wp=torsoPoint(322,254);
      c.save(); c.translate(wp[0],wp[1]); c.rotate(torsoRot);
      var wg=c.createLinearGradient(0,-34,0,34);
      wg.addColorStop(0,"#1d7f9e"); wg.addColorStop(1,"#0d455c");
      c.fillStyle=wg;
      c.beginPath(); c.ellipse(0,0,44,20,0,0,7); c.fill();
      c.fillStyle="rgba(125,211,252,.28)";
      [[-34,-12],[-12,8],[14,-16],[36,6],[0,-4],[-24,18],[26,20]].forEach(function(d){
        c.beginPath(); c.arc(d[0],d[1],6,0,7); c.fill();
      });
      c.restore(); c.globalAlpha=(alpha==null?1:alpha);
    })();
    /* torso folds at the waist over the grounded skirt */
    drawSeg(P.torso,tHipX,tHipY,hipBase,torsoRot/D,1);
    drawArm(false);
  }else{
    drawArm(true);                            /* far arm behind body */
    drawLeg(poseB,true);                      /* far leg */
    /* pelvis: pants mass covering the thigh roots, under the shirt */
    var pv=tp.pelvis;
    var pg=c.createLinearGradient(0,tHipY-pv[3],0,tHipY+pv[3]);
    pg.addColorStop(0,tp.pants[0]); pg.addColorStop(1,tp.pants[1]);
    c.fillStyle=pg;
    c.beginPath(); c.ellipse(tHipX-6,tHipY+10,pv[2]*0.54,pv[3]*0.60,torsoRot*0.35,0,7); c.fill();
    c.fillStyle=tp.pants[1]; /* waistband bridging shirt hem and trousers */
    c.beginPath(); c.ellipse(tHipX-4,tHipY-12,pv[2]*0.56,10,torsoRot*0.5,0,7); c.fill();
    drawLeg(poseA,false);                     /* near leg */
    /* torso/head/backpack fold from the hips */
    drawSeg(P.upper,tHipX,tHipY,hipBase,torsoRot/D,1);
    drawArm(false);                           /* near arm pumps */
    /* tie stays baked into the torso cloth: a separate tie piece
       tore the shirt/backpack into patches when it rotated */
  }
  c.restore();
}

/* ===== Character v6: whole-frame run/slide animation =====
   The ORIGINAL movement system is untouched: player.phase stride
   timing, duckT slide easing, airT, squash and jump physics drive
   everything exactly as before. Only the figure is reskinned: each
   model character (Mursalin / Afra / Rifat, same face, hair and
   outfit) is drawn as whole animation frames — 8 Temple-Run run
   frames with visibly alternating legs, a PUBG slide with BOTH
   legs extended forward together, and 2 jump frames. No cut-up
   rig, so clothes can never tear, stretch or duplicate a limb.
   Sheet: 4x3 cells of 560x560; run feet sit on cell y=542, the
   slide seat/heels on cell y=275; anchor x=250 (torso centre). */
function drawFrameCharacter(c,x,gy,size,ch,phase,duck,air,alpha,opts){
  var im=FRAME_IMGS[ch.id];
  var h=opts.spriteH||size*1.9;          /* comfortable character height */
  var s=h/495, CELL=560, AX=250;
  var squash=opts.squash||1;
  var dt01=(opts.duckT==null?(duck?1:0):Math.max(0,Math.min(1,opts.duckT)));
  var e=dt01*dt01*(3-2*dt01);            /* original smoothstep slide */
  var airT=(opts.airT==null?(air?1:0):Math.max(0,Math.min(1,opts.airT)));
  e*=1-airT;
  var runIdx=((Math.floor(phase/(Math.PI*2)*8)%8)+8)%8;
  var slideIdx=8+(((Math.floor(phase/Math.PI)%2)+2)%2);
  var jumpIdx=(opts.vy||0)>60?10:11;
  var bob=Math.sin(phase*2)*1.6*(1-e)*(1-airT);
  function cell(idx,a,groundCellY,dx,rot){
    if(a<=0.003) return;
    c.save();
    c.globalAlpha=(alpha==null?1:alpha)*Math.min(1,a);
    c.imageSmoothingEnabled=true;
    if(c.imageSmoothingQuality) c.imageSmoothingQuality="high";
    c.translate(x+dx,gy+bob);
    if(rot) c.rotate(rot);
    c.scale(1,squash);
    c.drawImage(im,(idx%4)*CELL,Math.floor(idx/4)*CELL,CELL,CELL,
                -AX*s,-groundCellY*s,CELL*s,CELL*s);
    c.restore();
  }
  /* blend only inside a short window so there is never a ghost body */
  function blend(t){ return Math.max(0,Math.min(1,(t-0.32)/0.36)); }
  var airB=blend(airT), duckB=blend(e);
  if(airB>0){
    cell(runIdx,(1-airB)*(1-duckB),542,0,0);
    cell(jumpIdx,airB,542,0,0);
  }else if(duckB>0){
    /* run frame sinks + leans back, slide frame takes over low:
       both legs forward together, heels leading, seat on ground */
    cell(runIdx,1-duckB,542,e*10*s*2,-0.16*e);
    cell(slideIdx,duckB,275,14*s*2,0);
  }else{
    cell(runIdx,1,542,0,0);
  }
}

function drawCharacter(c, x, gy, size, ch, phase, duck, air, alpha, opts){
  opts=opts||{};
  if(ch.frames && imgReady(FRAME_IMGS[ch.id])){
    drawFrameCharacter(c,x,gy,size,ch,phase,duck,air,alpha,opts);
    return;
  }
  if(ch.sprite && imgReady(SPRITE_IMGS[ch.id])){
    /* loading fallback only: the WHOLE model sprite, gently bobbing.
       Never the cut-up rig, never a poster photo-card, never cartoon. */
    var im0=SPRITE_IMGS[ch.id], hh0=opts.spriteH||size*1.9;
    var ww0=hh0*im0.naturalWidth/im0.naturalHeight;
    var de1=(opts.duckT==null?(duck?1:0):Math.max(0,Math.min(1,opts.duckT)));
    var bob1=air?0:Math.abs(Math.sin(phase))*size*0.06*(1-de1*0.7);
    c.save(); c.globalAlpha=(alpha==null?1:alpha);
    c.translate(x+de1*size*0.16,gy-bob1); c.rotate(0.03-de1*0.30);
    c.drawImage(im0,-ww0*(ch.anchor||0.5),-hh0+de1*hh0*0.34,ww0,hh0);
    c.restore(); return;
  }
  if(ch.sprite){
    /* Hero trio: NEVER the vector/cartoon character. While the real
       sprite loads (or if it ever fails), show the approved-model
       poster as a bobbing photo card; loading dots if even that is
       not in yet. The sprite loader keeps retrying in the background. */
    var de0=(opts.duckT==null?(duck?1:0):Math.max(0,Math.min(1,opts.duckT)));
    var bob3=air?0:Math.abs(Math.sin(phase))*size*0.07*(1-de0*0.7);
    c.save(); c.globalAlpha=(alpha==null?1:alpha);
    c.translate(x+de0*size*0.10,gy-bob3+de0*size*0.14); c.rotate(0.03+de0*0.22);
    if(false){
    }else{
      c.fillStyle="rgba(255,255,255,.92)";
      for(var di=0;di<3;di++){
        c.beginPath();
        c.arc((di-1)*size*0.22,-size*0.8+Math.sin(phase*2+di)*4,size*0.07,0,7);
        c.fill();
      }
    }
    c.restore(); return;
  }
  var s=size/92, squash=opts.squash||1;
  c.save(); c.globalAlpha=(alpha==null?1:alpha);
  c.translate(x,gy);
  c.scale(s*(1+(1-squash)*0.55), s*squash);

  var de=(opts.duckT==null?(duck?1:0):Math.max(0,Math.min(1,opts.duckT)));
  de=de*de*(3-2*de); /* smoothstep duck blend, no snap */
  function lerp2(a,b){ return a+(b-a)*de; }
  var bob = air?0:Math.abs(Math.sin(phase))*3.2*(1-de*0.7);
  var lean = air?0.10:lerp2(0.16,0.48);
  var hipY  = lerp2(-41,-26)-bob;
  var shY   = lerp2(-65,-46)-bob;
  var shX   = lerp2(7,15);
  var headR = 16.5;
  var headX = shX+lerp2(7,15), headY = shY-headR+5+de*3;
  var swing  = air? 0.55 : Math.sin(phase);
  var swing2 = air?-0.45 : Math.sin(phase+Math.PI);
  var lag = Math.sin(phase-0.9)*2.2;           /* accessory/hair bounce lag */
  var lagY = Math.cos(phase-0.9)*1.6;

  function shoe(fx,fy,tilt,far){
    c.save(); c.translate(fx,fy); c.rotate(tilt);
    c.fillStyle=far?"#cbd5e1":"#ffffff";
    rr(c,-6,-7,21,9,4.5); c.fill();
    c.fillStyle=ch.shoeAccent; rr(c,-6,-3.5,21,4,2); c.fill();
    c.fillStyle="rgba(15,23,42,.85)"; rr(c,-6,0.5,21,2.6,1.3); c.fill();   /* sole */
    c.fillStyle="rgba(255,255,255,.9)"; rr(c,2,-6.4,9,2.6,1.3); c.fill();  /* gloss */
    c.restore();
  }
  function leg(sw,far){
    var pants=far?ch.pantsD:ch.pants, pantsL=far?ch.pants:shadeOf(ch.pants,0.28);
    var fx, fy;
    if(air){ fx=sw*19; fy=-13-Math.abs(sw)*7; }
    else { /* run stride blends into low crouch-slide steps */
      fx=lerp2(sw*21,sw*19+4); fy=lerp2(-Math.max(0,sw)*8-2,-2);
    }
    var kx=(fx)/2+lerp2(7,13), ky=(hipY+fy)/2+1; /* knees bend deep in duck */
    capsule(c,0,hipY,kx,ky,11.5,pants);
    capsule(c,kx,ky,fx,fy-3,9.5,pants);
    capsule(c,1,hipY-2,kx,ky-2,4,pantsL);                    /* thigh highlight */
    if(ch.id==="rifat" && !far){                              /* cargo pocket */
      c.fillStyle=ch.pantsD; rr(c,kx-6,ky-4,11,10,2.5); c.fill();
      c.fillStyle="rgba(255,255,255,.35)"; rr(c,kx-6,ky-4,11,3,1.5); c.fill();
    }
    c.fillStyle=far?ch.skinD:ch.skin;
    c.beginPath(); c.arc(fx,fy-4,4.4,0,7); c.fill();         /* ankle */
    shoe(fx+2,fy,(air?0.25:sw*0.18*(1-de)),far);
  }
  function arm(sw,far){
    var sleeve=ch.id==="afra"?(far?"#101114":"#1c1d22"):(far?ch.shirtD:ch.shirt); /* Afra: black blouse */
    var skin=far?ch.skinD:ch.skin;
    var ex=shX+sw*11-3, ey=shY+15;
    var hx=shX+sw*17+4, hy=shY+26-Math.max(0,sw)*3;
    if(!air){ /* arms sweep back-low in duck, swing fades out */
      hx=lerp2(hx,shX-14+sw*5); hy=lerp2(hy,shY+24);
      ex=lerp2(ex,shX-6); ey=lerp2(ey,shY+13);
    }
    capsule(c,shX,shY+3,ex,ey,10.5,sleeve);
    capsule(c,ex,ey,hx,hy,8,skin);
    if(!far && ch.face){                                      /* wristwatch (sheet detail) */
      var wx=ex+(hx-ex)*0.72, wy=ey+(hy-ey)*0.72;
      c.fillStyle="#334155"; c.beginPath(); c.arc(wx,wy,4.6,0,7); c.fill();
      c.fillStyle="#f8fafc"; c.beginPath(); c.arc(wx,wy,3.1,0,7); c.fill();
      c.strokeStyle="#0f172a"; c.lineWidth=1.1;
      c.beginPath(); c.moveTo(wx,wy); c.lineTo(wx+1.8,wy-1.4); c.moveTo(wx,wy); c.lineTo(wx-0.6,wy-2.2); c.stroke();
    }
    c.fillStyle=skin; c.beginPath(); c.arc(hx,hy,5,0,7); c.fill();
    c.fillStyle="rgba(255,255,255,.45)"; c.beginPath(); c.arc(hx-1.6,hy-1.8,1.9,0,7); c.fill();
    return {x:hx,y:hy};
  }

  /* ---- far limbs (darker, behind body = depth) ---- */
  if(ch.id!=="afra") leg(swing2,true);   /* Afra: saree skirt instead of legs */
  var farHand=arm(swing2,true);

  /* Afra: long wavy hair flowing behind head + back */
  if(ch.id==="afra"){
    var hairG2=grad(c,headX-24,headY-20,headX+6,hipY+16,[[0,"#4a3542"],[0.45,"#2b1f28"],[1,"#171016"]]);
    c.fillStyle=hairG2;
    c.beginPath();
    c.moveTo(headX-6,headY-headR-3);
    c.quadraticCurveTo(headX-27,headY-8,headX-25,headY+16);
    c.quadraticCurveTo(headX-30+lag,shY+22,headX-21+lag,hipY+12+lagY);
    c.quadraticCurveTo(headX-14+lag,hipY+2,headX-15,shY+8);
    c.quadraticCurveTo(headX-16,headY+8,headX-9,headY-6);
    c.quadraticCurveTo(headX-2,headY-headR-5,headX-6,headY-headR-3);
    c.closePath(); c.fill();
    c.strokeStyle="rgba(255,255,255,.30)"; c.lineWidth=2.6; c.lineCap="round";
    c.beginPath(); c.moveTo(headX-19,headY-8);
    c.quadraticCurveTo(headX-23+lag,shY+14,headX-17+lag,hipY+4); c.stroke();
  }
  /* Mursalin / Rifat: black backpack behind torso */
  if(ch.id==="mursalin"||ch.id==="rifat"){
    c.save(); c.translate(-16+lag*0.4, shY+17+lagY);
    c.fillStyle=grad(c,-13,-21,13,23,[[0,"#3a4048"],[0.5,"#22262d"],[1,"#12151a"]]);
    rr(c,-13,-20,25,43,10); c.fill();
    c.fillStyle="rgba(255,255,255,.26)"; rr(c,-10,-17,6.5,35,3.2); c.fill();
    c.fillStyle="#12151a"; rr(c,-11,5,21,15,5); c.fill();
    c.fillStyle=ch.id==="rifat"?"#ea580c":"#2563eb"; rr(c,-3,9,6,5,1.5); c.fill();
    c.strokeStyle="rgba(255,255,255,.35)"; c.lineWidth=1.8;
    c.beginPath(); c.moveTo(-11,-9); c.lineTo(10,-9); c.stroke();
    c.restore();
  }
  /* Rifat: hood lump with orange lining behind neck */
  if(ch.id==="rifat"){
    c.fillStyle=grad(c,shX-21,shY-15,shX,shY+16,[[0,"#4b515b"],[1,"#15181d"]]);
    c.beginPath(); c.ellipse(shX-12,shY+1,11.5,15.5,0.25,0,7); c.fill();
    c.fillStyle="#ea580c";
    c.beginPath(); c.ellipse(shX-8,shY-4,6.5,9.5,0.3,0,7); c.fill();
    c.fillStyle="#c2410c";
    c.beginPath(); c.ellipse(shX-8,shY-4,3.6,6,0.3,0,7); c.fill();
  }

  /* ---- backpack (warrior) behind torso, papers bouncing ---- */
  if(ch.id==="warrior"){
    c.save(); c.translate(-15+lag*0.4, shY+16+lagY);
    c.fillStyle=grad(c,-13,-20,13,22,[[0,"#b91c1c"],[0.5,"#991b1b"],[1,"#7f1d1d"]]);
    rr(c,-13,-19,25,41,9); c.fill();
    c.fillStyle="rgba(255,255,255,.28)"; rr(c,-10,-16,7,34,3.5); c.fill();
    c.fillStyle="#7f1d1d"; rr(c,-11,6,21,14,5); c.fill();                 /* pocket */
    c.fillStyle="#fbbf24"; rr(c,-3,10,6,5,1.5); c.fill();                /* buckle */
    /* report files overflowing on top */
    var files=WARRIOR_FILES;
    for(var fi=0;fi<files.length;fi++){
      c.save(); c.translate(files[fi][1],files[fi][2]+lagY*(fi+1)*0.5); c.rotate(files[fi][3]);
      c.fillStyle=files[fi][0]; rr(c,-7,-9,14,19,2); c.fill();
      c.fillStyle="#dc2626"; c.fillRect(-7,-9,14,4.5);
      c.strokeStyle="rgba(100,116,139,.7)"; c.lineWidth=1.2;
      c.beginPath(); c.moveTo(-4,0); c.lineTo(4,0); c.moveTo(-4,4); c.lineTo(4,4); c.stroke();
      c.restore();
    }
    c.restore();
  }
  /* ---- torso: rounded volume with gradient + folds ---- */
  c.save();
  c.translate(0,hipY); c.rotate(lean*0.35); c.translate(0,-hipY);
  var torsoG=grad(c,-16,shY,18,hipY,[[0,ch.shirtL],[0.45,ch.shirt],[1,ch.shirtD]]);
  c.fillStyle=torsoG;
  c.beginPath();
  c.moveTo(-13,hipY+4);
  c.quadraticCurveTo(-17,(hipY+shY)/2,-11,shY+2);
  c.quadraticCurveTo(-4,shY-5,shX+3,shY-4);
  c.quadraticCurveTo(17,shY-1,16,(hipY+shY)/2);
  c.quadraticCurveTo(15,hipY+3,9,hipY+6);
  c.quadraticCurveTo(-2,hipY+9,-13,hipY+4);
  c.closePath(); c.fill();
  /* belly gloss + side shade */
  c.fillStyle="rgba(255,255,255,.30)";
  c.beginPath(); c.ellipse(-4,(hipY+shY)/2-4,6.5,13,0.15,0,7); c.fill();
  c.fillStyle="rgba(0,0,0,.14)";
  c.beginPath(); c.ellipse(12.5,(hipY+shY)/2+2,4.5,12,0.1,0,7); c.fill();
  /* cloth folds */
  c.strokeStyle="rgba(0,0,0,.16)"; c.lineWidth=1.8; c.lineCap="round";
  c.beginPath(); c.moveTo(-8,hipY-3); c.quadraticCurveTo(-4,hipY-9,1,hipY-4); c.stroke();
  c.beginPath(); c.moveTo(6,shY+12); c.quadraticCurveTo(9,shY+18,7,shY+24); c.stroke();

  if(ch.id==="cr"){
    /* shirt collar + placket + buttons */
    c.fillStyle="#eff6ff";
    c.beginPath(); c.moveTo(shX-7,shY-4); c.lineTo(shX+4,shY+7); c.lineTo(shX+12,shY-3);
    c.lineTo(shX+6,shY-6); c.lineTo(shX-2,shY-6); c.closePath(); c.fill();
    c.strokeStyle="rgba(30,58,138,.55)"; c.lineWidth=2;
    c.beginPath(); c.moveTo(shX+5,shY+7); c.lineTo(6,hipY+4); c.stroke();
    c.fillStyle="#eff6ff";
    for(var bt=0;bt<3;bt++){ c.beginPath(); c.arc(shX+5-(bt*0.4),shY+13+bt*8,1.7,0,7); c.fill(); }
    /* ID card on lanyard, swinging with lag */
    c.strokeStyle="#dc2626"; c.lineWidth=2.4;
    c.beginPath(); c.moveTo(shX-4,shY-3); c.lineTo(3+lag,shY+20); c.lineTo(shX+11,shY-3); c.stroke();
    c.save(); c.translate(3+lag,shY+25); c.rotate(lag*0.05);
    c.fillStyle="#ffffff"; rr(c,-6,-5,12,15,2); c.fill();
    c.fillStyle="#2563eb"; c.fillRect(-6,-5,12,4);
    c.fillStyle="#93c5fd"; c.beginPath(); c.arc(0,3.5,3,0,7); c.fill();
    c.fillStyle="#64748b"; c.fillRect(-4,7.5,8,1.8);
    c.restore();
  }else if(ch.id==="mursalin"){
    /* light-blue shirt: collar, placket, buttons, navy tie swinging */
    c.fillStyle="#eaf2ff";
    c.beginPath(); c.moveTo(shX-8,shY-4); c.lineTo(shX+4,shY+8); c.lineTo(shX+13,shY-3);
    c.lineTo(shX+6,shY-7); c.lineTo(shX-2,shY-7); c.closePath(); c.fill();
    c.strokeStyle="rgba(37,68,140,.5)"; c.lineWidth=1.8;
    c.beginPath(); c.moveTo(shX+5,shY+8); c.lineTo(6,hipY+4); c.stroke();
    c.fillStyle="#ffffff";
    for(var mb=0;mb<3;mb++){ c.beginPath(); c.arc(shX+9.5-mb*0.4,shY+13+mb*8,1.6,0,7); c.fill(); }
    /* backpack strap over shoulder */
    c.strokeStyle="#1c2026"; c.lineWidth=5.5;
    c.beginPath(); c.moveTo(shX-9,shY-2); c.quadraticCurveTo(shX-3,(shY+hipY)/2,-7,hipY+3); c.stroke();
    /* navy tie, lagging behind the run */
    c.save(); c.translate(shX+4,shY+4); c.rotate(-0.10+lag*0.045);
    c.fillStyle=grad(c,-4,0,5,30,[[0,"#2b4a8f"],[1,"#16295c"]]);
    c.beginPath(); c.moveTo(-3.4,0); c.lineTo(3.4,0); c.lineTo(4.6,22);
    c.lineTo(0,29); c.lineTo(-4.6,22); c.closePath(); c.fill();
    c.fillStyle="#1e3a8a"; rr(c,-3.8,-3.5,7.6,6,1.8); c.fill();      /* knot */
    c.fillStyle="rgba(255,255,255,.4)"; rr(c,-2.6,3,2.2,17,1); c.fill();
    c.restore();
    /* belt */
    c.fillStyle="#3f3428"; rr(c,-13,hipY+1,27,5,2); c.fill();
    c.fillStyle="#cbd5e1"; rr(c,1,hipY+1.8,7,3.6,1.2); c.fill();
    /* backbench Zzz on select screen */
    if(opts.idle){
      c.fillStyle="rgba(37,99,235,.9)"; c.font="800 11px 'Baloo Da 2',sans-serif"; c.textAlign="left";
      c.fillText("z",headX+15,headY-14+lagY); c.font="800 14px 'Baloo Da 2',sans-serif";
      c.fillText("Z",headX+21,headY-24+lagY);
    }
  }else if(ch.id==="warrior"){
    /* backpack straps over shoulders */
    c.strokeStyle="#7f1d1d"; c.lineWidth=5.5;
    c.beginPath(); c.moveTo(shX-8,shY-2); c.quadraticCurveTo(shX-2,(shY+hipY)/2,-6,hipY+3); c.stroke();
    c.beginPath(); c.moveTo(shX+12,shY-1); c.quadraticCurveTo(shX+13,(shY+hipY)/2,8,hipY+4); c.stroke();
    c.fillStyle="#fbbf24"; rr(c,shX+9,(shY+hipY)/2-3,6,6,1.5); c.fill();
    /* white stripe on tee */
    c.fillStyle="rgba(255,255,255,.85)"; rr(c,-13,shY+16,29,5,2.5); c.fill();
  }else if(ch.id==="rifat"){
    /* black hoodie: orange lining V, drawstrings, kangaroo pocket, chest print */
    c.fillStyle="#ea580c";
    c.beginPath(); c.moveTo(shX-6,shY-5); c.lineTo(shX+5,shY+9); c.lineTo(shX+14,shY-4);
    c.lineTo(shX+9,shY-8); c.lineTo(shX-1,shY-8); c.closePath(); c.fill();
    c.fillStyle="#c2410c";
    c.beginPath(); c.moveTo(shX+1,shY-4); c.lineTo(shX+5,shY+5); c.lineTo(shX+10,shY-4);
    c.lineTo(shX+7,shY-7); c.lineTo(shX+3,shY-7); c.closePath(); c.fill();
    c.strokeStyle="#f8fafc"; c.lineWidth=2.4;
    c.beginPath(); c.moveTo(shX+2,shY+6); c.quadraticCurveTo(shX+lag,shY+14,shX+2+lag,shY+20); c.stroke();
    c.beginPath(); c.moveTo(shX+9,shY+6); c.quadraticCurveTo(shX+11+lag,shY+14,shX+9+lag,shY+19); c.stroke();
    c.fillStyle="#f8fafc";
    c.beginPath(); c.arc(shX+2+lag,shY+21,2,0,7); c.arc(shX+9+lag,shY+20,2,0,7); c.fill();
    /* small chest graphic (sheet print) */
    c.fillStyle="rgba(147,197,253,.85)"; rr(c,-8,shY+13,11,13,2); c.fill();
    c.fillStyle="rgba(15,23,42,.55)"; rr(c,-6,shY+16,7,3,1); c.fill(); rr(c,-6,shY+21,7,3,1); c.fill();
    /* kangaroo pocket */
    c.fillStyle=ch.shirtD; rr(c,-10,hipY-12,25,12,4); c.fill();
    c.fillStyle="rgba(255,255,255,.18)"; rr(c,-10,hipY-12,25,4,2); c.fill();
    /* backpack strap */
    c.strokeStyle="#101216"; c.lineWidth=5.5;
    c.beginPath(); c.moveTo(shX-9,shY-2); c.quadraticCurveTo(shX-4,(shY+hipY)/2,-7,hipY+3); c.stroke();
  }else if(ch.id==="afra"){
    /* blue floral saree: diagonal drape over black blouse + flower dots */
    c.fillStyle="#17181c";                                            /* blouse shoulder */
    c.beginPath(); c.moveTo(-12,shY+3); c.quadraticCurveTo(-4,shY-6,shX+4,shY-5);
    c.quadraticCurveTo(16,shY-2,16,shY+7); c.lineTo(2,shY+16); c.lineTo(-12,shY+12);
    c.closePath(); c.fill();
    var drapeG=grad(c,-14,shY,18,hipY,[[0,"#3fa8c4"],[0.5,"#17708e"],[1,"#0d4a63"]]);
    c.fillStyle=drapeG;
    c.beginPath();                                                    /* diagonal anchol band */
    c.moveTo(-13,hipY+5); c.lineTo(15,shY+4); c.lineTo(17,shY+15);
    c.lineTo(-4,hipY+7); c.closePath(); c.fill();
    c.strokeStyle="rgba(125,211,252,.8)"; c.lineWidth=2.2;           /* saree border */
    c.beginPath(); c.moveTo(-13,hipY+5); c.lineTo(15,shY+4); c.stroke();
    /* floral print dots (deterministic) */
    var flowers=[[-7,-2],[2,-9],[9,-16],[-2,-18],[6,-4],[-9,-13],[12,-8],[0,-25]];
    for(var fl2=0;fl2<flowers.length;fl2++){
      var fx2=flowers[fl2][0], fy2=hipY+flowers[fl2][1];
      c.fillStyle="rgba(125,211,252,.9)";
      for(var pt=0;pt<5;pt++){
        var pa=pt/5*Math.PI*2;
        c.beginPath(); c.arc(fx2+Math.cos(pa)*2.1,fy2+Math.sin(pa)*2.1,1.7,0,7); c.fill();
      }
      c.fillStyle="#fde68a"; c.beginPath(); c.arc(fx2,fy2,1.5,0,7); c.fill();
    }
    /* gold bangle hint on torso edge + waist pleats */
    c.strokeStyle="rgba(13,74,99,.65)"; c.lineWidth=1.8;
    c.beginPath(); c.moveTo(-9,hipY+3); c.quadraticCurveTo(-3,hipY-4,3,hipY+3); c.stroke();
  }
  c.restore();

  /* ---- neck + head ---- */
  c.fillStyle=ch.skinD; rr(c,headX-8,headY+headR-8,11,12,4); c.fill();
  var faceIm=FACE_IMGS[ch.id];
  if(imgReady(faceIm)){
    /* real face portrait from character sheet, avatar ring */
    var fr=headR+3.5;
    c.save();
    c.shadowColor="rgba(15,23,42,.35)"; c.shadowBlur=6; c.shadowOffsetY=2;
    c.beginPath(); c.arc(headX+2,headY,fr,0,7); c.fillStyle="#1e293b"; c.fill();
    c.restore();
    c.save();
    c.beginPath(); c.arc(headX+2,headY,fr,0,7); c.clip();
    c.drawImage(faceIm,headX+2-fr,headY-fr,fr*2,fr*2);
    c.restore();
    c.strokeStyle=ch.accent||"#f97316"; c.lineWidth=2.6;
    c.beginPath(); c.arc(headX+2,headY,fr-1.2,0,7); c.stroke();
    c.strokeStyle="rgba(255,255,255,.75)"; c.lineWidth=1.6; c.lineCap="round";
    c.beginPath(); c.arc(headX+2,headY,fr-3.4,Math.PI*1.08,Math.PI*1.45); c.stroke();
  }else{
  /* ear */
  c.fillStyle=ch.skin; c.beginPath(); c.arc(headX-headR+3,headY+3,5.4,0,7); c.fill();
  c.fillStyle=ch.skinD; c.beginPath(); c.arc(headX-headR+3.6,headY+3,2.6,0,7); c.fill();
  /* face sphere */
  var faceG=c.createRadialGradient(headX-6,headY-7,4,headX,headY,headR+4);
  faceG.addColorStop(0,shadeOf(ch.skin,0.30)); faceG.addColorStop(0.55,ch.skin); faceG.addColorStop(1,ch.skinD);
  c.fillStyle=faceG; c.beginPath(); c.arc(headX,headY,headR,0,7); c.fill();
  /* blush */
  c.fillStyle="rgba(244,114,182,.50)";
  c.beginPath(); c.ellipse(headX+3,headY+7.5,5,3.2,0,0,7); c.fill();
  /* nose */
  c.strokeStyle=ch.skinD; c.lineWidth=2; c.lineCap="round";
  c.beginPath(); c.arc(headX+13.5,headY+2.5,2.6,-0.6,1.1); c.stroke();

  /* eyes: big glossy near eye + small far eye */
  var sleepy = ch.id==="mursalin";
  function eye(ex,ey,r,far){
    if(sleepy && !air){
      c.strokeStyle="#1f2937"; c.lineWidth=2.4;
      c.beginPath(); c.arc(ex,ey-1,r*0.85,0.25*Math.PI,0.8*Math.PI); c.stroke();
      return;
    }
    c.fillStyle="#ffffff"; c.beginPath(); c.ellipse(ex,ey,r,r*1.18,0,0,7); c.fill();
    c.fillStyle=far?"#4a3220":"#5b3a1e";
    c.beginPath(); c.arc(ex+r*0.34,ey+r*0.08,r*0.58,0,7); c.fill();
    c.fillStyle="#140f0a"; c.beginPath(); c.arc(ex+r*0.42,ey+r*0.08,r*0.32,0,7); c.fill();
    c.fillStyle="#ffffff"; c.beginPath(); c.arc(ex+r*0.55,ey-r*0.28,r*0.24,0,7); c.fill();
    c.beginPath(); c.arc(ex+r*0.14,ey+r*0.38,r*0.13,0,7); c.fill();
    c.strokeStyle="rgba(31,41,55,.85)"; c.lineWidth=1.7;
    c.beginPath(); c.arc(ex,ey,r*1.02,Math.PI*1.05,Math.PI*1.95); c.stroke();
  }
  eye(headX+8.5,headY-1.5,5.2,false);
  eye(headX+15.5,headY-1,3.4,true);
  /* eyebrows by personality */
  c.strokeStyle=ch.hair; c.lineWidth=2.6; c.lineCap="round";
  c.beginPath();
  if(ch.id==="warrior"){ c.moveTo(headX+3,headY-10.5); c.lineTo(headX+13,headY-7.5); }
  else if(ch.id==="rifat"){ c.moveTo(headX+3,headY-8); c.quadraticCurveTo(headX+8,headY-12,headX+13.5,headY-9); }
  else if(sleepy){ c.moveTo(headX+3.5,headY-8.5); c.quadraticCurveTo(headX+8,headY-10,headX+13,headY-8.5); }
  else { c.moveTo(headX+3.5,headY-9.5); c.quadraticCurveTo(headX+8.5,headY-12,headX+13.5,headY-9.5); }
  c.stroke();
  /* mouth by personality */
  c.strokeStyle="#7c2d12"; c.lineWidth=2.4;
  if(ch.id==="rifat"){           /* mischievous grin with tooth */
    c.fillStyle="#7c2d12";
    c.beginPath(); c.arc(headX+9,headY+6,6,0.05*Math.PI,0.95*Math.PI); c.closePath(); c.fill();
    c.fillStyle="#ffffff"; rr(c,headX+6.5,headY+6,5.5,3.4,1); c.fill();
  }else if(ch.id==="afra"){      /* excited open smile */
    c.fillStyle="#7c2d12";
    c.beginPath(); c.arc(headX+9,headY+5.5,5.4,0,Math.PI); c.closePath(); c.fill();
    c.fillStyle="#fda4af"; c.beginPath(); c.ellipse(headX+9,headY+9.4,3.4,1.9,0,0,7); c.fill();
    c.fillStyle="#ffffff"; rr(c,headX+5.6,headY+5.5,6.8,2.6,1); c.fill();
  }else if(ch.id==="warrior"){   /* determined grit */
    c.fillStyle="#ffffff"; rr(c,headX+4.5,headY+6.5,10,4.6,2); c.fill();
    c.strokeStyle="#7c2d12"; c.lineWidth=1.8; rr(c,headX+4.5,headY+6.5,10,4.6,2); c.stroke();
    c.beginPath(); c.moveTo(headX+9.5,headY+6.5); c.lineTo(headX+9.5,headY+11); c.stroke();
  }else if(sleepy && !air){      /* tiny yawn */
    c.fillStyle="#7c2d12"; c.beginPath(); c.ellipse(headX+10,headY+8,3,3.8,0,0,7); c.fill();
    c.fillStyle="#fda4af"; c.beginPath(); c.ellipse(headX+10,headY+9.8,2,1.6,0,0,7); c.fill();
  }else{                          /* confident smile */
    c.beginPath(); c.arc(headX+8.5,headY+5,5.6,0.15*Math.PI,0.8*Math.PI); c.stroke();
  }

  /* ---- hair / hood / cap with volume + highlights ---- */
  if(ch.id==="rifat" && false){
    /* (unused hood ring) */
    c.strokeStyle=grad(c,headX-headR,headY-headR,headX+headR,headY+headR,[[0,ch.shirtL],[0.5,ch.shirt],[1,ch.shirtD]]);
    c.lineWidth=8.5;
    c.beginPath(); c.arc(headX-1,headY-1,headR+1.5,Math.PI*0.72,Math.PI*2.12); c.stroke();
    c.strokeStyle="rgba(255,255,255,.5)"; c.lineWidth=2.6;
    c.beginPath(); c.arc(headX-1,headY-1,headR+4.4,Math.PI*1.12,Math.PI*1.62); c.stroke();
    /* messy fringe peeking out */
    c.fillStyle=ch.hair;
    c.beginPath();
    c.moveTo(headX-11,headY-11);
    c.quadraticCurveTo(headX-4,headY-19,headX+3,headY-14);
    c.quadraticCurveTo(headX+9,headY-18,headX+14,headY-10);
    c.quadraticCurveTo(headX+7,headY-9,headX+4,headY-12);
    c.quadraticCurveTo(headX-1,headY-8,headX-5,headY-12);
    c.quadraticCurveTo(headX-9,headY-8,headX-11,headY-11);
    c.closePath(); c.fill();
  }else if(ch.id==="rifat" && false){
    /* (unused cap) */
    c.fillStyle=ch.hair;
    c.beginPath(); c.arc(headX-2,headY-4,headR-1,Math.PI*0.85,Math.PI*1.55); c.lineTo(headX-2,headY-4); c.closePath(); c.fill();
    /* cap dome + brim */
    var capG=grad(c,headX-headR,headY-headR-6,headX+headR,headY,[[0,"#34d399"],[0.55,"#059669"],[1,"#065f46"]]);
    c.fillStyle=capG;
    c.beginPath(); c.arc(headX,headY-5,headR+1.5,Math.PI*0.98,Math.PI*2.02);
    c.quadraticCurveTo(headX,headY-13,headX-headR-1.5,headY-5); c.closePath(); c.fill();
    c.strokeStyle="rgba(6,60,40,.5)"; c.lineWidth=1.8;
    c.beginPath(); c.moveTo(headX-2,headY-headR-6); c.quadraticCurveTo(headX+4,headY-14,headX+9,headY-6); c.stroke();
    c.fillStyle="#065f46"; c.beginPath(); c.arc(headX-2,headY-headR-6.5,3,0,7); c.fill();
    c.fillStyle=grad(c,headX,headY-9,headX+30,headY-2,[[0,"#10b981"],[1,"#047857"]]);
    c.beginPath(); c.ellipse(headX+19,headY-6.5,14,4.2,0.10,0,7); c.fill();
    c.fillStyle="rgba(255,255,255,.45)";
    c.beginPath(); c.ellipse(headX-7,headY-headR+1,7,3.4,-0.5,0,7); c.fill();
  }else{
    /* big rounded hair mass with spikes */
    var hairG=grad(c,headX-headR,headY-headR-6,headX+headR,headY+4,[[0,ch.hairL],[0.5,ch.hair],[1,shadeOf(ch.hair,-0.35)]]);
    c.fillStyle=hairG;
    c.beginPath();
    c.moveTo(headX-headR-1,headY+2);
    c.quadraticCurveTo(headX-headR-4,headY-headR+2,headX-9,headY-headR-3);
    if(ch.id==="afra"){  /* soft waves */
      c.lineTo(headX-11,headY-headR-10); c.lineTo(headX-4,headY-headR-5);
      c.lineTo(headX-2,headY-headR-12); c.lineTo(headX+4,headY-headR-5);
      c.lineTo(headX+9,headY-headR-10); c.lineTo(headX+11,headY-headR-3);
    }else if(ch.id==="warrior"){
      c.quadraticCurveTo(headX-2,headY-headR-9,headX+5,headY-headR-4);
      c.lineTo(headX+12,headY-headR-8); c.lineTo(headX+13,headY-headR-1);
    }else{                /* CR neat sweep */
      c.quadraticCurveTo(headX+2,headY-headR-8,headX+11,headY-headR-2);
    }
    c.quadraticCurveTo(headX+headR+1,headY-headR+5,headX+headR-2,headY-4);
    c.quadraticCurveTo(headX+9,headY-8,headX+3,headY-10.5);
    c.quadraticCurveTo(headX-5,headY-8,headX-10,headY-10);
    c.quadraticCurveTo(headX-headR+1,headY-6,headX-headR-1,headY+2);
    c.closePath(); c.fill();
    /* hair shine */
    c.strokeStyle="rgba(255,255,255,.38)"; c.lineWidth=3; c.lineCap="round";
    c.beginPath(); c.arc(headX-2,headY-6,headR-3.5,Math.PI*1.18,Math.PI*1.55); c.stroke();
    c.strokeStyle="rgba(255,255,255,.20)"; c.lineWidth=2;
    c.beginPath(); c.arc(headX-1,headY-5,headR-7.5,Math.PI*1.22,Math.PI*1.5); c.stroke();
    if(ch.id==="warrior"){
      /* red headband with flowing tails */
      c.strokeStyle="#dc2626"; c.lineWidth=5;
      c.beginPath(); c.arc(headX,headY-3,headR+0.5,Math.PI*1.02,Math.PI*1.98); c.stroke();
      c.strokeStyle="#b91c1c"; c.lineWidth=3.6;
      c.beginPath(); c.moveTo(headX-headR,headY-7);
      c.quadraticCurveTo(headX-headR-11,headY-4+lagY,headX-headR-15,headY+5+lagY*1.6); c.stroke();
      c.beginPath(); c.moveTo(headX-headR+1,headY-3);
      c.quadraticCurveTo(headX-headR-9,headY+2+lagY,headX-headR-11,headY+11+lagY*1.6); c.stroke();
      c.fillStyle="#fbbf24"; c.beginPath(); c.arc(headX+11,headY-11,2.6,0,7); c.fill();
    }
  }
  if(ch.id==="afra" && false){
    /* (no glasses for Afra) */
    c.strokeStyle="#1f2937"; c.lineWidth=2.8;
    c.fillStyle="rgba(191,219,254,.30)";
    c.beginPath(); c.arc(headX+8.5,headY-1.5,8.6,0,7); c.fill(); c.stroke();
    c.beginPath(); c.arc(headX+17.5,headY-1,6.4,0,7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(headX+16.6,headY-3); c.lineTo(headX+11.6,headY-3.4); c.stroke();
    c.beginPath(); c.moveTo(headX-0.1,headY-4); c.lineTo(headX-headR+2,headY-5.5); c.stroke();
    c.strokeStyle="rgba(255,255,255,.85)"; c.lineWidth=2.2;
    c.beginPath(); c.moveTo(headX+3.5,headY+3.5); c.lineTo(headX+9,headY-5); c.stroke();
  }

  } /* end drawn-head fallback */

  /* ---- near leg + arm (in front) ---- */
  if(ch.id==="afra"){
    /* saree skirt: flowing pleated drape + stepping sandals */
    var hemY=duck?-4:-3, flare=air?15:11, sway=Math.sin(phase-0.7)*4;
    var skirtG=grad(c,-18,hipY,20,0,[[0,"#2b8aa8"],[0.5,"#14506e"],[1,"#0c3a52"]]);
    c.fillStyle=skirtG;
    c.beginPath();
    c.moveTo(-12,hipY+2);
    c.quadraticCurveTo(-19-flare+sway,(hipY+hemY)/2,-15-flare+sway,hemY);
    c.quadraticCurveTo(0,hemY+5,16+flare*0.5,hemY-1);
    c.quadraticCurveTo(18,(hipY+hemY)/2,11,hipY+2);
    c.quadraticCurveTo(0,hipY+7,-12,hipY+2);
    c.closePath(); c.fill();
    c.strokeStyle="rgba(125,211,252,.55)"; c.lineWidth=1.8;
    for(var pl=0;pl<4;pl++){
      c.beginPath(); c.moveTo(-8+pl*6,hipY+5);
      c.quadraticCurveTo(-11+pl*7+sway*0.6,(hipY+hemY)/2,-9+pl*8+sway,hemY-1); c.stroke();
    }
    var skFlowers=[[-10,-14],[2,-22],[10,-10],[-4,-30],[7,-34],[-13,-26]];
    for(var sf=0;sf<skFlowers.length;sf++){
      var sfx=skFlowers[sf][0]+sway*0.5, sfy=skFlowers[sf][1];
      c.fillStyle="rgba(125,211,252,.9)";
      for(var sp2=0;sp2<5;sp2++){ var sa3=sp2/5*Math.PI*2;
        c.beginPath(); c.arc(sfx+Math.cos(sa3)*2,sfy+Math.sin(sa3)*2,1.6,0,7); c.fill(); }
      c.fillStyle="#fde68a"; c.beginPath(); c.arc(sfx,sfy,1.4,0,7); c.fill();
    }
    /* sandals stepping under hem */
    function sandal(fx2,fy2){
      c.fillStyle=ch.skin; c.beginPath(); c.ellipse(fx2,fy2-2.5,6.5,3.4,0,0,7); c.fill();
      c.fillStyle="#92400e"; rr(c,fx2-7,fy2-1,15,3,1.5); c.fill();
      c.strokeStyle="#78350f"; c.lineWidth=1.8;
      c.beginPath(); c.moveTo(fx2+4,fy2-5); c.lineTo(fx2+1,fy2-1); c.stroke();
    }
    sandal(swing2*17,-2-Math.max(0,-swing2)*5);
    sandal(swing*18,-2-Math.max(0,swing)*6);
  }else{
    leg(swing,false);
  }
  var hand=arm(swing,false);
  var hx=hand.x, hy=hand.y;

  /* ---- accessories in near hand ---- */
  if(ch.id==="cr"){
    c.save(); c.translate(hx+9,hy-3); c.rotate(-0.16+lag*0.02);
    c.fillStyle=grad(c,-10,-16,10,16,[[0,"#b45309"],[1,"#92400e"]]);
    rr(c,-10,-16,20,32,3); c.fill();                                   /* clipboard board */
    c.fillStyle="#ffffff"; rr(c,-8,-13,16,27,2); c.fill();            /* sheet */
    c.fillStyle="#2563eb"; c.fillRect(-8,-13,16,5);
    c.fillStyle="#f8fafc"; c.font="800 4.6px 'Baloo Da 2',sans-serif"; c.textAlign="center";
    c.fillText("ATTENDANCE",0,-9.2);
    c.strokeStyle="#94a3b8"; c.lineWidth=1.1;
    for(var i=0;i<5;i++){
      c.beginPath(); c.moveTo(-6,-4+i*4.4); c.lineTo(2,-4+i*4.4); c.stroke();
      c.strokeStyle=i<4?"#059669":"#dc2626"; c.lineWidth=1.7;
      c.beginPath();
      if(i<4){ c.moveTo(3.6,-4.6+i*4.4); c.lineTo(5,-3.2+i*4.4); c.lineTo(7.2,-6+i*4.4); }
      else { c.moveTo(3.8,-6+i*4.4); c.lineTo(7,-2.6+i*4.4); c.moveTo(7,-6+i*4.4); c.lineTo(3.8,-2.6+i*4.4); }
      c.stroke(); c.strokeStyle="#94a3b8"; c.lineWidth=1.1;
    }
    c.fillStyle="#cbd5e1"; rr(c,-4.5,-19,9,6,2); c.fill();            /* clip */
    c.fillStyle="#64748b"; c.beginPath(); c.arc(0,-16,1.8,0,7); c.fill();
    c.restore();
  }else if(ch.id==="mursalin"){
    c.save(); c.translate(hx+8,hy-2+lagY*0.5); c.rotate(0.08);
    /* steam */
    c.strokeStyle="rgba(100,116,139,.75)"; c.lineWidth=2; c.lineCap="round";
    var st=Math.sin(phase*1.7)*1.6;
    c.beginPath(); c.moveTo(-3,-13); c.quadraticCurveTo(-6+st,-19,-2,-24); c.stroke();
    c.beginPath(); c.moveTo(4,-13); c.quadraticCurveTo(1+st,-19,5,-24); c.stroke();
    /* glossy cup + saucer */
    c.fillStyle=grad(c,-10,-10,12,10,[[0,"#ffffff"],[0.6,"#f1f5f9"],[1,"#cbd5e1"]]);
    c.beginPath(); c.moveTo(-10,-9); c.lineTo(11,-9); c.quadraticCurveTo(10,6,4,8);
    c.lineTo(-4,8); c.quadraticCurveTo(-9,6,-10,-9); c.closePath(); c.fill();
    c.fillStyle="#92400e"; c.beginPath(); c.ellipse(0.5,-9,10.5,3,0,0,7); c.fill();
    c.fillStyle="#b45309"; c.beginPath(); c.ellipse(0.5,-9.4,8.4,2.2,0,0,7); c.fill();
    c.fillStyle="rgba(255,255,255,.55)"; c.beginPath(); c.ellipse(-2,-9.8,3.4,1,0,0,7); c.fill();
    c.strokeStyle="#e2e8f0"; c.lineWidth=3.2;
    c.beginPath(); c.arc(13,-1,5.4,-1.25,1.25); c.stroke();
    c.fillStyle="#e2e8f0"; c.beginPath(); c.ellipse(0,10.5,13,3,0,0,7); c.fill();
    c.fillStyle="rgba(255,255,255,.8)"; rr(c,-7,-5,4,9,2); c.fill();
    c.restore();
  }else if(ch.id==="warrior"){
    /* rolled report scroll */
    c.save(); c.translate(hx+8,hy-4); c.rotate(0.5+lag*0.03);
    c.fillStyle=grad(c,-6,-18,6,18,[[0,"#fffbeb"],[0.55,"#fef3c7"],[1,"#f59e0b"]]);
    rr(c,-6,-18,12,36,6); c.fill();
    c.fillStyle="#fffbeb"; c.beginPath(); c.ellipse(0,-18,6,3,0,0,7); c.fill();
    c.strokeStyle="#d97706"; c.lineWidth=1.6;
    c.beginPath(); c.ellipse(0,-18,3.4,1.7,0,0,7); c.stroke();
    c.fillStyle="#dc2626"; c.fillRect(-6,-3,12,5.5);
    c.fillStyle="#fbbf24"; c.beginPath(); c.arc(0,-0.2,2.2,0,7); c.fill();
    c.restore();
  }else if(ch.id==="rifat"){
    /* last-night notes clipboard */
    c.save(); c.translate(hx+7,hy-3); c.rotate(-0.12);
    c.fillStyle=grad(c,-7,-13,7,13,[[0,"#334155"],[1,"#0f172a"]]);
    rr(c,-7,-13,14,26,3.5); c.fill();
    c.fillStyle=grad(c,-5,-10,5,10,[[0,"#d1fae5"],[1,"#6ee7b7"]]);
    rr(c,-5,-10.5,10,20,2); c.fill();
    c.fillStyle="#065f46"; c.font="800 4.4px 'Baloo Da 2',sans-serif"; c.textAlign="center";
    c.fillText("NOTES",0,-6);
    c.strokeStyle="rgba(6,95,70,.75)"; c.lineWidth=1.3;
    for(var pi=0;pi<3;pi++){
      c.beginPath(); c.moveTo(-3.4,-2+pi*4.6); c.lineTo(1,-2+pi*4.6); c.stroke();
      c.beginPath(); c.moveTo(2,-2.8+pi*4.6); c.lineTo(3,-1.6+pi*4.6); c.lineTo(4.6,-4+pi*4.6); c.stroke();
    }
    c.fillStyle="rgba(255,255,255,.5)"; rr(c,-4.4,-10,3,17,1.5); c.fill();
    c.restore();
  }else if(ch.id==="afra"){
    /* topper books + calculator peeking */
    c.save(); c.translate(hx+10,hy); c.rotate(0.14+lag*0.02);
    c.fillStyle=grad(c,-5,-15,14,15,[[0,"#3b82f6"],[0.6,"#1d4ed8"],[1,"#1e3a8a"]]);
    rr(c,-5,-15,19,30,3); c.fill();
    c.fillStyle="#ffffff"; rr(c,9.5,-13,4,26,1.5); c.fill();          /* pages */
    c.strokeStyle="rgba(100,116,139,.6)"; c.lineWidth=1;
    for(var pg=0;pg<5;pg++){ c.beginPath(); c.moveTo(10.4,-9+pg*5); c.lineTo(12.8,-9+pg*5); c.stroke(); }
    c.fillStyle="#fbbf24"; c.fillRect(-5,-15,4.5,30);                  /* spine band */
    c.fillStyle="rgba(255,255,255,.35)"; rr(c,-1,-13,4.5,24,2); c.fill();
    c.fillStyle="#ffffff"; c.font="800 9.5px 'Fredoka',sans-serif"; c.textAlign="center";
    c.fillText("4.00",4.6,-1);
    c.font="800 5px 'Baloo Da 2',sans-serif"; c.fillStyle="#bfdbfe";
    c.fillText("CGPA",4.6,6);
    c.fillStyle="#f59e0b";
    c.beginPath(); c.moveTo(4.6,9); c.lineTo(6,12.4); c.lineTo(9.6,12.6); c.lineTo(6.8,14.6);
    c.lineTo(7.8,18); c.lineTo(4.6,16); c.lineTo(1.4,18); c.lineTo(2.4,14.6); c.lineTo(-0.4,12.6);
    c.lineTo(3.2,12.4); c.closePath(); c.fill();
    c.restore();
    /* calculator in far hand */
    c.save(); c.translate(farHand.x+4,farHand.y); c.rotate(-0.3);
    c.fillStyle="#1f2937"; rr(c,-6,-9,12,18,2.5); c.fill();
    c.fillStyle="#a7f3d0"; rr(c,-4,-7,8,4.5,1); c.fill();
    c.fillStyle="#f8fafc";
    for(var cb=0;cb<6;cb++) rr(c,-4+(cb%3)*3.4,-0.5+Math.floor(cb/3)*4.4,2.6,3.2,0.8),c.fill();
    c.restore();
  }
  c.restore();
}

/* ================= Background: layered parallax =================
   Static layers (sky+sun, campus buildings, corridor wall modules,
   floor base) are pre-rendered once to offscreen tiles at the current
   DPR and blitted each frame — identical look, a fraction of the
   per-frame gradient/shape cost that made phones lag. Only clouds,
   floor markings and the vignette stay dynamic. Tiles rebuild on
   resize / quality change / webfont arrival (sign text).          */
var SIGNS=["CANTEEN 🍛","CHA STALL ☕","NOTICE BOARD 📌","CSE LAB 💻","LIBRARY 📚","SEMESTER BREAK →","CLASSROOM 402","VIVA ROOM 😱","CR BHAI DESK 📋","CGPA HELP DESK ⭐"];
function tileCanvas(w,h){
  var c=document.createElement("canvas"), ts=DPR*VIEW;
  c.width=Math.max(1,Math.round(w*ts)); c.height=Math.max(1,Math.round(h*ts));
  var g=c.getContext("2d"); g.setTransform(ts,0,0,ts,0,0);
  return {c:c,g:g,w:w,h:h};
}
function seeded(seed){ var v=seed; return function(){ v=(v*16807)%2147483647; return (v-1)/2147483646; }; }
/* ---- realistic campus painters (pre-rendered into tiles) ---- */
function brickWall(g,x,y,w,h,base,seed){
  var rnd=seeded(seed);
  g.fillStyle=base; g.fillRect(x,y,w,h);
  var bh=9,bw=34,row=0;
  for(var yy=y;yy<y+h;yy+=bh,row++){
    g.fillStyle="rgba(60,26,18,.28)"; g.fillRect(x,yy,w,1.4);
    for(var xx=x+((row%2)*bw/2)-bw;xx<x+w;xx+=bw){
      g.fillStyle="rgba(60,26,18,.22)"; g.fillRect(xx,yy,1.4,bh);
      var v=rnd();
      if(v>0.72){ g.fillStyle=v>0.9?"rgba(255,205,170,.20)":"rgba(70,30,20,.18)";
        g.fillRect(Math.max(x,xx+2),yy+1.6,Math.min(bw-4,x+w-xx-2),bh-3); }
    }
  }
  var sh=g.createLinearGradient(x,y,x+w,y);
  sh.addColorStop(0,"rgba(255,220,180,.16)"); sh.addColorStop(0.55,"rgba(0,0,0,0)");
  sh.addColorStop(1,"rgba(40,16,10,.26)");
  g.fillStyle=sh; g.fillRect(x,y,w,h);
}
function winUnit(g,x,y,w,h,lit,seed){
  var rnd=seeded(seed);
  g.fillStyle="#3a3f45"; g.fillRect(x-3,y-3,w+6,h+6);
  var wg=g.createLinearGradient(x,y,x+w,y+h);
  wg.addColorStop(0,lit?"#ffe9b0":"#9fc6d8"); wg.addColorStop(0.45,lit?"#f7c873":"#4d6b7a");
  wg.addColorStop(1,lit?"#d99a4e":"#26363f");
  g.fillStyle=wg; g.fillRect(x,y,w,h);
  g.fillStyle="rgba(245,240,230,.82)";               /* curtain */
  var cw=w*(0.3+rnd()*0.35); g.fillRect(x,y,cw,h);
  g.fillStyle="rgba(120,110,95,.35)";
  for(var i=1;i<4;i++) g.fillRect(x+cw*i/4,y,1.6,h);
  g.strokeStyle="rgba(20,26,30,.8)"; g.lineWidth=2;
  g.strokeRect(x,y,w,h);
  g.beginPath(); g.moveTo(x+w/2,y); g.lineTo(x+w/2,y+h); g.stroke();
  g.fillStyle="rgba(255,255,255,.4)";
  g.beginPath(); g.moveTo(x+w*0.55,y+h); g.lineTo(x+w*0.8,y); g.lineTo(x+w*0.95,y);
  g.lineTo(x+w*0.7,y+h); g.closePath(); g.fill();
  if(rnd()>0.45){                                     /* AC unit */
    g.fillStyle="#cfd4d6"; g.fillRect(x+w*0.18,y+h+5,w*0.64,13);
    g.fillStyle="#9aa2a6";
    for(var a=0;a<3;a++) g.fillRect(x+w*0.22,y+h+8+a*4,w*0.56,1.8);
    g.fillStyle="rgba(0,0,0,.18)"; g.fillRect(x+w*0.18,y+h+18,w*0.64,3);
  }
}
function campusBuilding(g,x,baseY,w,floors,seed,sign){
  var fh=62,h=floors*fh,top=baseY-h;
  g.fillStyle="rgba(40,30,20,.28)";
  g.beginPath(); g.ellipse(x+w/2,baseY+7,w*0.54,10,0,0,7); g.fill();
  brickWall(g,x,top,w,h,"#9c4c36",seed);
  for(var f=0;f<floors;f++){
    var fy=top+f*fh;
    g.fillStyle="#b9b0a0"; g.fillRect(x,fy,w,9);            /* concrete band */
    g.fillStyle="rgba(255,255,255,.35)"; g.fillRect(x,fy,w,2.5);
    g.fillStyle="rgba(0,0,0,.16)"; g.fillRect(x,fy+7,w,2);
    var n=Math.floor(w/86);
    for(var i=0;i<n;i++){
      winUnit(g,x+26+i*86,fy+18,46,34,((i*7+f*3+seed)%6===0),seed+i*13+f*101);
    }
  }
  g.fillStyle="#5d6b52"; g.fillRect(x-7,top-13,w+14,14);    /* green roof parapet */
  g.fillStyle="#77876a"; g.fillRect(x-7,top-13,w+14,4);
  g.fillStyle="rgba(0,0,0,.22)"; g.fillRect(x-7,top-1,w+14,3);
  /* entrance porch */
  var ex=x+w*0.44;
  g.fillStyle="#6e3524"; g.fillRect(ex,baseY-52,74,52);
  g.fillStyle=grad(g,ex,baseY-52,ex,baseY,[[0,"#7fb6c9"],[1,"#33525e"]]);
  g.fillRect(ex+6,baseY-46,62,46);
  g.fillStyle="#8a8f7d"; g.fillRect(ex-12,baseY-62,98,11);
  g.fillStyle="#a9ae9c"; g.fillRect(ex-12,baseY-62,98,3.5);
  g.fillStyle="#cfc9ba"; g.fillRect(ex-16,baseY-4,106,5);
  if(sign){
    g.font="700 21px 'Fredoka','Baloo Da 2',sans-serif";
    var tw=g.measureText(sign).width+34;
    g.fillStyle="rgba(30,40,34,.92)"; rr(g,x+w/2-tw/2,top-46,tw,30,7); g.fill();
    g.fillStyle="#f5e9c9"; g.textAlign="center"; g.fillText(sign,x+w/2,top-24);
  }
  return top;
}
function treePaint(g,x,baseY,s,seed,palm){
  var rnd=seeded(seed);
  g.fillStyle="rgba(35,45,25,.30)";
  g.beginPath(); g.ellipse(x+16*s,baseY+4,44*s,7*s,0,0,7); g.fill();
  if(palm){
    g.strokeStyle="#7a5c3e"; g.lineWidth=9*s; g.lineCap="round";
    g.beginPath(); g.moveTo(x,baseY);
    g.quadraticCurveTo(x+8*s,baseY-80*s,x+26*s,baseY-138*s); g.stroke();
    g.strokeStyle="rgba(90,64,40,.6)"; g.lineWidth=2*s;
    for(var r=0;r<6;r++){ g.beginPath();
      g.moveTo(x+2*s+r*3.4*s,baseY-18*s-r*20*s);
      g.lineTo(x+11*s+r*3.4*s,baseY-24*s-r*20*s); g.stroke(); }
    for(var f=0;f<9;f++){
      var a=-Math.PI*0.95+f*0.24, len=(74+rnd()*26)*s;
      var tx=x+26*s,ty=baseY-138*s;
      var ex2=tx+Math.cos(a)*len, ey2=ty+Math.sin(a)*len*0.55+30*s;
      g.strokeStyle=f%2?"#3f7d3a":"#54964a"; g.lineWidth=5.5*s;
      g.beginPath(); g.moveTo(tx,ty);
      g.quadraticCurveTo(tx+Math.cos(a)*len*0.55,ty+Math.sin(a)*len*0.5-16*s,ex2,ey2); g.stroke();
    }
    g.fillStyle="#6b4f2a";
    g.beginPath(); g.arc(x+22*s,baseY-132*s,6*s,0,7); g.arc(x+33*s,baseY-130*s,5.4*s,0,7); g.fill();
    return;
  }
  g.fillStyle="#6d4c33";
  g.beginPath(); g.moveTo(x-7*s,baseY); g.quadraticCurveTo(x-3*s,baseY-58*s,x-9*s,baseY-92*s);
  g.lineTo(x+3*s,baseY-96*s); g.quadraticCurveTo(x+6*s,baseY-54*s,x+8*s,baseY); g.closePath(); g.fill();
  g.strokeStyle="#6d4c33"; g.lineWidth=6*s; g.lineCap="round";
  g.beginPath(); g.moveTo(x,baseY-78*s); g.quadraticCurveTo(x-26*s,baseY-104*s,x-42*s,baseY-118*s); g.stroke();
  g.beginPath(); g.moveTo(x,baseY-84*s); g.quadraticCurveTo(x+28*s,baseY-108*s,x+44*s,baseY-116*s); g.stroke();
  var blobs=[[0,-138,54],[-44,-116,40],[44,-118,42],[-18,-158,42],[24,-156,40],[0,-112,46]];
  for(var b=0;b<blobs.length;b++){
    var bx=x+blobs[b][0]*s,by=baseY+blobs[b][1]*s,br=blobs[b][2]*s;
    var cg=g.createRadialGradient(bx-br*0.35,by-br*0.4,br*0.15,bx,by,br);
    cg.addColorStop(0,"#7fb069"); cg.addColorStop(0.55,"#4e7d3f"); cg.addColorStop(1,"#33562c");
    g.fillStyle=cg; g.beginPath(); g.arc(bx,by,br,0,7); g.fill();
  }
  g.fillStyle="rgba(255,240,190,.20)";
  for(var l=0;l<14;l++){ var lx=x+(rnd()-0.5)*120*s, ly=baseY-(105+rnd()*70)*s;
    g.beginPath(); g.ellipse(lx,ly,7*s,3.4*s,rnd()*3,0,7); g.fill(); }
}
function chaDokan(g,x,baseY,seed){
  var rnd=seeded(seed);
  g.fillStyle="rgba(40,32,20,.30)";
  g.beginPath(); g.ellipse(x+95,baseY+6,112,9,0,0,7); g.fill();
  /* bamboo posts */
  g.fillStyle="#b08d57";
  [8,86,172].forEach(function(px){ g.fillRect(x+px,baseY-118,7,118); });
  g.fillStyle="rgba(90,64,32,.55)";
  [8,86,172].forEach(function(px){ for(var i=0;i<5;i++) g.fillRect(x+px,baseY-104+i*24,7,2.4); });
  /* thatch roof */
  var rg=g.createLinearGradient(x,baseY-168,x,baseY-112);
  rg.addColorStop(0,"#c9a35f"); rg.addColorStop(1,"#8a6a38");
  g.fillStyle=rg;
  g.beginPath(); g.moveTo(x-22,baseY-112); g.lineTo(x+42,baseY-166);
  g.lineTo(x+150,baseY-166); g.lineTo(x+208,baseY-112);
  g.quadraticCurveTo(x+93,baseY-98,x-22,baseY-112); g.closePath(); g.fill();
  g.strokeStyle="rgba(96,68,30,.5)"; g.lineWidth=2;
  for(var i=0;i<16;i++){ var sx=x-8+i*13;
    g.beginPath(); g.moveTo(sx+22,baseY-158); g.lineTo(sx,baseY-110); g.stroke(); }
  /* back wall + shelves with jars */
  g.fillStyle="#7c5a38"; g.fillRect(x+14,baseY-112,164,72);
  g.fillStyle="#93703f"; g.fillRect(x+14,baseY-112,164,8);
  for(var sh=0;sh<2;sh++){
    g.fillStyle="#5e4226"; g.fillRect(x+24,baseY-84+sh*30,104,5);
    for(var j=0;j<5;j++){
      g.fillStyle=["#d9e6ea","#f2d492","#c96f4a","#9fc49a","#e8e2d2"][(j+sh)%5];
      rr(g,x+30+j*21,baseY-102+sh*30,14,18,3); g.fill();
      g.fillStyle="rgba(255,255,255,.55)"; g.fillRect(x+32+j*21,baseY-100+sh*30,4,13);
    }
  }
  /* counter, kettle, cups */
  g.fillStyle="#8a653c"; g.fillRect(x+2,baseY-44,188,10);
  g.fillStyle="#6e4f2c"; g.fillRect(x+8,baseY-34,176,34);
  g.fillStyle="rgba(255,255,255,.16)"; g.fillRect(x+8,baseY-34,176,4);
  g.fillStyle="#c8ccd0";
  g.beginPath(); g.ellipse(x+146,baseY-56,17,13,0,0,7); g.fill();
  g.fillStyle="#9aa0a4"; g.fillRect(x+138,baseY-72,16,7);
  g.strokeStyle="#7d8388"; g.lineWidth=4;
  g.beginPath(); g.moveTo(x+160,baseY-60); g.quadraticCurveTo(x+176,baseY-66,x+178,baseY-52); g.stroke();
  g.fillStyle="#f4f1e8";
  for(var cp=0;cp<4;cp++){ rr(g,x+34+cp*24,baseY-56,13,11,2.5); g.fill();
    g.fillStyle="#b06a2c"; g.fillRect(x+36+cp*24,baseY-54,9,3); g.fillStyle="#f4f1e8"; }
  /* bench + sign + string lights */
  g.fillStyle="#7a5a34"; g.fillRect(x+18,baseY-16,150,7);
  g.fillRect(x+26,baseY-9,7,9); g.fillRect(x+152,baseY-9,7,9);
  g.font="700 17px 'Fredoka','Baloo Da 2',sans-serif";
  var tw=g.measureText("CHA DOKAN ☕").width+26;
  g.fillStyle="#274435"; rr(g,x+93-tw/2,baseY-146,tw,27,7); g.fill();
  g.fillStyle="#ffe9b0"; g.textAlign="center"; g.fillText("CHA DOKAN ☕",x+93,baseY-127);
  g.strokeStyle="rgba(60,44,24,.8)"; g.lineWidth=1.8;
  g.beginPath(); g.moveTo(x-14,baseY-108); g.quadraticCurveTo(x+93,baseY-88,x+200,baseY-108); g.stroke();
  for(var bl=0;bl<9;bl++){
    var t2=bl/8, lx=x-14+t2*214, ly=baseY-108+Math.sin(t2*Math.PI)*17+5;
    g.fillStyle=bl%2?"#ffd166":"#ff9e6e";
    g.beginPath(); g.arc(lx,ly,3.6,0,7); g.fill();
    g.fillStyle="rgba(255,209,102,.28)"; g.beginPath(); g.arc(lx,ly,8,0,7); g.fill();
  }
  if(rnd()>0.2){ /* adda student silhouette on bench */
    g.fillStyle="#33404d";
    g.beginPath(); g.arc(x+58,baseY-52,9,0,7); g.fill();
    rr(g,x+49,baseY-44,18,30,7); g.fill();
    g.strokeStyle="#33404d"; g.lineWidth=7; g.lineCap="round";
    g.beginPath(); g.moveTo(x+56,baseY-16); g.lineTo(x+70,baseY-2); g.stroke();
  }
}
function microbus(g,x,baseY,seed){
  g.fillStyle="rgba(30,34,38,.34)";
  g.beginPath(); g.ellipse(x+118,baseY+5,126,9,0,0,7); g.fill();
  var bg2=g.createLinearGradient(x,baseY-104,x,baseY);
  bg2.addColorStop(0,"#fdfdfb"); bg2.addColorStop(0.6,"#e8ecec"); bg2.addColorStop(1,"#c3cbcc");
  g.fillStyle=bg2;
  g.beginPath();
  g.moveTo(x+4,baseY-14); g.lineTo(x+4,baseY-78);
  g.quadraticCurveTo(x+4,baseY-102,x+34,baseY-104);
  g.lineTo(x+168,baseY-104); g.quadraticCurveTo(x+214,baseY-100,x+230,baseY-62);
  g.lineTo(x+236,baseY-30); g.quadraticCurveTo(x+236,baseY-14,x+220,baseY-14);
  g.closePath(); g.fill();
  g.fillStyle="#2e7d5b"; g.fillRect(x+4,baseY-40,232,13);
  g.fillStyle="#f2b33d"; g.fillRect(x+4,baseY-27,232,4);
  var wg=g.createLinearGradient(x,baseY-96,x,baseY-52);
  wg.addColorStop(0,"#bfe0ea"); wg.addColorStop(1,"#41616e");
  g.fillStyle=wg;
  for(var i=0;i<4;i++){ rr(g,x+16+i*44,baseY-94,36,38,5); g.fill(); }
  g.beginPath(); g.moveTo(x+196,baseY-94); g.lineTo(x+216,baseY-90);
  g.lineTo(x+228,baseY-58); g.lineTo(x+196,baseY-56); g.closePath(); g.fill();
  g.fillStyle="rgba(255,255,255,.5)";
  g.beginPath(); g.moveTo(x+30,baseY-56); g.lineTo(x+58,baseY-94); g.lineTo(x+70,baseY-94);
  g.lineTo(x+42,baseY-56); g.closePath(); g.fill();
  g.strokeStyle="rgba(70,80,84,.55)"; g.lineWidth=2;
  g.strokeRect(x+186,baseY-96,40,80);
  g.fillStyle="#ffe9a8"; rr(g,x+224,baseY-46,12,10,3); g.fill();
  [52,192].forEach(function(wx){
    g.fillStyle="#1d2124"; g.beginPath(); g.arc(x+wx,baseY-14,19,0,7); g.fill();
    g.fillStyle="#aeb6ba"; g.beginPath(); g.arc(x+wx,baseY-14,9.5,0,7); g.fill();
    g.fillStyle="#5d666b"; g.beginPath(); g.arc(x+wx,baseY-14,4,0,7); g.fill();
  });
  g.font="700 13px 'Baloo Da 2',sans-serif"; g.fillStyle="#2e7d5b"; g.textAlign="center";
  g.fillText("NUBTK",x+96,baseY-30);
}
function motorcycle(g,x,baseY,color){
  g.fillStyle="rgba(30,34,38,.30)";
  g.beginPath(); g.ellipse(x+52,baseY+3,58,6,0,0,7); g.fill();
  g.strokeStyle="#22262a"; g.lineWidth=6;
  g.beginPath(); g.arc(x+16,baseY-17,17,0,7); g.stroke();
  g.beginPath(); g.arc(x+90,baseY-17,17,0,7); g.stroke();
  g.strokeStyle="#8b9499"; g.lineWidth=2.4;
  for(var s2=0;s2<3;s2++){
    g.beginPath(); g.moveTo(x+16,baseY-17);
    g.lineTo(x+16+Math.cos(s2*2.1)*15,baseY-17+Math.sin(s2*2.1)*15); g.stroke();
    g.beginPath(); g.moveTo(x+90,baseY-17);
    g.lineTo(x+90+Math.cos(s2*2.1+1)*15,baseY-17+Math.sin(s2*2.1+1)*15); g.stroke();
  }
  g.strokeStyle=color; g.lineWidth=8; g.lineCap="round";
  g.beginPath(); g.moveTo(x+16,baseY-17); g.quadraticCurveTo(x+34,baseY-46,x+58,baseY-44);
  g.lineTo(x+84,baseY-52); g.stroke();
  g.fillStyle=color;
  g.beginPath(); g.ellipse(x+62,baseY-50,20,9,-0.15,0,7); g.fill();
  g.fillStyle="#26292d"; rr(g,x+24,baseY-58,38,9,4.5); g.fill();
  g.strokeStyle="#3a3f44"; g.lineWidth=5;
  g.beginPath(); g.moveTo(x+90,baseY-17); g.lineTo(x+82,baseY-62); g.stroke();
  g.beginPath(); g.moveTo(x+82,baseY-62); g.quadraticCurveTo(x+74,baseY-70,x+66,baseY-68); g.stroke();
  g.fillStyle="#ffe9a8"; g.beginPath(); g.arc(x+88,baseY-58,6,0,7); g.fill();
  g.fillStyle="#4a5054"; rr(g,x+42,baseY-36,26,18,4); g.fill();
}
function studentFigure(g,x,baseY,s,shirt,seed){
  var rnd=seeded(seed), ph=rnd()*6;
  g.fillStyle="rgba(35,40,30,.28)";
  g.beginPath(); g.ellipse(x,baseY+3,20*s,4.5*s,0,0,7); g.fill();
  g.strokeStyle="#3c4450"; g.lineWidth=8*s; g.lineCap="round";
  g.beginPath(); g.moveTo(x,baseY-42*s); g.lineTo(x+13*s,baseY-2*s); g.stroke();
  g.beginPath(); g.moveTo(x,baseY-42*s); g.lineTo(x-12*s,baseY-4*s); g.stroke();
  g.fillStyle=shirt; rr(g,x-11*s,baseY-82*s,22*s,44*s,8*s); g.fill();
  g.fillStyle="#2c3138"; rr(g,x-20*s,baseY-80*s,13*s,34*s,6*s); g.fill();
  g.fillStyle="#e2ac7c"; g.beginPath(); g.arc(x+2*s,baseY-92*s,10.5*s,0,7); g.fill();
  g.fillStyle="#1d1712";
  g.beginPath(); g.arc(x+1*s,baseY-96*s,10.5*s,Math.PI*0.95,Math.PI*2.05); g.fill();
  g.strokeStyle=shirt; g.lineWidth=7.5*s;
  g.beginPath(); g.moveTo(x+8*s,baseY-74*s);
  g.quadraticCurveTo(x+20*s,baseY-58*s,x+16*s,baseY-44*s); g.stroke();
}
function buildBgCache(){
  var gy=groundY(), g, t;
  /* warm sky + sun */
  var sky=tileCanvas(W,H); g=sky.g;
  g.fillStyle=grad(g,0,0,0,H,[[0,"#3d9fd8"],[0.38,"#79c4e8"],[0.68,"#c4e4ee"],[0.88,"#f7e3b8"],[1,"#f9d9a0"]]);
  g.fillRect(0,0,W,H);
  var sunG=g.createRadialGradient(W*0.82,66,6,W*0.82,66,190);
  sunG.addColorStop(0,"rgba(255,244,200,.98)"); sunG.addColorStop(0.18,"rgba(255,224,150,.75)");
  sunG.addColorStop(0.55,"rgba(255,205,130,.28)"); sunG.addColorStop(1,"rgba(255,205,130,0)");
  g.fillStyle=sunG; g.fillRect(0,0,W,H*0.75);
  g.fillStyle="#fff6d8"; g.beginPath(); g.arc(W*0.82,66,27,0,7); g.fill();
  g.fillStyle="rgba(255,255,255,.85)"; g.beginPath(); g.arc(W*0.82-8,58,17,0,7); g.fill();
  /* far layer: treeline, pond glint, field, distant blocks */
  var far=tileCanvas(1600,320); g=far.g;
  var rnd=seeded(777);
  g.fillStyle="rgba(120,150,140,.55)";
  g.beginPath(); g.moveTo(0,320);
  for(var hx=0;hx<=1600;hx+=80) g.lineTo(hx,238+Math.sin(hx*0.011)*16+rnd()*10);
  g.lineTo(1600,320); g.closePath(); g.fill();
  for(var i=0;i<26;i++){
    var tx2=i*64+rnd()*30, th=54+rnd()*46;
    g.fillStyle=i%2?"rgba(74,116,72,.75)":"rgba(92,132,80,.75)";
    g.beginPath(); g.arc(tx2,300-th*0.55,th*0.52,0,7);
    g.arc(tx2+th*0.4,306-th*0.4,th*0.4,0,7); g.fill();
    g.fillStyle="rgba(90,70,50,.7)"; g.fillRect(tx2-3,300-th*0.4,6,th*0.4);
  }
  g.fillStyle="rgba(156,96,74,.5)"; g.fillRect(180,196,300,104);   /* distant brick block */
  g.fillStyle="rgba(156,96,74,.42)"; g.fillRect(1120,214,240,86);
  g.fillStyle="rgba(240,235,220,.5)";
  for(var wy=0;wy<3;wy++) for(var wx=0;wx<6;wx++) g.fillRect(204+wx*46,214+wy*30,24,17);
  for(var wy2=0;wy2<2;wy2++) for(var wx2=0;wx2<4;wx2++) g.fillRect(1144+wx2*52,232+wy2*32,26,18);
  g.fillStyle="#7fae5e"; g.fillRect(0,300,1600,20);                  /* far field */
  g.fillStyle="rgba(255,255,255,.16)";
  for(var fs=0;fs<1600;fs+=128) g.fillRect(fs,300,64,20);
  /* mid A: L-shaped red-brick campus building */
  var midA=tileCanvas(1500,380); g=midA.g;
  g.fillStyle="#86b364"; g.fillRect(0,344,1500,36);
  g.fillStyle="rgba(255,255,255,.14)";
  for(var gs=0;gs<1500;gs+=150) g.fillRect(gs,344,75,36);
  campusBuilding(g,70,348,760,3,31,"NUBTK · CSE BUILDING");
  campusBuilding(g,862,352,430,3,97,null);                            /* short wing of the L */
  g.fillStyle="rgba(70,34,22,.35)"; g.fillRect(862,352-186,26,186);   /* L corner shade */
  treePaint(g,44,352,0.95,11,false);
  treePaint(g,856,356,0.8,23,true);
  treePaint(g,1346,354,1.0,37,false);
  treePaint(g,1452,352,0.85,41,true);
  microbus(g,1010,356,5);
  motorcycle(g,300,358,"#b3392e");
  motorcycle(g,428,359,"#27567e");
  studentFigure(g,640,356,0.92,"#7fb0f0",3);
  studentFigure(g,700,358,0.88,"#e8e2d2",9);
  studentFigure(g,1210,357,0.9,"#3f7d6b",14);
  /* mid B: cha dokan, pond, math/field, canteen */
  var midB=tileCanvas(1500,380); g=midB.g;
  g.fillStyle="#86b364"; g.fillRect(0,344,1500,36);
  /* pond */
  var pg=g.createLinearGradient(0,300,0,356);
  pg.addColorStop(0,"#a8d4e2"); pg.addColorStop(0.5,"#6fa8bc"); pg.addColorStop(1,"#4d8296");
  g.fillStyle=pg;
  g.beginPath(); g.ellipse(300,338,292,30,0,0,7); g.fill();
  g.strokeStyle="rgba(255,246,210,.75)"; g.lineWidth=3;
  for(var pr=0;pr<7;pr++){ g.beginPath();
    g.moveTo(90+pr*62,326+(pr%3)*9); g.lineTo(140+pr*62,326+(pr%3)*9); g.stroke(); }
  g.fillStyle="rgba(156,96,74,.45)"; g.fillRect(120,318,300,7);      /* building reflection */
  g.fillStyle="rgba(70,110,66,.55)"; g.fillRect(60,330,480,6);
  treePaint(g,52,348,0.9,53,true);
  treePaint(g,560,352,0.95,59,false);
  chaDokan(g,650,356,71);
  /* math / field with goalpost */
  g.fillStyle="#79a957"; g.fillRect(920,318,520,38);
  g.fillStyle="rgba(255,255,255,.15)";
  for(var ms=0;ms<520;ms+=104) g.fillRect(920+ms,318,52,38);
  g.strokeStyle="rgba(255,255,255,.85)"; g.lineWidth=4;
  g.beginPath(); g.moveTo(1240,318); g.lineTo(1240,262); g.lineTo(1360,262); g.lineTo(1360,318); g.stroke();
  g.strokeStyle="rgba(255,255,255,.4)"; g.lineWidth=1.6;
  for(var net=0;net<6;net++){ g.beginPath(); g.moveTo(1240+net*24,262); g.lineTo(1240+net*24,318); g.stroke(); }
  treePaint(g,1462,354,0.9,67,true);
  motorcycle(g,880,359,"#33383e");
  studentFigure(g,1080,356,0.9,"#d96c4a",21);
  studentFigure(g,1140,358,0.86,"#5b7fb8",27);
  /* notice board */
  g.fillStyle="#5e4a30"; g.fillRect(596,292,7,64); g.fillRect(668,292,7,64);
  g.fillStyle="#8a653c"; rr(g,584,238,104,62,5); g.fill();
  g.fillStyle="#f6efdd"; rr(g,592,246,88,46,3); g.fill();
  g.fillStyle="#c0392b"; g.font="800 14px 'Baloo Da 2',sans-serif"; g.textAlign="center";
  g.fillText("CT EXAM!",636,266);
  g.fillStyle="#54606c"; g.font="700 11px 'Hind Siliguri',sans-serif";
  g.fillText("kalke sokal 9ta",636,282);
  /* courtyard road tile (near layer, full speed) */
  var roadH=H-gy+30;
  var road=tileCanvas(640,roadH); g=road.g;
  var rg2=g.createLinearGradient(0,0,0,roadH);
  rg2.addColorStop(0,"#9d968a"); rg2.addColorStop(0.3,"#8d867b"); rg2.addColorStop(1,"#6f695f");
  g.fillStyle=rg2; g.fillRect(0,0,640,roadH);
  g.fillStyle="#7fae5e"; g.fillRect(0,0,640,13);                      /* grass verge */
  g.fillStyle="#67924a"; g.fillRect(0,10,640,4);
  var rrnd=seeded(4242);
  g.fillStyle="rgba(255,255,255,.20)";
  for(var gl=0;gl<70;gl++) g.fillRect(rrnd()*640,rrnd()*11,2.4,4.5);
  g.fillStyle="#b7b0a2"; g.fillRect(0,14,640,5);                      /* kerb */
  g.fillStyle="rgba(0,0,0,.20)"; g.fillRect(0,19,640,3);
  for(var sp=0;sp<260;sp++){                                          /* concrete speckle */
    g.fillStyle=rrnd()>0.5?"rgba(255,255,255,.10)":"rgba(40,36,30,.13)";
    g.fillRect(rrnd()*640,22+rrnd()*(roadH-24),2.2,2.2);
  }
  g.strokeStyle="rgba(52,48,42,.5)"; g.lineWidth=3;                   /* expansion joints */
  g.beginPath(); g.moveTo(0,22); g.lineTo(0,roadH); g.moveTo(320,22); g.lineTo(320,roadH); g.stroke();
  g.strokeStyle="rgba(52,48,42,.34)"; g.lineWidth=2.4;
  g.beginPath(); g.moveTo(0,roadH*0.58); g.lineTo(640,roadH*0.58); g.stroke();
  g.fillStyle="rgba(46,42,38,.20)";                                   /* tyre tracks */
  g.fillRect(0,roadH*0.66,640,7); g.fillRect(0,roadH*0.66+26,640,7);
  g.fillStyle="rgba(240,230,200,.5)";                                 /* worn centre dashes */
  for(var ds=0;ds<640;ds+=128) g.fillRect(ds+18,roadH*0.80,62,5);
  for(var lf=0;lf<16;lf++){                                           /* fallen leaves */
    g.fillStyle=["#c98a3d","#a8b04e","#b4652f"][lf%3];
    g.save(); g.translate(rrnd()*640,26+rrnd()*(roadH-34)); g.rotate(rrnd()*3);
    g.beginPath(); g.ellipse(0,0,5,2.6,0,0,7); g.fill(); g.restore();
  }
  var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.44,W/2,H/2,Math.max(W,H)*0.8);
  vg.addColorStop(0,"rgba(60,36,10,0)"); vg.addColorStop(1,"rgba(60,36,10,.22)");
  bgCache={sky:sky,far:far,midA:midA,midB:midB,road:road,vignette:vg};
}
if(document.fonts && document.fonts.ready){
  document.fonts.ready.then(function(){ if(bgCache) buildBgCache(); });
}
function blitTile(t,off,baseY){
  var start=Math.floor(off/t.w), shift=off-start*t.w;
  for(var i=-1;i<W/t.w+1;i++){
    var idx=start+i;
    ctx.drawImage(t.c,i*t.w-shift,baseY-t.h,t.w,t.h);
  }
}
function drawBackground(){
  if(!bgCache) buildBgCache();
  var gy=groundY(), i, t;
  t=bgCache.sky; ctx.drawImage(t.c,-110,-110,W+220,H+220);
  /* clouds drifting with the wind */
  var nClouds=quality>=2?6:(quality===1?4:3);
  for(i=0;i<nClouds;i++){
    var cx=((i*340 - bgX*0.07 - runTime*7) % (W+340) + W+340) % (W+340) - 170;
    var cy=36+(i%3)*34, cs=0.8+(i%4)*0.16;
    ctx.fillStyle="rgba(255,244,224,.55)";
    ctx.beginPath(); ctx.ellipse(cx,cy+12*cs,58*cs,16*cs,0,0,7); ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.92)";
    ctx.beginPath(); ctx.arc(cx,cy,24*cs,0,7); ctx.arc(cx+28*cs,cy+6*cs,18*cs,0,7);
    ctx.arc(cx-28*cs,cy+7*cs,17*cs,0,7); ctx.ellipse(cx,cy+10*cs,52*cs,14*cs,0,0,7); ctx.fill();
  }
  /* birds (PC/full quality) */
  if(quality>=2){
    ctx.strokeStyle="rgba(40,60,80,.65)"; ctx.lineWidth=2.2; ctx.lineCap="round";
    for(i=0;i<4;i++){
      var bx=((i*430 - bgX*0.12 - runTime*26) % (W+200) + W+200) % (W+200) - 100;
      var by=64+i*26+Math.sin(runTime*2+i*2)*5, flap=Math.sin(runTime*9+i*1.7)*5;
      ctx.beginPath();
      ctx.moveTo(bx-11,by+flap); ctx.quadraticCurveTo(bx-4,by-4,bx,by);
      ctx.quadraticCurveTo(bx+4,by-4,bx+11,by+flap); ctx.stroke();
    }
  }
  blitTile(bgCache.far,bgX*0.16,gy+16);
  /* mid campus layer: building tile / cha-dokan-pond-field tile alternate */
  var mw=1500, mOff=bgX*0.45, mStart=Math.floor(mOff/mw), mShift=mOff-mStart*mw;
  for(i=-1;i<W/mw+1;i++){
    var mIdx=mStart+i;
    t=((mIdx%2)+2)%2===0?bgCache.midA:bgCache.midB;
    ctx.drawImage(t.c,i*mw-mShift,gy+20-t.h,t.w,t.h);
  }
  /* warm sunlight wash over the scene */
  var wash=ctx.createLinearGradient(0,0,W,H);
  wash.addColorStop(0,"rgba(255,214,150,.10)"); wash.addColorStop(0.6,"rgba(255,190,120,.04)");
  wash.addColorStop(1,"rgba(120,70,30,.08)");
  ctx.fillStyle=wash; ctx.fillRect(0,0,W,gy+20);
  /* courtyard road (full speed) */
  t=bgCache.road;
  var rOff=bgX%t.w;
  for(i=-1;i<W/t.w+1;i++) ctx.drawImage(t.c,i*t.w-rOff,gy-30,t.w,t.h+46);
  /* tree-leaf shadows sweeping the road */
  if(quality>0){
    ctx.fillStyle="rgba(46,64,36,.16)";
    var nSh=quality>=2?5:3;
    for(i=0;i<nSh;i++){
      var shx=((i*390 - bgX*0.92) % (W+420) + W+420) % (W+420) - 210;
      ctx.beginPath(); ctx.ellipse(shx,gy+26+(i%3)*13,120,15,-0.06,0,7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(shx+70,gy+38+(i%2)*16,74,11,-0.06,0,7); ctx.fill();
    }
  }
  if(quality>0){ ctx.fillStyle=bgCache.vignette; ctx.fillRect(0,0,W,H); }
}

/* ================= Obstacles & pickups ================= */
var COURSES=[
  {label:"Data Structure", color:"#7c3aed", reason:"Data Structure-er tree-te atke geso! Halay kamda korlo ki 🌳"},
  {label:"Algorithm",      color:"#dc2626", reason:"Algorithm bujho nai, tai dhora khaiso! Question hard korse re!"},
  {label:"DBMS",           color:"#0369a1", reason:"DBMS query likhte giye dhora! SELECT * FROM palao; kaj kore nai 😅"},
  {label:"Operating System",color:"#0f766e",reason:"OS-er deadlock-e atke geso! Mor jala, ber hobo kemne!"},
  {label:"Discrete Math",  color:"#b45309", reason:"Discrete Math-er proof-e dhora khaiso! Matha ghurtese re!"}
];
var VIVAS=["Viva: Explain this code!","Viva Question! 🎤","Sir: Last class-e ki poraisilam?","Viva: Define recursion!",
  "Sir: Ki koilam, bujhla ni?","Viva: Huni na ni, koio!","Sir: Bass diye dilam, bolo!"];
function spawnObstacle(){
  var flying = runTime>7 && Math.random()<(zenMode?0.20:0.30);
  if(flying){
    obstacles.push({type:"viva", x:W+40, w:150, h:52, label:VIVAS[Math.floor(Math.random()*VIVAS.length)],
      reason:"Halay kamda korlo ki! Sir viva-te bass diye diche, ‘mone porche na’ bollei hobe na!"});
    return;   /* voice fires when the viva approaches (see update) */
  }
  var roll=Math.random();
  if(roll<0.42){
    var c=COURSES[Math.floor(Math.random()*COURSES.length)];
    obstacles.push({type:"course", x:W+40, w:64, h:66+Math.random()*14, label:c.label, color:c.color, reason:c.reason});
  }else if(roll<0.62){
    obstacles.push({type:"assignment", x:W+40, w:72, h:56, label:"Assignment Pahar",
      reason:"Mor jala, assignment-er pahar-e chapa porso! Deadline chilo gotokal 😱"});
    /* voice fires when the assignment approaches (see update) */
  }else if(roll<0.82){
    obstacles.push({type:"labreport", x:W+40, w:62, h:62, label:"Lab Report",
      reason:"Lab report joma dao! Sign chara dhora khaiso, huni na ni 📁"});
  }else{
    obstacles.push({type:"gate", x:W+40, w:58, h:84, label:"Attendance 75%",
      reason:"Attendance short! 75% na hole exam-e bosha jabe na, mor jala 🚪"});
  }
}
function spawnPickup(){
  var roll=Math.random();
  var type = zenMode
    ? (roll<0.30 ? "star" : (roll<0.75 ? "cha" : "notes"))
    : (roll<0.42 ? "star" : (roll<0.74 ? "cha" : "notes"));
  var heights=[46,96,146];
  pickups.push({type:type, x:W+40, yOff:heights[Math.floor(Math.random()*heights.length)], phase:Math.random()*6});
}
var labelWidthCache={};
function labelPill(x,y,text,color){
  ctx.font="700 14.5px 'Fredoka','Baloo Da 2',sans-serif";
  var tw=labelWidthCache[text];
  if(!tw){ tw=ctx.measureText(text).width+20; labelWidthCache[text]=tw; }
  ctx.fillStyle="rgba(15,23,42,.28)"; rr(ctx,x-tw/2,y-10,tw,26,13); ctx.fill();
  ctx.fillStyle=color||"rgba(15,23,42,.9)";
  rr(ctx,x-tw/2,y-13,tw,26,13); ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.35)"; rr(ctx,x-tw/2+4,y-11,tw-8,10,5); ctx.fill();
  ctx.fillStyle="#fff"; ctx.textAlign="center"; ctx.fillText(text,x,y+5.5);
}
function contactShadow(x,gy,w){
  ctx.fillStyle="rgba(15,23,42,.30)";
  ctx.beginPath(); ctx.ellipse(x,gy+7,w,7,0,0,7); ctx.fill();
  ctx.fillStyle="rgba(15,23,42,.18)";
  ctx.beginPath(); ctx.ellipse(x,gy+7,w*1.35,9.5,0,0,7); ctx.fill();
}
/* chunky 3D box: top + side faces */
function box3d(x,top,w,h,color){
  var d=11;
  ctx.fillStyle=shadeOf(color,-0.38);                       /* side */
  ctx.beginPath(); ctx.moveTo(x+w,top); ctx.lineTo(x+w+d,top-d*0.72);
  ctx.lineTo(x+w+d,top+h-d*0.72); ctx.lineTo(x+w,top+h); ctx.closePath(); ctx.fill();
  ctx.fillStyle=shadeOf(color,0.38);                        /* top */
  ctx.beginPath(); ctx.moveTo(x,top); ctx.lineTo(x+d,top-d*0.72);
  ctx.lineTo(x+w+d,top-d*0.72); ctx.lineTo(x+w,top); ctx.closePath(); ctx.fill();
  ctx.fillStyle=grad(ctx,x,top,x+w,top+h,[[0,shadeOf(color,0.22)],[0.55,color],[1,shadeOf(color,-0.22)]]);
  rr(ctx,x,top,w,h,6); ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.30)"; rr(ctx,x+4,top+4,w*0.34,h-9,4); ctx.fill();
}
function drawObstacle(o){
  var gy=groundY();
  if(o.type==="viva"){
    var y=gy-118, bobY=y+Math.sin(runTime*5+o.x*0.02)*4;
    if(quality<2){ ctx.fillStyle="rgba(220,38,38,.20)";
      rr(ctx,o.x+3,bobY+6,o.w,o.h,17); ctx.fill(); }
    ctx.save();
    if(quality>=2){ ctx.shadowColor="rgba(220,38,38,.55)"; ctx.shadowBlur=18; }
    ctx.fillStyle=grad(ctx,o.x,bobY,o.x,bobY+o.h,[[0,"#ffffff"],[1,"#fee2e2"]]);
    rr(ctx,o.x,bobY,o.w,o.h,17); ctx.fill();
    ctx.restore();
    ctx.strokeStyle="#dc2626"; ctx.lineWidth=3.2; rr(ctx,o.x,bobY,o.w,o.h,17); ctx.stroke();
    ctx.fillStyle="#fff1f2";
    ctx.beginPath(); ctx.moveTo(o.x+36,bobY+o.h-3); ctx.lineTo(o.x+22,bobY+o.h+17); ctx.lineTo(o.x+58,bobY+o.h-3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle="#dc2626"; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(o.x+36,bobY+o.h-2); ctx.lineTo(o.x+22,bobY+o.h+17); ctx.lineTo(o.x+58,bobY+o.h-2); ctx.stroke();
    ctx.fillStyle="rgba(255,255,255,.8)"; rr(ctx,o.x+9,bobY+5,o.w-18,13,7); ctx.fill();
    ctx.fillStyle="#991b1b"; ctx.font="700 15.5px 'Fredoka','Baloo Da 2',sans-serif"; ctx.textAlign="center";
    wrapText(o.label,o.x+o.w/2,bobY+23,o.w-16,17);
    /* angry sir mini-face on bubble corner */
    ctx.fillStyle="#f6cfa3"; ctx.beginPath(); ctx.arc(o.x+o.w-4,bobY+2,13,0,7); ctx.fill();
    ctx.strokeStyle="#991b1b"; ctx.lineWidth=2.4; ctx.beginPath(); ctx.arc(o.x+o.w-4,bobY+2,13,0,7); ctx.stroke();
    ctx.fillStyle="#1f2937";
    ctx.beginPath(); ctx.arc(o.x+o.w-8,bobY,1.9,0,7); ctx.arc(o.x+o.w,bobY,1.9,0,7); ctx.fill();
    ctx.strokeStyle="#1f2937"; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.moveTo(o.x+o.w-11,bobY-5); ctx.lineTo(o.x+o.w-5,bobY-3);
    ctx.moveTo(o.x+o.w+3,bobY-5); ctx.lineTo(o.x+o.w-3,bobY-3); ctx.stroke();
    ctx.beginPath(); ctx.arc(o.x+o.w-4,bobY+9,4.4,Math.PI*1.15,Math.PI*1.85); ctx.stroke();
    setBox(o,o.x+8,bobY+4,o.w-16,o.h-2);
    return;
  }
  var top=gy-o.h;
  contactShadow(o.x+o.w/2+5,gy,o.w*0.62);
  if(o.type==="course"){
    box3d(o.x,top,o.w,o.h,o.color);
    /* book pages + spine */
    ctx.fillStyle="#fffbeb"; rr(ctx,o.x+o.w-13,top+5,9,o.h-11,2); ctx.fill();
    ctx.strokeStyle="rgba(100,116,139,.55)"; ctx.lineWidth=1.2;
    for(var pl=0;pl<6;pl++){ ctx.beginPath(); ctx.moveTo(o.x+o.w-11,top+11+pl*(o.h-20)/6); ctx.lineTo(o.x+o.w-5.5,top+11+pl*(o.h-20)/6); ctx.stroke(); }
    ctx.fillStyle="rgba(0,0,0,.28)"; ctx.fillRect(o.x+7,top,4,o.h);
    ctx.fillStyle="#fbbf24"; ctx.fillRect(o.x+7,top+8,4,9); ctx.fillRect(o.x+7,top+o.h-17,4,9);
    ctx.font="24px sans-serif"; ctx.textAlign="center";
    ctx.fillText("📕",o.x+o.w/2-4,top+38);
    ctx.fillStyle="rgba(255,255,255,.92)"; rr(ctx,o.x+15,top+o.h-21,o.w-34,12,3); ctx.fill();
    ctx.fillStyle=o.color; ctx.font="800 8.5px 'Baloo Da 2',sans-serif";
    ctx.fillText("HARD!",o.x+o.w/2-4,top+o.h-12);
    labelPill(o.x+o.w/2,top-19,o.label,o.color);
  }else if(o.type==="assignment"){
    for(var i=0;i<6;i++){
      var py=gy-9-i*9.5, pw=o.w-i*3;
      ctx.save(); ctx.translate(o.x+o.w/2,py); ctx.rotate((i%2?1:-1)*0.045);
      ctx.fillStyle="rgba(15,23,42,.22)"; rr(ctx,-pw/2+2,-6,pw,12,2); ctx.fill();
      ctx.fillStyle=grad(ctx,-pw/2,-8,pw/2,6,[[0,i%2?"#fef3c7":"#ffffff"],[1,i%2?"#fde68a":"#e2e8f0"]]);
      rr(ctx,-pw/2,-8,pw,12.5,2); ctx.fill();
      ctx.strokeStyle="rgba(100,116,139,.5)"; ctx.lineWidth=1.2;
      ctx.beginPath(); ctx.moveTo(-pw/2+7,-2.5); ctx.lineTo(pw/2-16,-2.5);
      ctx.moveTo(-pw/2+7,1.8); ctx.lineTo(pw/2-24,1.8); ctx.stroke();
      ctx.restore();
    }
    /* red deadline stamp */
    ctx.save(); ctx.translate(o.x+o.w/2,top+13); ctx.rotate(-0.14);
    ctx.strokeStyle="#dc2626"; ctx.lineWidth=2.6; rr(ctx,-37,-11,74,22,4); ctx.stroke();
    ctx.fillStyle="rgba(220,38,38,.10)"; rr(ctx,-37,-11,74,22,4); ctx.fill();
    ctx.fillStyle="#dc2626"; ctx.font="700 14.5px 'Fredoka',sans-serif"; ctx.textAlign="center";
    ctx.fillText("DEADLINE!",0,5.5);
    ctx.restore();
    labelPill(o.x+o.w/2,top-19,o.label,"#b45309");
  }else if(o.type==="labreport"){
    var cols=["#dc2626","#2563eb","#059669","#f59e0b"];
    for(var j=0;j<4;j++){
      var fy=gy-17-j*15, fw=o.w-j*5, fx=o.x+j*2.5;
      ctx.fillStyle=shadeOf(cols[j],-0.35);
      ctx.beginPath(); ctx.moveTo(fx+fw,fy); ctx.lineTo(fx+fw+8,fy-6); ctx.lineTo(fx+fw+8,fy+10); ctx.lineTo(fx+fw,fy+16); ctx.closePath(); ctx.fill();
      ctx.fillStyle=shadeOf(cols[j],0.35);
      ctx.beginPath(); ctx.moveTo(fx,fy); ctx.lineTo(fx+8,fy-6); ctx.lineTo(fx+fw+8,fy-6); ctx.lineTo(fx+fw,fy); ctx.closePath(); ctx.fill();
      ctx.fillStyle=grad(ctx,fx,fy,fx,fy+16,[[0,shadeOf(cols[j],0.2)],[1,shadeOf(cols[j],-0.18)]]);
      rr(ctx,fx,fy,fw,16,3); ctx.fill();
      ctx.fillStyle="#ffffff"; rr(ctx,fx+9,fy+4.5,27,7.5,2); ctx.fill();
      ctx.fillStyle=cols[j]; ctx.font="800 6.5px 'Baloo Da 2',sans-serif"; ctx.textAlign="center";
      ctx.fillText("LAB REPORT",fx+22.5,fy+10.4);
      ctx.fillStyle="rgba(255,255,255,.4)"; rr(ctx,fx+3,fy+2,10,12,2); ctx.fill();
    }
    labelPill(o.x+o.w/2,top-19,o.label,"#991b1b");
  }else if(o.type==="gate"){
    /* posts as glossy cylinders */
    [o.x,o.x+o.w-11].forEach(function(px){
      ctx.fillStyle=grad(ctx,px,0,px+11,0,[[0,"#94a3b8"],[0.4,"#475569"],[1,"#1e293b"]]);
      rr(ctx,px,top,11,o.h,4); ctx.fill();
      ctx.fillStyle="rgba(255,255,255,.55)"; rr(ctx,px+2,top+4,3,o.h-9,1.5); ctx.fill();
    });
    for(var k=0;k<4;k++){
      var by=top+9+k*18.5;
      ctx.fillStyle="rgba(15,23,42,.25)"; rr(ctx,o.x+6,by+3,o.w-12,11.5,4); ctx.fill();
      ctx.fillStyle=grad(ctx,0,by,0,by+11.5,[[0,k%2?"#ffffff":"#f87171"],[1,k%2?"#cbd5e1":"#b91c1c"]]);
      rr(ctx,o.x+5,by,o.w-10,11.5,4); ctx.fill();
      ctx.fillStyle="rgba(255,255,255,.5)"; rr(ctx,o.x+8,by+1.5,o.w-16,4,2); ctx.fill();
    }
    /* blinking warning lights */
    var blink=Math.floor(runTime*3.2)%2===0;
    [o.x+5.5,o.x+o.w-5.5].forEach(function(lx){
      if(blink && quality>0){
        var lg=ctx.createRadialGradient(lx,top-5,2,lx,top-5,20);
        lg.addColorStop(0,"rgba(251,191,36,.9)"); lg.addColorStop(1,"rgba(251,191,36,0)");
        ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(lx,top-5,20,0,7); ctx.fill();
      }
      ctx.fillStyle=grad(ctx,lx-7,top-12,lx+7,top+2,[[0,"#fde68a"],[1,"#d97706"]]);
      ctx.beginPath(); ctx.arc(lx,top-5,7.5,0,7); ctx.fill();
      ctx.fillStyle="rgba(255,255,255,.85)"; ctx.beginPath(); ctx.arc(lx-2.4,top-8,2.4,0,7); ctx.fill();
    });
    labelPill(o.x+o.w/2,top-24,o.label,"#334155");
  }
  setBox(o,o.x+5,top+4,o.w-10,o.h-4);
}
function wrapText(text,cx,y,maxW,lh){
  var words=text.split(" "), line="", lines=[];
  for(var i=0;i<words.length;i++){
    var test=line?line+" "+words[i]:words[i];
    if(ctx.measureText(test).width>maxW && line){ lines.push(line); line=words[i]; } else line=test;
  }
  lines.push(line);
  for(var j=0;j<lines.length;j++) ctx.fillText(lines[j],cx,y+j*lh-(lines.length-1)*lh/2);
}
var haloCache={};
function drawPickup(p){
  var gy=groundY(), y=gy-p.yOff+Math.sin(runTime*4+p.phase)*5.5, x=p.x;
  var pulse=1+Math.sin(runTime*5+p.phase)*0.07;
  ctx.save(); ctx.translate(x,y); ctx.scale(pulse,pulse);
  /* halo glow */
  var glowCol=p.type==="star"?"251,191,36":(p.type==="cha"?"251,146,60":"96,165,250");
  var hg=haloCache[p.type];
  if(!hg){
    hg=ctx.createRadialGradient(0,0,4,0,0,34);
    hg.addColorStop(0,"rgba("+glowCol+",.55)"); hg.addColorStop(1,"rgba("+glowCol+",0)");
    haloCache[p.type]=hg;
  }
  ctx.fillStyle=hg; ctx.beginPath(); ctx.arc(0,0,34,0,7); ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.88)"; ctx.beginPath(); ctx.arc(0,0,21.5,0,7); ctx.fill();
  ctx.strokeStyle="rgba("+glowCol+",.9)"; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.arc(0,0,21.5,0,7); ctx.stroke();
  if(p.type==="star"){
    var spin=Math.cos(runTime*4.2+p.phase);
    ctx.scale(Math.max(0.35,Math.abs(spin)),1);
    ctx.fillStyle=grad(ctx,-16,-16,16,16,[[0,"#fde68a"],[0.5,"#f59e0b"],[1,"#b45309"]]);
    ctx.strokeStyle="#92400e"; ctx.lineWidth=2;
    ctx.beginPath();
    for(var i=0;i<10;i++){ var a=-Math.PI/2+i*Math.PI/5, r=i%2?8.5:17.5;
      var px=Math.cos(a)*r, py=Math.sin(a)*r; if(i===0)ctx.moveTo(px,py); else ctx.lineTo(px,py); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle="rgba(255,255,255,.75)";
    ctx.beginPath(); ctx.ellipse(-4.5,-6.5,4.4,2.6,-0.6,0,7); ctx.fill();
    ctx.fillStyle="#78350f";
    ctx.beginPath(); ctx.arc(-2.6,0.5,1.5,0,7); ctx.arc(3.4,0.5,1.5,0,7); ctx.fill();
    ctx.strokeStyle="#78350f"; ctx.lineWidth=1.7;
    ctx.beginPath(); ctx.arc(0.4,2.6,3.6,0.2*Math.PI,0.8*Math.PI); ctx.stroke();
  }else if(p.type==="cha"){
    ctx.strokeStyle="rgba(100,116,139,.85)"; ctx.lineWidth=2.2; ctx.lineCap="round";
    var st=Math.sin(runTime*6+p.phase)*2;
    ctx.beginPath(); ctx.moveTo(-4,-13); ctx.quadraticCurveTo(-7+st,-19,-3,-24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5,-13); ctx.quadraticCurveTo(2+st,-19,6,-24); ctx.stroke();
    ctx.fillStyle=grad(ctx,-13,-9,13,11,[[0,"#ffffff"],[0.6,"#f1f5f9"],[1,"#cbd5e1"]]);
    ctx.beginPath(); ctx.moveTo(-13,-8); ctx.lineTo(13,-8); ctx.quadraticCurveTo(12,8,5,10);
    ctx.lineTo(-5,10); ctx.quadraticCurveTo(-12,8,-13,-8); ctx.closePath(); ctx.fill();
    ctx.fillStyle="#92400e"; ctx.beginPath(); ctx.ellipse(0,-8,13,3.6,0,0,7); ctx.fill();
    ctx.fillStyle="#b45309"; ctx.beginPath(); ctx.ellipse(0,-8.5,10.4,2.7,0,0,7); ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.6)"; ctx.beginPath(); ctx.ellipse(-3,-9.2,4.2,1.2,0,0,7); ctx.fill();
    ctx.strokeStyle="#cbd5e1"; ctx.lineWidth=3.6;
    ctx.beginPath(); ctx.arc(15.5,1,6.4,-1.25,1.25); ctx.stroke();
    ctx.fillStyle="#e2e8f0"; ctx.beginPath(); ctx.ellipse(0,13,15,3.4,0,0,7); ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.85)"; rr(ctx,-9,-4,4.6,10,2.3); ctx.fill();
  }else{ /* notes shield book */
    ctx.fillStyle=grad(ctx,-14,-17,14,17,[[0,"#60a5fa"],[0.55,"#2563eb"],[1,"#1e40af"]]);
    rr(ctx,-14,-17,28,34,4.5); ctx.fill();
    ctx.fillStyle="#ffffff"; rr(ctx,-9.5,-12,19,24,2.5); ctx.fill();
    ctx.strokeStyle="#2563eb"; ctx.lineWidth=2.2; ctx.lineCap="round";
    for(var n=0;n<3;n++){ ctx.beginPath(); ctx.moveTo(-6,-6+n*6.4); ctx.lineTo(6,-6+n*6.4); ctx.stroke(); }
    ctx.fillStyle="rgba(255,255,255,.4)"; rr(ctx,-12,-15,5,30,2.5); ctx.fill();
    ctx.fillStyle="#f59e0b"; ctx.strokeStyle="#b45309"; ctx.lineWidth=1.6;
    ctx.beginPath();
    ctx.moveTo(9,8); ctx.lineTo(16,5.5); ctx.lineTo(16,13); ctx.quadraticCurveTo(16,19,9,22);
    ctx.quadraticCurveTo(2,19,2,13); ctx.lineTo(2,5.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle="#ffffff"; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.moveTo(5.6,12.6); ctx.lineTo(8.2,15.4); ctx.lineTo(12.6,9.6); ctx.stroke();
  }
  /* sparkles */
  ctx.fillStyle="rgba(255,255,255,.95)";
  for(var sp=0;sp<3;sp++){
    var sa=runTime*3+p.phase+sp*2.1, sr=25+Math.sin(runTime*5+sp)*3;
    var sx=Math.cos(sa)*sr, sy=Math.sin(sa)*sr*0.8;
    ctx.save(); ctx.translate(sx,sy); ctx.rotate(sa);
    ctx.beginPath(); ctx.moveTo(0,-4.4); ctx.lineTo(1.3,-1.3); ctx.lineTo(4.4,0); ctx.lineTo(1.3,1.3);
    ctx.lineTo(0,4.4); ctx.lineTo(-1.3,1.3); ctx.lineTo(-4.4,0); ctx.lineTo(-1.3,-1.3);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.restore();
  setBox(p,x-19,y-19,38,38);
}
function drawBoss(){
  if(warnT<=0) return;
  var gy=groundY(), x=42+Math.sin(runTime*9)*6, y=gy-98+Math.abs(Math.sin(runTime*7))*11;
  /* dramatic darkening + red pulse */
  var dg=ctx.createLinearGradient(0,0,W*0.55,0);
  dg.addColorStop(0,"rgba(69,10,10,.42)"); dg.addColorStop(1,"rgba(69,10,10,0)");
  ctx.fillStyle=dg; ctx.fillRect(0,0,W,H);
  contactShadow(x,gy,40);
  ctx.save(); ctx.translate(x,y); ctx.rotate(Math.sin(runTime*7)*0.07);
  if(quality>=2){ ctx.shadowColor="rgba(220,38,38,.65)"; ctx.shadowBlur=22; }
  ctx.fillStyle=grad(ctx,-36,-48,36,48,[[0,"#991b1b"],[1,"#450a0a"]]);
  rr(ctx,-36,-48,72,96,9); ctx.fill();
  ctx.shadowBlur=0;
  ctx.fillStyle=grad(ctx,-28,-40,28,40,[[0,"#fffbeb"],[1,"#fde68a"]]);
  rr(ctx,-28,-40,56,80,6); ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.55)"; rr(ctx,-24,-36,16,70,5); ctx.fill();
  ctx.fillStyle="#dc2626"; ctx.font="700 16px 'Fredoka',sans-serif"; ctx.textAlign="center";
  ctx.fillText("FINAL",0,-17); ctx.fillText("EXAM",0,2);
  ctx.strokeStyle="rgba(100,116,139,.6)"; ctx.lineWidth=1.6;
  for(var i=0;i<3;i++){ ctx.beginPath(); ctx.moveTo(-18,12+i*8); ctx.lineTo(18,12+i*8); ctx.stroke(); }
  ctx.font="23px sans-serif"; ctx.fillText("😤",0,37);
  /* little chasing legs */
  ctx.strokeStyle="#450a0a"; ctx.lineWidth=7; ctx.lineCap="round";
  var ls=Math.sin(runTime*14)*11;
  ctx.beginPath(); ctx.moveTo(-14,47); ctx.lineTo(-14+ls,60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14,47); ctx.lineTo(14-ls,60); ctx.stroke();
  ctx.restore();
  labelPill(x,gy-162,"Final Exam tara kortese!","#991b1b");
}

/* ================= FX ================= */
function trimParticles(){
  var cap=particleCap();
  if(particles.length>cap) particles.splice(0,particles.length-cap);
}
function burst(x,y,color,n){
  n=Math.max(4,Math.round((n||14)*particleScale()));
  for(var i=0;i<n;i++){
    var a=Math.random()*Math.PI*2, sp=60+Math.random()*200;
    particles.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-80,life:.55+Math.random()*.4,t:0,
      color:color,r:2.5+Math.random()*3.8,grav:520,shape:Math.random()<0.35?"star":"dot",rot:Math.random()*6});
  }
}
function confetti(x,y,n){
  n=Math.max(6,Math.round(n*particleScale()));
  var cols=["#f59e0b","#ef4444","#22c55e","#3b82f6","#a855f7","#ec4899"];
  for(var i=0;i<n;i++){
    particles.push({x:x+(Math.random()-.5)*260,y:y-Math.random()*120,
      vx:(Math.random()-.5)*160,vy:-60-Math.random()*160,life:1.4+Math.random(),t:0,
      color:cols[i%cols.length],r:3+Math.random()*3.5,grav:330,shape:"rect",rot:Math.random()*6});
  }
}
function dust(x,y,n){
  n=Math.max(1,Math.round((n||3)*particleScale()));
  for(var i=0;i<n;i++){
    particles.push({x:x+(Math.random()-.5)*12,y:y-1-Math.random()*3,
      vx:-30-Math.random()*50,vy:-8-Math.random()*16,life:.32+Math.random()*.22,t:0,
      color:"rgba(231,229,228,.55)",r:2+Math.random()*2.6,grav:-40,shape:"puff",rot:0});
  }
}
function floater(x,y,text,color){
  floaters.push({x:x,y:y,text:text,color:color||"#fff",t:0});
}
var bannerTimer=null, toastTimer=null;
function showBanner(text,good,ms){
  banner.textContent=text; banner.className="banner show"+(good?" good":"");
  clearTimeout(bannerTimer);
  bannerTimer=setTimeout(function(){ banner.className="banner"; },ms||2100);
}
function showToast(text,ms){
  toast.textContent=text; toast.className="toast show";
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){ toast.className="toast"; },ms||2200);
}

/* ================= Actions ================= */
function jump(){
  if(state!=="playing") return;
  var maxJumps = CHARS[charIdx].id==="mursalin" ? 2 : 1;   /* Mursalin backbencher double jump */
  if(player.y<=0.5){
    player.vy=900; player.jumps=1; player.squash=1.16; sfx("jump");
    dust(playerX(),groundY(),5);
  }else if(player.jumps<maxJumps){
    /* second jump sized to the remaining headroom: full boost low
       down, gentler near the top — apex never leaves the screen */
    var room=Math.max(46, jumpCeiling()-player.y);
    player.vy=Math.min(800, Math.sqrt(2*2250*room));
    player.jumps++; player.squash=1.13;
    sfx("jump"); floater(playerX(),groundY()-player.y-128,"Backbench Double Jump! 🦘","#93c5fd");
    burst(playerX(),groundY()-player.y,"#93c5fd",12);
  }
}
function duck(on){
  if(state!=="playing") return;
  duckHeld=on;
  if(on) duckUntil=performance.now()+1150; /* tap = full PUBG slide; hold = longer */
  if(on && player.y>4) player.vy=Math.min(player.vy,-1250);
  if(on){ sfx("duck"); floater(playerX()+30,groundY()-158,"Slide! ⬇","#93c5fd"); }
}
function usePower(){
  if(state!=="playing") return;
  if(powerCdT>0){ showToast("Power recharge hocche… "+Math.ceil(powerCdT)+"s ⏳",1200); return; }
  var ch=CHARS[charIdx], px=playerX(), py=groundY()-player.y-62;
  powerCdT=ch.cd; player.squash=1.12; missionProgress("power",1);
  sfx(ch.id==="roxy"?"freeze":ch.id==="rifat"?"ghost":ch.id==="shefaul"?"magnet":ch.id==="mursalin"?"slurp":"magnet");
  if(ch.id==="roxy"){
    freezeT=3; showBanner("📋 Roxy CR Bhai: “Sir, ajke class hobe na!”",true,2400);
    floater(px,py-52,"Sob freeze! CR-er order ❄️📋","#93c5fd"); burst(px,py,"#bae6fd",20);
    sayFunny("power",true);
  }else if(ch.id==="shefaul"){
    boostT=4.5; boostMul=1.18; magnetT=4.5; credits+=2; bonus+=20;
    showBanner("💘 Shefaul: “Tumi eka parba na, ami kore dicchi!”",true,2300);
    floater(px,py-66,"Help Boost! Speed + credit magnet 💘⭐","#fbcfe8"); burst(px,py,"#f472b6",20);
    updateHud(); playVoiceLine("shefSkill",true);
  }else if(ch.id==="rifat"){
    boostT=3.5; boostMul=1.38; bonus+=25;
    showBanner("🌙 Rifat Last Night Rush — exam hall-e age!",true,2200);
    floater(px,py-66,"Sesh raater pora, ekhon turbo speed! 🌙⚡","#fdba74"); burst(px,py,"#fb923c",18);
    sayFunny("power",true);
  }else if(ch.id==="mursalin"){
    bonus+=45; burst(px,py,"#fbbf24",18);
    floater(px,py-66,"Cha sip! Backbencher energy full ☕ +CGPA","#fde68a");
    showToast("Mursalin cha kheye fresh! Double Jump ready 🦘");
    sayFunny("power",true);
  }else if(ch.id==="afra"){
    magnetT=5; shield=true;
    floater(px,py-66,"Notes Shield + Credit Magnet ON! 📒⭐","#a5f3fc");
    showBanner("👑 Afra Topper mode — Notes Shield + Magnet!",true,2200);
    burst(px,py,"#22d3ee",20); updateHud();
    sayFunny("power",true);
  }
  updatePowerBtn();
}
function collect(p){
  var px=playerX(), py=groundY()-player.y-62, topper=CHARS[charIdx].id==="afra";
  if(p.type==="star"){
    var gain=topper?2:1;   /* Afra topper: double credit */ credits+=gain; sfx("star"); missionProgress("credits",gain);
    floater(px,py-62,"+"+gain+" Credit ⭐"+(topper?" Topper bonus! 👑":""),"#fde68a"); burst(p.x,p.box.y+19,"#f59e0b",16);
  }else if(p.type==="cha"){
    bonus+=28; sfx("slurp"); missionProgress("cha",1);
    floater(px,py-48,"Cha power! ☕ +CGPA","#fed7aa"); burst(p.x,p.box.y+19,"#fb923c",14);
    playVoiceLine(CHARS[charIdx].id==="shefaul"&&!zenMode?"shefRun3":"cha"); /* cha collect always speaks */
  }else{
    shield=true; sfx("shield"); missionProgress("notes",1);
    floater(px,py-48,"Friend-er Notes! Shield 🛡️","#93c5fd"); burst(p.x,p.box.y+19,"#3b82f6",16);
    showToast("Notes paiso — ekbar dhora khaileo bachba! 📒");
    if(zenMode){ playZenCalmVoice(); }
    else if(CHARS[charIdx].id==="shefaul"){ playVoiceLine("shefRun2"); }
    else sayFunny("notes");
  }
}
function hitObstacle(o){
  if(ghostT>0 || invT>0) return false;
  if(boostT>0 && CHARS[charIdx].id==="rifat") return false; /* Night Rush: ghum chokheo par */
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
  state="over"; stopMusic(); sfx("hit"); shakeT=.5; wakeControls();
  setTimeout(function(){ if(state==="over") playVoiceLine("over",true); },900); player.squash=0.78;
  lastReason = (CHARS[charIdx].id==="rifat" && o.type==="gate")
    ? "Rifat ghum chokhe gate-e dhakka khaise! Sesh raater pora mathay ghure 😱🌙" : o.reason;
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
    menuPhase+=dt*8.4; bgX+=dt*60;
    player.duckT=Math.max(0,player.duckT-dt/0.27); player.duckVel*=0.9;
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
  if(boostT>0){ boostT-=dt; speed*=boostMul; if(boostT<=0) boostMul=1; }
  if(dimT>0) dimT-=dt;
  eventIn-=dt;
  if(eventIn<=0 && freezeT<=0) triggerEvent();
  if(zenMode){
    calmIn-=dt;
    if(calmIn<=0){
      if(playVoiceLine("zen")) calmIn=11+Math.random()*5;
      else calmIn=3.5;   /* cooldown/overlap: try again soon, no silent bubble */
    }
  }else if(CHARS[charIdx].id==="shefaul"){
    shefIn-=dt;   /* Simp Bhai majhe majhe help offer kore 💘 */
    if(shefIn<=0){
      if(playVoiceLine(nextShefRun())) shefIn=17+Math.random()*7;
      else shefIn=4;
    }
  }
  var worldSpeed = freezeT>0 ? 0 : speed;
  if(freezeT>0) freezeT-=dt;
  if(ghostT>0) ghostT-=dt;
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
    var ceil=jumpCeiling();
    if(player.y>ceil){ player.y=ceil; if(player.vy>0) player.vy=0; } /* soft ceiling */
    if(player.y<=0){
      player.y=0; player.vy=0; player.jumps=0;
      player.squash=ducking?0.95:0.84; /* duck landing: fold, don't squash */
      dust(playerX(),groundY(),7);
    }
  }
  /* Smooth duck: ~150ms fold down, ~270ms recovery, eased in draw.
     duckVel feeds cloth/hair lag so the transition feels physical. */
  var duckTarget=(ducking && player.y<=0.5)?1:0;
  var duckRate=duckTarget>player.duckT?1/0.18:1/0.46; /* PUBG slide: quick drop, smooth rise back into the run */
  var prevDuckT=player.duckT;
  if(player.duckT<duckTarget) player.duckT=Math.min(duckTarget,player.duckT+dt*duckRate);
  else if(player.duckT>duckTarget) player.duckT=Math.max(duckTarget,player.duckT-dt*duckRate);
  player.duckVel+=(((player.duckT-prevDuckT)/Math.max(dt,0.001))-player.duckVel)*Math.min(1,dt*14);
  var prevPhase=player.phase;
  /* air pose blends in/out smoothly; stride rate follows speed but
     stays readable (full leg pass, not a blur), slower in the air */
  var airTarget=player.y>2?1:0;
  player.airT+=Math.max(-dt*6,Math.min(dt*7,airTarget-player.airT));
  var strideRate=Math.max(7.6,Math.min(12.4,speed/44));
  player.phase+=dt*(strideRate*(1-player.duckT*0.82)+player.duckT*1.1)
                 *(1-player.airT*0.55); /* legs glide in slide, stride on recovery */
  if(player.y<=0.5 && worldSpeed>0){
    var stepA=Math.floor(prevPhase/Math.PI), stepB=Math.floor(player.phase/Math.PI);
    if(stepB>stepA) dust(playerX()+(stepB%2?26:-18),groundY(),quality>=2?5:3); /* foot plants */
  }
  leafIn-=dt;
  if(leafIn<=0 && quality>0){
    leafIn=quality>=2?0.34:0.7;
    particles.push({x:W+24,y:40+Math.random()*(gy0()-90),vx:-(worldSpeed*0.55+90+Math.random()*70),
      vy:16+Math.random()*26,life:2.6+Math.random()*1.6,t:0,r:4+Math.random()*3.4,
      color:Math.random()<0.6?"#7fae4e":"#c98a3d",grav:-14,shape:"leaf",rot:Math.random()*6});
  }

  /* running dust puffs; low slide dust while ducking */
  dustIn-=dt;
  if(player.y<=0.5 && worldSpeed>0 && dustIn<=0){
    if(player.duckT>0.4){ dust(playerX()-38,groundY(),quality>=2?5:3); dust(playerX()+30,groundY(),2); dustIn=0.05; }
    else if(player.duckT<0.4){ dust(playerX()-14,groundY(),1);
      dustIn=quality>=2?0.16:(quality===1?0.22:0.3); }
  }
  /* no ghost trail: afterimages read as extra heads/arms */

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
  /* hitbox follows the eased duck pose (fair in + out, no snap) */
  var de2=player.duckT*player.duckT*(3-2*player.duckT);
  pBox.h=98-52*de2; pBox.w=38+20*de2; /* slide: long + low, both legs forward */
  pBox.x=px-17-4*de2; pBox.y=gy-player.y-pBox.h-2;
  for(var i=obstacles.length-1;i>=0;i--){
    var o=obstacles[i]; o.x-=worldSpeed*dt;
    if(o.x<-190){ obstacles.splice(i,1); bonus+=6;
      if(cgpa()<2.35) playVoiceLine("low");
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
        floater(px,gy-player.y-122,"Viva slide! 🎤 Matha nichu, bachso!","#fda4af");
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
    if(magnetT>0){   /* Afra / Shefaul magnet: credit, cha, notes sob tane */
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
    if(p.shape==="puff"){ p.r+=dt*7; p.vx*=0.92; }
    if(p.shape==="leaf"){ p.y+=Math.sin(runTime*7+p.rot*3)*46*dt; }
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
  if(!REDUCED_MOTION){
    if(state==="playing" && freezeT<=0){
      if(VIEW>1.02)
        zoomTarget=1+Math.max(0,Math.min(1,(speed-340)/420))*0.05+Math.sin(runTime*2.2)*0.006;
      /* camera follow: pull back smoothly while airborne so the
         double-jump apex + landing spot stay framed together */
      if(player.y>80) zoomTarget*=1-Math.min(0.10,(player.y-80)/2400);
    }else if((state==="menu"||state==="over") && VIEW>1.02)
      zoomTarget=1.016+Math.sin(now/2400)*0.009;
  }
  camZoom+=(zoomTarget-camZoom)*(zoomTarget<camZoom?0.085:0.045);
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
  /* player contact shadow (shrinks with height, stretches in duck) */
  var shScale=Math.max(0.35,1-player.y/260);
  var shDuck=state==="playing"?player.duckT:0;
  ctx.fillStyle="rgba(15,23,42,"+(0.30*shScale+0.06+shDuck*0.05)+")";
  ctx.beginPath();
  ctx.ellipse(px+shDuck*16,gy+8,(46+shDuck*34)*shScale,8.5*shScale,0,0,7); ctx.fill();
  if(shield && state==="playing"){
    var bub=(CHARS[charIdx].sprite?78:56)-player.duckT*14+Math.sin(runTime*5)*3;
    var bubY=gy-player.y-((CHARS[charIdx].sprite?72:50)-player.duckT*24);
    ctx.strokeStyle="rgba(59,130,246,.9)"; ctx.lineWidth=3;
    ctx.fillStyle="rgba(147,197,253,.16)";
    ctx.beginPath(); ctx.arc(px+player.duckT*8,bubY,bub,0,7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle="rgba(255,255,255,.85)"; ctx.lineWidth=3.4; ctx.lineCap="round";
    ctx.beginPath(); ctx.arc(px+player.duckT*8,bubY,bub-6,Math.PI*1.12,Math.PI*1.5); ctx.stroke();
  }
  var ducking=isDucking(now) && state==="playing";
  var phase = state==="playing" ? player.phase : menuPhase;
  var alpha = ghostT>0 ? 0.40 : (invT>0 && Math.floor(now/90)%2 ? 0.45 : 1);
  var runSquash=player.squash;
  if(state==="playing"){
    if(player.y<=0.5) runSquash*=1+Math.sin(phase*2)*0.010*(1-player.duckT); /* soft run bounce; cloth never jolts */
    else runSquash*=1+Math.max(-0.05,Math.min(0.09,player.vy/9000)); /* air stretch */
  }
  drawCharacter(ctx,px,gy-player.y,Math.max(92,Math.min(107,H*0.146)),CHARS[charIdx],phase,ducking,player.y>2,alpha,
    {squash:runSquash,vy:player.vy,duckT:player.duckT,duckVel:player.duckVel,airT:player.airT,
     wind:state==="playing"?Math.min(1.15,0.25+speed/620):0.45});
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
    }else if(p.shape==="leaf"){
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot);
      ctx.beginPath(); ctx.ellipse(0,0,p.r,p.r*0.48,0,0,7); ctx.fill();
      ctx.strokeStyle="rgba(60,80,30,.6)"; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(-p.r,0); ctx.lineTo(p.r,0); ctx.stroke();
      ctx.restore();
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
    var fw=ctx.measureText(f.text).width*fscale/2+8;
    var fx=Math.max(fw,Math.min(W-fw,f.x)); /* never clip at screen edge */
    ctx.save(); ctx.translate(fx,f.y); ctx.scale(fscale,fscale);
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
var powerBtnEl=$("btnPower"), powerHintEl=$("powerHint"), powerLabelEl=$("powerLabel"), lastPowerKey="";
function updatePowerBtn(){
  var ch=CHARS[charIdx];
  var pct=powerCdT>0?Math.min(100,powerCdT/ch.cd*100):0;
  var key=charIdx+"|"+Math.ceil(powerCdT)+"|"+Math.round(pct/2)+"|"+state;
  if(key===lastPowerKey) return; lastPowerKey=key;
  powerLabelEl.textContent= powerCdT>0 ? Math.ceil(powerCdT) : "⚡";
  powerHintEl.textContent=ch.skill||"Skill";
  powerBtnEl.title=ch.name+" — "+ch.desc+" (E)";
  powerBtnEl.style.setProperty("--cd",pct.toFixed(1));
  powerBtnEl.classList.toggle("ready",powerCdT<=0 && state==="playing");
  powerBtnEl.classList.toggle("show",state==="playing");
}

/* ================= Character select: animated 3D previews ================= */
var previews=[];
function buildChars(){
  var box=$("chars"); box.innerHTML=""; previews=[];
  CHARS.forEach(function(ch,i){
    var b=document.createElement("button");
    b.type="button"; b.className="char"+(i===charIdx?" sel":"");
    b.style.setProperty("--acc",ch.accent||"#f97316");
    b.setAttribute("aria-label",ch.name+" "+(ch.role||"")+", skill "+ch.skill+" — "+ch.desc+". Select koro");
    var badge=document.createElement("span"); badge.className="badge"; badge.textContent="⭐";
    var cv=document.createElement("canvas"); cv.width=320; cv.height=400; /* 2x portrait photo card */
    cv.style.width="128px"; cv.style.height="160px";
    var role=document.createElement("div"); role.className="role"; role.textContent=ch.role||"";
    var nm=document.createElement("div"); nm.className="nm"; nm.textContent=ch.name;
    var pw=document.createElement("div"); pw.className="pw";
    var pwSkill=document.createElement("b"); pwSkill.textContent="⚡ "+ch.skill;
    var pwDesc=document.createElement("span"); pwDesc.textContent=" — "+ch.desc;
    pw.appendChild(pwSkill); pw.appendChild(pwDesc);
    b.appendChild(badge); b.appendChild(cv); b.appendChild(role); b.appendChild(nm); b.appendChild(pw);
    b.addEventListener("click",function(){
      charIdx=i; var selEv=zenMode?"zen":(ch.id==="shefaul"?"shefSelect":"start");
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
    c.clearRect(0,0,160,200);
    /* photo-card backdrop: campus sky, sun glow, ground */
    c.save();
    rr(c,3,3,154,194,16); c.clip();
    var sky=c.createLinearGradient(0,0,0,200);
    if(sel){ sky.addColorStop(0,"#fde68a"); sky.addColorStop(.55,"#fda4af"); sky.addColorStop(1,"#fb923c"); }
    else{ sky.addColorStop(0,"#bae6fd"); sky.addColorStop(.6,"#7dd3fc"); sky.addColorStop(1,"#38bdf8"); }
    c.fillStyle=sky; c.fillRect(0,0,160,200);
    var sun=c.createRadialGradient(128,34,4,128,34,58);
    sun.addColorStop(0,"rgba(255,255,255,.95)"); sun.addColorStop(1,"rgba(255,255,255,0)");
    c.fillStyle=sun; c.fillRect(0,0,160,110);
    /* distant red-brick campus silhouette */
    c.fillStyle=sel?"rgba(154,52,18,.34)":"rgba(30,64,175,.26)";
    c.fillRect(0,118,52,52); c.fillRect(112,108,48,62); c.fillRect(44,132,72,38);
    c.fillStyle="rgba(255,255,255,.5)";
    for(var wy=0;wy<3;wy++) for(var wx=0;wx<4;wx++) c.fillRect(8+wx*12,126+wy*14,6,8);
    for(var wy2=0;wy2<3;wy2++) for(var wx2=0;wx2<3;wx2++) c.fillRect(120+wx2*13,118+wy2*15,6,8);
    /* ground */
    var gnd=c.createLinearGradient(0,164,0,200);
    gnd.addColorStop(0,sel?"#b45309":"#15803d"); gnd.addColorStop(1,sel?"#78350f":"#14532d");
    c.fillStyle=gnd; c.fillRect(0,166,160,34);
    c.fillStyle="rgba(255,255,255,.28)"; c.fillRect(0,166,160,3);
    /* Hero trio card face = the approved model character RUNNING:
       the v6 frame animation (same face/outfit/hair) does the
       Temple-Run cycle + PUBG slide demo in the card. */
    var framesReady=pv.ch.frames && imgReady(FRAME_IMGS[pv.ch.id]);
    var spriteOk=framesReady || (pv.ch.sprite && imgReady(SPRITE_IMGS[pv.ch.id]));
    if(!spriteOk){
      c.fillStyle="rgba(15,23,42,.75)";
      c.font="800 13px 'Baloo Da 2',sans-serif"; c.textAlign="center";
      c.fillText(pv.ch.name+" asche"+".".repeat(1+Math.floor(t*2)%3),80,104);
      c.restore();
      c.strokeStyle=pv.ch.accent||"rgba(255,255,255,.85)";
      c.lineWidth=2.2; rr(c,3,3,154,194,16); c.stroke();
      continue;
    }
    /* live frame run cycle in the card (legs/arms/cloth moving);
       the selected character demos the smooth duck every few seconds */
    var runPhase=t*(sel?8.6:7.6)+i*1.7;
    var duckDemo=0;
    if(sel){
      var cyc=t%3.8;
      if(cyc>2.3&&cyc<3.5){
        var u=(cyc-2.3)/1.2;
        duckDemo=u<0.22?u/0.22:(u>0.72?(1-u)/0.28:1);
        duckDemo=Math.max(0,Math.min(1,duckDemo));
      }
    }
    var bounce=Math.abs(Math.cos(runPhase))*(sel?4:2.5)*(1-duckDemo*0.7);
    /* contact shadow, stretches while ducking */
    c.fillStyle="rgba(15,23,42,.32)";
    c.beginPath(); c.ellipse(80+duckDemo*7,186,38-bounce*1.4+duckDemo*13,6.5,0,0,7); c.fill();
    drawCharacter(c,80-duckDemo*10,188,sel?86:80,pv.ch,runPhase,duckDemo>0.5,false,1,
      {squash:1,idle:true,duckT:duckDemo,wind:sel?0.85:0.55,spriteH:sel?150:141});
    if(sel){
      c.fillStyle="rgba(255,255,255,.95)";
      for(var s2=0;s2<4;s2++){
        var sa=t*2.4+s2*1.57, sx=80+Math.cos(sa)*64, sy=88+Math.sin(sa)*72;
        c.save(); c.translate(sx,sy); c.rotate(sa);
        c.beginPath(); c.moveTo(0,-6); c.lineTo(1.8,-1.8); c.lineTo(6,0); c.lineTo(1.8,1.8);
        c.lineTo(0,6); c.lineTo(-1.8,1.8); c.lineTo(-6,0); c.lineTo(-1.8,-1.8);
        c.closePath(); c.fill(); c.restore();
      }
    }
    c.restore();
    c.strokeStyle=sel?"#f97316":(pv.ch.accent||"rgba(255,255,255,.85)");
    c.lineWidth=sel?3.6:2.2; rr(c,3,3,154,194,16); c.stroke();
  }
}

/* ================= Flow ================= */
var startCount=0;
function startGame(){
  primeAudio(zenMode?"zen":"start",true); stopVoice();
  startCount++;
  reset(); state="playing"; wakeControls();
  $("btnPause").textContent="⏸ Pause";
  $("menu").hidden=true; $("over").hidden=true; $("pauseOv").hidden=true;
  lastHud=""; updateHud(); updatePowerBtn();
  showBanner(zenMode?"🍵 Zen Mode — nishash naw, cha khaw":
    "🏃 "+CHARS[charIdx].name+" dour shuru, halay!",true,1700);
  showToast(zenMode?"Morte hobe na — aste dourao, cha nao, relax 🍵":CHARS[charIdx].desc,2600);
  sfx("whistle"); startMusic();
  /* start line immediately, inside the DOUR DAO gesture, every run */
  playVoiceLine(zenMode?"zen":(CHARS[charIdx].id==="shefaul"?"shefSelect":"start"),true);
  burst(playerX(),groundY()-70,"#f59e0b",18);
}
function toMenu(){
  stopMusic(); stopVoice();
  saveBestIfNeeded(); storageSet();
  reset(); state="menu"; wakeControls();
  renderBest(); renderMissions();
  $("menu").hidden=false; $("over").hidden=true; $("pauseOv").hidden=true;
  lastHud=""; updateHud(); updatePowerBtn();
}
function togglePause(){
  if(state==="playing"){
    state="paused"; stopMusic(); stopVoice(); wakeControls();
    $("pauseOv").hidden=false; $("btnPause").textContent="▶ Resume";
  }else if(state==="paused"){
    state="playing"; wakeControls(); $("pauseOv").hidden=true; $("btnPause").textContent="⏸ Pause";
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
  else showToast("Age START chap diye khela shuru koro! ▶🏃");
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
/* pointerdown for instant response + click fallback (keyboard /
   synthetic taps), deduped so one tap never double-fires */
var lastCtlAt={};
function ctlOnce(name){ var n=performance.now();
  if(n-(lastCtlAt[name]||0)<380) return false; lastCtlAt[name]=n; return true; }
/* No Jump/Slide buttons: tap = jump, swipe down = slide (below),
   keyboard Space/W + Down/S. Only the round skill button remains. */
function pressPower(e){ if(e) e.preventDefault(); if(ctlOnce("power")) usePower(); }
$("btnPower").addEventListener("pointerdown",pressPower);
$("btnPower").addEventListener("click",pressPower);

/* HUD + outer dock: auto-fade to low opacity when idle (menu and
   playing), any pointer/key wakes them, toggle/H hides them fully.
   Faded buttons still work — the tap that wakes them also acts. */
var dockIdleTimer=null, dockLastWake=0;
function wakeControls(){
  document.body.classList.remove("ctl-idle");
  if(dockIdleTimer) clearTimeout(dockIdleTimer);
  if(!document.body.classList.contains("ctl-hidden")){
    dockIdleTimer=setTimeout(function(){
      document.body.classList.add("ctl-idle");
    },3500);
  }
}
function setDockHidden(hidden,announce){
  document.body.classList.toggle("ctl-hidden",hidden);
  document.body.classList.remove("ctl-idle");
  if(announce) showToast(hidden
    ?"HUD hide 🙈 — H chaple firbe"
    :"HUD firlo 🎮 — na chaple nijei fade hobe",2200);
  if(!hidden) wakeControls();
}
document.addEventListener("pointermove",function(){
  var now=performance.now();
  if(now-dockLastWake<300) return;
  dockLastWake=now; wakeControls();
},{passive:true});
document.addEventListener("pointerdown",wakeControls,{passive:true});
document.addEventListener("touchstart",wakeControls,{passive:true});

var touchStart=null, tapTimer=null;
function cancelTap(){ if(tapTimer){ clearTimeout(tapTimer); tapTimer=null; } }
canvas.addEventListener("pointerdown",function(e){
  touchStart={x:e.clientX,y:e.clientY,t:performance.now(),done:false};
  if(state!=="playing") return;
  /* tiny gesture window: a swipe-down starting now becomes a slide
     instead of a jump-then-slide; a plain tap jumps on release or
     after 110ms, whichever comes first */
  cancelTap();
  tapTimer=setTimeout(function(){
    tapTimer=null;
    if(touchStart && !touchStart.done && state==="playing"){ touchStart.done=true; jump(); }
  },110);
});
canvas.addEventListener("pointermove",function(e){
  if(!touchStart || touchStart.done || state!=="playing") return;
  var dy=e.clientY-touchStart.y;
  if(dy>34){ touchStart.done=true; cancelTap(); duckUntil=performance.now()+420; duck(true); }
  else if(dy<-34){ touchStart.done=true; cancelTap(); jump(); }
},{passive:true});
canvas.addEventListener("pointerup",function(){
  cancelTap();
  if(touchStart && !touchStart.done && state==="playing") jump(); /* tap */
  touchStart=null; duckHeld=false;
},{passive:true});
canvas.addEventListener("pointercancel",function(){ cancelTap(); touchStart=null; duckHeld=false; },{passive:true});

document.addEventListener("keydown",function(e){
  wakeControls();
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
  else if((k==="h"||k==="H") && !/INPUT|TEXTAREA/.test((e.target&&e.target.tagName)||"")){
    setDockHidden(!document.body.classList.contains("ctl-hidden"),true);
  }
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
var fpsAcc=0, fpsN=0, goodStreak=0, badStreak=0, lastQualityChange=performance.now()+1150;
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
  update(dt,now); updatePowerBtn();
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
updateHud(); updatePowerBtn(); wakeControls();
requestAnimationFrame(function(now){ resize(); lastT=now; requestAnimationFrame(loop); });

/* ================= Loading scene =================
   PUBG / Free Fire style cover splash on entry: full-screen cover
   art, angled loading bar + percentage + funny Banglish tip for
   ~2.6s, then fades into the menu. Tap / click / any key skips
   (the skip gesture is swallowed so it never starts the game). */
(function(){
  var el=$("loading"); if(!el) return;
  var fill=$("loadingFill"), pctEl=$("loadingPct"),
      statusEl=$("loadingStatus"), tipEl=$("loadingTip");
  var TIPS=[
    "💡 Tip: Viva dekhle slide maro, Assignment dekhle jump!",
    "💡 Tip: Cha ☕ khele speed barbe — mama, arekta cha!",
    "💡 Tip: Shefaul select korle apura safe, tumi-o safe 😄",
    "💡 Tip: Mursalin double jump pare — backbench power!",
    "💡 Tip: Notes 📒 nile CGPA nijei laf diye uthbe!",
    "💡 Tip: Attendance 75% er niche gele sir dhore felbe!",
    "💡 Tip: Roxy CR Bhai skill chaple sob obstacle freeze ❄️",
    "💡 Tip: Rifat rat jege pore, tai Last Night Rush speed beshi 🌙"
  ];
  tipEl.textContent=TIPS[Math.floor(Math.random()*TIPS.length)];
  var STAGES=[
    [0,"Campus sajano hocche… 🏫"],
    [24,"Cha dokane cha bosano hocche… ☕"],
    [48,"Assignment gula lukano hocche… 📚"],
    [70,"Viva sir ke ghum parani hocche… 🤫"],
    [88,"CGPA polish kora hocche… ✨"],
    [100,"Ready! Dour dao, halay! 🏃"]
  ];
  var reduced=window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DURATION=reduced?1400:2600, HOLD=240;
  var startAt=performance.now(), finished=false, rafId=0, stageIdx=-1;
  function setPct(p){
    var shown=Math.min(100,Math.floor(p));
    fill.style.width=p+"%";
    pctEl.textContent=shown+"%";
    var idx=0;
    for(var i=0;i<STAGES.length;i++){ if(p>=STAGES[i][0]) idx=i; }
    if(idx!==stageIdx){ stageIdx=idx; statusEl.textContent=STAGES[idx][1]; }
  }
  function finish(){
    if(finished) return; finished=true;
    cancelAnimationFrame(rafId);
    setPct(100);
    setTimeout(function(){
      el.classList.add("done");
      el.setAttribute("aria-hidden","true");
      setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); },600);
    },HOLD);
  }
  function tick(now){
    if(finished) return;
    var t=Math.min(1,(now-startAt)/DURATION);
    /* fast start, slow tail — like a real game loading bar */
    setPct(100*(1-Math.pow(1-t,1.65)));
    if(t>=1){ finish(); return; }
    rafId=requestAnimationFrame(tick);
  }
  setPct(0);
  rafId=requestAnimationFrame(tick);
  el.addEventListener("pointerdown",function(e){
    e.preventDefault(); e.stopPropagation(); finish();
  });
  window.addEventListener("keydown",function(e){
    if(finished || !document.body.contains(el)) return;
    e.preventDefault(); e.stopPropagation(); finish();
  },true);
})();
