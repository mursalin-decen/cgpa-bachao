/* CGPA Bachao! — audio engine: SFX, BGM, cute voice queue. Made by Mr. Stranger */
"use strict";
/* ================= Audio: WebAudio music + cartoon SFX + voice =================
   Starts only after first user tap/click. Voice/BGM files in audio/. */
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
   Voice: "Binod - Energetic Bengali Social Media" (light/cute pack v2,
   replaces the old deep voice). Clips live as real files in audio/ and
   are fetched + decoded to WebAudio buffers (HTMLAudio fallback).
   WebAudio cartoon SFX stay; WebAudio music is only a fallback.      */
var AUDIO_ASSETS={
  bgm:"audio/bgm.mp3",
  voice:{
    start:"audio/voice-start.mp3",
    low:"audio/voice-cg-low.mp3",
    viva:"audio/voice-viva-bass.mp3",
    hard:"audio/voice-question-hard.mp3",
    warn:"audio/voice-final-exam.mp3",
    cha:"audio/voice-cha-turbo.mp3",
    proxy:"audio/voice-proxy.mp3",
    assignment:"audio/voice-assignment.mp3",
    palao:"audio/voice-noakhali-palao.mp3",
    sirAbsent:"audio/voice-sir-absent.mp3",
    zen:"audio/voice-zen-relax.mp3",
    over:"audio/voice-gameover.mp3"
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
  over:"Ahare, CGPA shesh!"
};
/* character-wise voice feel: slight pitch-up per runner, always cute/light
   (preservesPitch=false, so rate>1 raises pitch; never pitch down/deep) */
var CHAR_VOICE_RATE={ cr:1.00, bencher:1.04, warrior:1.08, proxy:1.16, pagla:1.12 };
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
var VOICE_PRIORITY={ over:100, start:95, assignment:90, warn:86, palao:84,
  viva:82, hard:80, sirAbsent:72, proxy:68, low:62, cha:54, zen:44 };
var VOICE_GAIN={ start:1.05, low:1.55, viva:1.32, hard:1.50, warn:1.05,
  cha:1.25, proxy:1.05, assignment:1.08, palao:1.18, sirAbsent:1.20,
  zen:1.75, over:1.40 };
/* same line will not repeat inside this window (bubble also stays away,
   so a repeat is never shown as silent text) */
var VOICE_REPEAT_MS={ assignment:6500, viva:6500, hard:9000, cha:6000,
  low:9000, proxy:7000, palao:9000, warn:9000, sirAbsent:9000, zen:8000,
  start:0, over:0 };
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
/* ---- decode all 12 clips to WebAudio buffers (idle, staggered by the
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
      fetch(AUDIO_ASSETS.voice[ev]).then(function(r){
        if(!r.ok) throw new Error("audio "+r.status);
        return r.arrayBuffer();
      }).then(function(ab){
        var p=audioCtx.decodeAudioData(ab,ok,fail);
        if(p && p.then) p.then(ok,fail);
      }).catch(fail);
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
