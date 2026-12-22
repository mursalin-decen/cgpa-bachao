/* CGPA Bachao! — adaptive quality, resize, drawing, characters, background, obstacles, FX. Made by Mr. Stranger */
"use strict";
/* ================= Adaptive quality =================
   Desktop/PC: full quality exactly as before (DPR up to 2, all effects).
   Phones / small touch screens start one step lighter (DPR 1.5, no
   shadowBlur). If frame times stay slow on ANY device, quality steps
   down; if FPS recovers and stays fast, it steps back up. Never a
   blanket downgrade.  quality: 2=full, 1=balanced, 0=light        */
var IS_PHONE=(window.matchMedia && matchMedia("(pointer:coarse)").matches) || window.innerWidth<=760;
var quality=IS_PHONE?1:2;
var DPR_CAP=[1.1,1.5,2];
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
    newVIEW=Math.min(cssH/505, cssW/980, 1.82);
    if(newVIEW<1) newVIEW=1;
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
function drawCharacter(c, x, gy, size, ch, phase, duck, air, alpha, opts){
  opts=opts||{};
  var s=size/92, squash=opts.squash||1;
  c.save(); c.globalAlpha=(alpha==null?1:alpha);
  c.translate(x,gy);
  c.scale(s*(1+(1-squash)*0.55), s*squash);

  var bob = air?0:Math.abs(Math.sin(phase))*3.2;
  var lean = duck?0.42:(air?0.10:0.16);
  var hipY  = (duck?-27:-41)-bob;
  var shY   = (duck?-47:-65)-bob;
  var shX   = duck?13:7;
  var headR = 16.5;
  var headX = shX+(duck?13:7), headY = shY-headR+5;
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
    if(duck){ fx=sw*17; fy=-2; }
    else if(air){ fx=sw*19; fy=-13-Math.abs(sw)*7; }
    else { fx=sw*21; fy=-Math.max(0,sw)*8-2; }
    var kx=(fx)/2+7, ky=(hipY+fy)/2+1;
    capsule(c,0,hipY,kx,ky,11.5,pants);
    capsule(c,kx,ky,fx,fy-3,9.5,pants);
    capsule(c,1,hipY-2,kx,ky-2,4,pantsL);                    /* thigh highlight */
    c.fillStyle=far?ch.skinD:ch.skin;
    c.beginPath(); c.arc(fx,fy-4,4.4,0,7); c.fill();         /* ankle */
    shoe(fx+2,fy,duck?0:(air?0.25:sw*0.18),far);
  }
  function arm(sw,far){
    var sleeve=far?ch.shirtD:ch.shirt, skin=far?ch.skinD:ch.skin;
    var ex=shX+sw*11-3, ey=shY+15;
    var hx=shX+sw*17+4, hy=shY+26-Math.max(0,sw)*3;
    if(duck){ hx=shX+16+sw*8; hy=shY+22; ex=shX+7; ey=shY+14; }
    capsule(c,shX,shY+3,ex,ey,10.5,sleeve);
    capsule(c,ex,ey,hx,hy,8,skin);
    c.fillStyle=skin; c.beginPath(); c.arc(hx,hy,5,0,7); c.fill();
    c.fillStyle="rgba(255,255,255,.45)"; c.beginPath(); c.arc(hx-1.6,hy-1.8,1.9,0,7); c.fill();
    return {x:hx,y:hy};
  }

  /* ---- far limbs (darker, behind body = depth) ---- */
  leg(swing2,true);
  var farHand=arm(swing2,true);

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
  /* hood lump behind neck (bencher) */
  if(ch.id==="bencher"){
    c.fillStyle=grad(c,shX-20,shY-14,shX,shY+16,[[0,ch.shirtL],[1,ch.shirtD]]);
    c.beginPath(); c.ellipse(shX-12,shY+2,11,15,0.25,0,7); c.fill();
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
  }else if(ch.id==="bencher"){
    /* kangaroo pocket + drawstrings */
    c.fillStyle=ch.shirtD; rr(c,-9,hipY-13,24,12,4); c.fill();
    c.fillStyle="rgba(255,255,255,.22)"; rr(c,-9,hipY-13,24,4,2); c.fill();
    c.strokeStyle="#ede9fe"; c.lineWidth=2.4;
    c.beginPath(); c.moveTo(shX+1,shY+1); c.quadraticCurveTo(shX-1+lag,shY+10,shX+1+lag,shY+16); c.stroke();
    c.beginPath(); c.moveTo(shX+9,shY+1); c.quadraticCurveTo(shX+11+lag,shY+10,shX+9+lag,shY+15); c.stroke();
    c.fillStyle="#ede9fe";
    c.beginPath(); c.arc(shX+1+lag,shY+17,2,0,7); c.arc(shX+9+lag,shY+16,2,0,7); c.fill();
    /* sleepy Zzz */
    if(opts.idle){
      c.fillStyle="rgba(109,40,217,.85)"; c.font="800 11px 'Baloo Da 2',sans-serif"; c.textAlign="left";
      c.fillText("z",headX+14,headY-14+lagY); c.font="800 14px 'Baloo Da 2',sans-serif";
      c.fillText("Z",headX+20,headY-24+lagY);
    }
  }else if(ch.id==="warrior"){
    /* backpack straps over shoulders */
    c.strokeStyle="#7f1d1d"; c.lineWidth=5.5;
    c.beginPath(); c.moveTo(shX-8,shY-2); c.quadraticCurveTo(shX-2,(shY+hipY)/2,-6,hipY+3); c.stroke();
    c.beginPath(); c.moveTo(shX+12,shY-1); c.quadraticCurveTo(shX+13,(shY+hipY)/2,8,hipY+4); c.stroke();
    c.fillStyle="#fbbf24"; rr(c,shX+9,(shY+hipY)/2-3,6,6,1.5); c.fill();
    /* white stripe on tee */
    c.fillStyle="rgba(255,255,255,.85)"; rr(c,-13,shY+16,29,5,2.5); c.fill();
  }else if(ch.id==="proxy"){
    /* jacket zipper + collar */
    c.strokeStyle="rgba(6,60,40,.7)"; c.lineWidth=2.6;
    c.beginPath(); c.moveTo(shX+5,shY); c.lineTo(5,hipY+5); c.stroke();
    c.fillStyle="#d1fae5"; rr(c,shX+2,shY+8,6,4,1.5); c.fill();
    c.fillStyle=ch.shirtD;
    c.beginPath(); c.moveTo(shX-8,shY-3); c.lineTo(shX+5,shY+6); c.lineTo(shX+14,shY-3);
    c.lineTo(shX+10,shY-7); c.lineTo(shX-3,shY-7); c.closePath(); c.fill();
    c.fillStyle="rgba(255,255,255,.9)"; rr(c,-12,hipY-9,27,4.5,2); c.fill();
  }else if(ch.id==="pagla"){
    /* sweater stripes + collar */
    c.fillStyle="rgba(255,255,255,.9)";
    rr(c,-14,shY+15,30,5,2.5); c.fill();
    rr(c,-14,hipY-8,29,5,2.5); c.fill();
    c.fillStyle="#fff7ed";
    c.beginPath(); c.ellipse(shX+3,shY-2,9,5,0,0,7); c.fill();
    /* pencil tucked at chest pocket */
    c.fillStyle="#1d4ed8"; rr(c,-11,shY+7,9,9,2); c.fill();
    c.save(); c.translate(-6,shY+4); c.rotate(0.35);
    c.fillStyle="#facc15"; c.fillRect(-1.6,-8,3.2,10);
    c.fillStyle="#fda4af"; c.fillRect(-1.6,-10.5,3.2,2.8);
    c.restore();
  }
  c.restore();

  /* ---- neck + head ---- */
  c.fillStyle=ch.skinD; rr(c,headX-8,headY+headR-8,11,12,4); c.fill();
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
  var sleepy = ch.id==="bencher";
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
  else if(ch.id==="proxy"){ c.moveTo(headX+3,headY-8); c.quadraticCurveTo(headX+8,headY-12,headX+13.5,headY-9); }
  else if(sleepy){ c.moveTo(headX+3.5,headY-8.5); c.quadraticCurveTo(headX+8,headY-10,headX+13,headY-8.5); }
  else { c.moveTo(headX+3.5,headY-9.5); c.quadraticCurveTo(headX+8.5,headY-12,headX+13.5,headY-9.5); }
  c.stroke();
  /* mouth by personality */
  c.strokeStyle="#7c2d12"; c.lineWidth=2.4;
  if(ch.id==="proxy"){           /* mischievous grin with tooth */
    c.fillStyle="#7c2d12";
    c.beginPath(); c.arc(headX+9,headY+6,6,0.05*Math.PI,0.95*Math.PI); c.closePath(); c.fill();
    c.fillStyle="#ffffff"; rr(c,headX+6.5,headY+6,5.5,3.4,1); c.fill();
  }else if(ch.id==="pagla"){     /* excited open smile */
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
  if(ch.id==="bencher"){
    /* hood ring around face */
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
  }else if(ch.id==="proxy"){
    /* hair under cap */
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
    if(ch.id==="pagla"){  /* extra messy spikes */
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
  if(ch.id==="pagla"){
    /* big round glasses */
    c.strokeStyle="#1f2937"; c.lineWidth=2.8;
    c.fillStyle="rgba(191,219,254,.30)";
    c.beginPath(); c.arc(headX+8.5,headY-1.5,8.6,0,7); c.fill(); c.stroke();
    c.beginPath(); c.arc(headX+17.5,headY-1,6.4,0,7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(headX+16.6,headY-3); c.lineTo(headX+11.6,headY-3.4); c.stroke();
    c.beginPath(); c.moveTo(headX-0.1,headY-4); c.lineTo(headX-headR+2,headY-5.5); c.stroke();
    c.strokeStyle="rgba(255,255,255,.85)"; c.lineWidth=2.2;
    c.beginPath(); c.moveTo(headX+3.5,headY+3.5); c.lineTo(headX+9,headY-5); c.stroke();
  }

  /* ---- near leg + arm (in front) ---- */
  leg(swing,false);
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
  }else if(ch.id==="bencher"){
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
  }else if(ch.id==="proxy"){
    /* phone with proxy list */
    c.save(); c.translate(hx+7,hy-3); c.rotate(-0.12);
    c.fillStyle=grad(c,-7,-13,7,13,[[0,"#334155"],[1,"#0f172a"]]);
    rr(c,-7,-13,14,26,3.5); c.fill();
    c.fillStyle=grad(c,-5,-10,5,10,[[0,"#d1fae5"],[1,"#6ee7b7"]]);
    rr(c,-5,-10.5,10,20,2); c.fill();
    c.fillStyle="#065f46"; c.font="800 4.4px 'Baloo Da 2',sans-serif"; c.textAlign="center";
    c.fillText("PROXY",0,-6);
    c.strokeStyle="rgba(6,95,70,.75)"; c.lineWidth=1.3;
    for(var pi=0;pi<3;pi++){
      c.beginPath(); c.moveTo(-3.4,-2+pi*4.6); c.lineTo(1,-2+pi*4.6); c.stroke();
      c.beginPath(); c.moveTo(2,-2.8+pi*4.6); c.lineTo(3,-1.6+pi*4.6); c.lineTo(4.6,-4+pi*4.6); c.stroke();
    }
    c.fillStyle="rgba(255,255,255,.5)"; rr(c,-4.4,-10,3,17,1.5); c.fill();
    c.restore();
  }else if(ch.id==="pagla"){
    /* chunky book + calculator peeking */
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
var SIGNS=["CANTEEN 🍛","CHA STALL ☕","NOTICE BOARD 📌","CSE LAB 💻","LIBRARY 📚","SEMESTER BREAK →","CLASSROOM 402","VIVA ROOM 😱","PROXY DESK 😎","CGPA HELP DESK ⭐"];
var BUILDING_COLS=[["#93c5fd","#60a5fa"],["#a5b4fc","#818cf8"],["#fda4af","#fb7185"],["#6ee7b7","#34d399"]];
function tileCanvas(w,h){
  var c=document.createElement("canvas"), ts=DPR*VIEW; /* tiles stay crisp when zoomed */
  c.width=Math.max(1,Math.round(w*ts)); c.height=Math.max(1,Math.round(h*ts));
  var g=c.getContext("2d"); g.setTransform(ts,0,0,ts,0,0);
  return {c:c,g:g,w:w,h:h};
}
function buildBgCache(){
  var gy=groundY(), i, t, g;
  /* sky + sun (full stage, static) */
  var sky=tileCanvas(W,H); g=sky.g;
  g.fillStyle=grad(g,0,0,0,H,[[0,"#2fb9f8"],[0.45,"#7dd3fc"],[0.75,"#bae6fd"],[1,"#fef3c7"]]);
  g.fillRect(0,0,W,H);
  var sunG=g.createRadialGradient(W-74,64,8,W-74,64,86);
  sunG.addColorStop(0,"rgba(253,224,71,.95)"); sunG.addColorStop(0.35,"rgba(253,224,71,.55)");
  sunG.addColorStop(1,"rgba(253,224,71,0)");
  g.fillStyle=sunG; g.beginPath(); g.arc(W-74,64,86,0,7); g.fill();
  g.fillStyle=grad(g,W-104,34,W-44,94,[[0,"#fef08a"],[1,"#facc15"]]);
  g.beginPath(); g.arc(W-74,64,29,0,7); g.fill();
  /* distant campus buildings: 8 repeating variants, tile 196x224 */
  var buildings=[];
  for(i=0;i<8;i++){
    t=tileCanvas(196,224); g=t.g;
    var bh=150+((i*53)%70), by=224-bh, col=BUILDING_COLS[i%4];
    g.globalAlpha=.8;
    g.fillStyle=grad(g,0,by,196,224,[[0,col[0]],[1,col[1]]]);
    g.fillRect(0,by,180,bh);
    g.fillStyle="rgba(255,255,255,.35)"; g.fillRect(0,by,180,7);
    g.fillStyle="rgba(30,58,138,.30)"; g.fillRect(162,by,18,bh);   /* side shade */
    for(var wy=by+18;wy<204;wy+=30) for(var wx=14;wx<152;wx+=34){
      var lit=((wx*7+wy*13+i*31)%5===0);
      g.fillStyle=lit?"rgba(253,224,71,.95)":"rgba(30,58,138,.55)";
      rr(g,wx,wy,18,16,2); g.fill();
      g.fillStyle="rgba(255,255,255,.5)"; g.fillRect(wx+2,wy+2,6,5);
    }
    g.globalAlpha=1;
    buildings.push(t);
  }
  /* corridor wall modules: one tile per sign, 330x122 */
  var wall=[];
  for(i=0;i<SIGNS.length;i++){
    t=tileCanvas(330,122); g=t.g;
    var wallY=0, gyL=122;
    g.fillStyle=grad(g,0,wallY,0,gyL,[[0,"#fff7ed"],[0.6,"#ffedd5"],[1,"#fed7aa"]]);
    g.fillRect(0,wallY,330,122);
    g.fillStyle=grad(g,0,wallY,0,wallY+12,[[0,"#fdba74"],[1,"#fb923c"]]);
    g.fillRect(0,wallY,330,12);
    g.fillStyle="rgba(146,64,14,.35)"; g.fillRect(0,gyL-7,330,7);
    /* pillar with shading */
    g.fillStyle=grad(g,0,0,20,0,[[0,"#fdba74"],[0.45,"#f97316"],[1,"#c2410c"]]);
    g.fillRect(0,wallY,20,122);
    g.fillStyle="rgba(255,255,255,.45)"; g.fillRect(3,wallY,4,122);
    /* door with frame + glass */
    g.fillStyle="#78350f"; rr(g,50,gyL-90,56,90,6); g.fill();
    g.fillStyle=grad(g,54,gyL-86,102,gyL,[[0,"#b45309"],[1,"#92400e"]]);
    rr(g,54,gyL-86,48,86,5); g.fill();
    g.fillStyle=grad(g,63,gyL-79,93,gyL-48,[[0,"#bae6fd"],[1,"#38bdf8"]]);
    rr(g,63,gyL-79,30,30,3); g.fill();
    g.fillStyle="rgba(255,255,255,.65)";
    g.beginPath(); g.moveTo(66,gyL-49); g.lineTo(80,gyL-79); g.lineTo(88,gyL-79); g.lineTo(74,gyL-49); g.closePath(); g.fill();
    g.fillStyle="#fbbf24"; g.beginPath(); g.arc(95,gyL-42,4.4,0,7); g.fill();
    g.fillStyle="#fff7ed"; g.beginPath(); g.arc(93.6,gyL-43.6,1.6,0,7); g.fill();
    /* window */
    g.fillStyle=grad(g,230,wallY+34,302,wallY+88,[[0,"#bae6fd"],[1,"#38bdf8"]]);
    rr(g,230,wallY+34,72,54,6); g.fill();
    g.strokeStyle="#0369a1"; g.lineWidth=3.5; rr(g,230,wallY+34,72,54,6); g.stroke();
    g.beginPath(); g.moveTo(266,wallY+34); g.lineTo(266,wallY+88); g.stroke();
    g.fillStyle="rgba(255,255,255,.55)";
    g.beginPath(); g.moveTo(238,wallY+88); g.lineTo(258,wallY+34); g.lineTo(268,wallY+34); g.lineTo(248,wallY+88); g.closePath(); g.fill();
    /* hanging sign, glossy */
    var sign=SIGNS[i];
    g.font="700 16px 'Fredoka','Baloo Da 2',sans-serif";
    var tw=g.measureText(sign).width+28;
    g.fillStyle="rgba(15,23,42,.25)"; rr(g,120,wallY+23,tw,30,10); g.fill();
    g.fillStyle= sign.indexOf("SEMESTER")===0
      ? grad(g,0,wallY+18,0,wallY+48,[[0,"#34d399"],[1,"#047857"]])
      : grad(g,0,wallY+18,0,wallY+48,[[0,"#3b82f6"],[1,"#1e3a8a"]]);
    rr(g,118,wallY+18,tw,30,10); g.fill();
    g.fillStyle="rgba(255,255,255,.35)"; rr(g,122,wallY+20,tw-8,11,6); g.fill();
    g.fillStyle="#fff"; g.textAlign="center"; g.fillText(sign,118+tw/2,wallY+39);
    if(sign.indexOf("NOTICE")===0){
      g.fillStyle="rgba(15,23,42,.2)"; rr(g,128,wallY+59,88,52,4); g.fill();
      g.fillStyle="#fff7ed"; rr(g,126,wallY+56,88,52,4); g.fill();
      g.fillStyle="#dc2626"; g.beginPath(); g.arc(170,wallY+60,3.4,0,7); g.fill();
      g.font="800 12.5px 'Baloo Da 2',sans-serif"; g.fillStyle="#dc2626";
      g.fillText("CT EXAM!",170,wallY+76);
      g.fillStyle="#475569"; g.font="700 11px 'Hind Siliguri',sans-serif";
      g.fillText("kalke sokal 9ta",170,wallY+91); g.fillText("syllabus: sob!",170,wallY+104);
    }
    wall.push(t);
  }
  /* floor base strip (markings stay dynamic) */
  var floor=tileCanvas(W,H-gy); g=floor.g;
  g.fillStyle=grad(g,0,0,0,H-gy,[[0,"#a8a29e"],[0.25,"#78716c"],[1,"#57534e"]]);
  g.fillRect(0,0,W,H-gy);
  g.fillStyle="rgba(255,255,255,.35)"; g.fillRect(0,0,W,4);
  /* cached vignette gradient */
  var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.42,W/2,H/2,Math.max(W,H)*0.78);
  vg.addColorStop(0,"rgba(12,20,48,0)"); vg.addColorStop(1,"rgba(12,20,48,.20)");
  bgCache={sky:sky,buildings:buildings,wall:wall,floor:floor,vignette:vg};
}
if(document.fonts && document.fonts.ready){
  document.fonts.ready.then(function(){ if(bgCache) buildBgCache(); });
}
function drawBackground(){
  if(!bgCache) buildBgCache();
  var gy=groundY(), i, t, depth=VIEW>1.02?1:0; /* PC: deeper parallax separation */
  t=bgCache.sky; ctx.drawImage(t.c,0,0,t.w,t.h);
  /* clouds (slowest layer) */
  for(i=0;i<5;i++){
    var cx=((i*300 - bgX*(0.08+0.03*depth)) % (W+280) + W+280) % (W+280) - 140, cy=40+(i%3)*32;
    ctx.fillStyle="rgba(186,230,253,.8)";
    ctx.beginPath(); ctx.ellipse(cx,cy+9,44,15,0,0,7); ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.95)";
    ctx.beginPath(); ctx.arc(cx,cy,21,0,7); ctx.arc(cx+24,cy+5,16,0,7); ctx.arc(cx-24,cy+6,15,0,7);
    ctx.ellipse(cx,cy+8,42,13,0,0,7); ctx.fill();
  }
  /* distant campus buildings (pre-rendered tiles) */
  var bw=196, bOff=bgX*(0.22+0.05*depth), bStart=Math.floor(bOff/bw), bShift=bOff%bw;
  for(i=-1;i<W/bw+1;i++){
    var bIdx=bStart+i;
    t=bgCache.buildings[((bIdx%8)+8)%8];
    ctx.drawImage(t.c,i*bw-bShift,gy-224,bw,224);
  }
  /* corridor wall modules (pre-rendered tiles) */
  var mw=330, mOff=bgX*(0.52+0.07*depth), mStart=Math.floor(mOff/mw), mShift=mOff%mw;
  for(i=-1;i<W/mw+1;i++){
    var mIdx=mStart+i;
    t=bgCache.wall[((mIdx%SIGNS.length)+SIGNS.length)%SIGNS.length];
    ctx.drawImage(t.c,i*mw-mShift,gy-122,mw,122);
  }
  /* floor: perspective tiles + sheen (fastest layer) */
  t=bgCache.floor; ctx.drawImage(t.c,0,gy,t.w,t.h);
  var tile=92;
  ctx.strokeStyle="rgba(41,37,36,.45)"; ctx.lineWidth=2.5;
  ctx.beginPath();
  for(i=-2;i<W/tile+2;i++){
    var tx=i*tile-(bgX%tile);
    ctx.moveTo(tx,gy+3); ctx.lineTo(tx-26,H);
  }
  ctx.stroke();
  ctx.strokeStyle="rgba(255,255,255,.16)"; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(0,gy+22); ctx.lineTo(W,gy+22);
  ctx.moveTo(0,gy+44); ctx.lineTo(W,gy+44); ctx.stroke();
  ctx.fillStyle="#fde047";
  var dash=66;
  for(i=-1;i<W/dash+1;i++){
    var dx=i*dash-(bgX%dash);
    ctx.save(); ctx.translate(dx,gy+33); ctx.transform(1,0,-0.35,1,0,0);
    rr(ctx,0,0,38,6.5,3); ctx.fill(); ctx.restore();
  }
  /* soft vignette (skipped only on the lightest tier) */
  if(quality>0){
    ctx.fillStyle=bgCache.vignette; ctx.fillRect(0,0,W,H);
  }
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
    particles.push({x:x+(Math.random()-.5)*16,y:y-2-Math.random()*5,
      vx:-40-Math.random()*70,vy:-14-Math.random()*26,life:.45+Math.random()*.3,t:0,
      color:"rgba(231,229,228,.85)",r:3.5+Math.random()*4,grav:-60,shape:"puff",rot:0});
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
