/* CGPA Bachao! — DOM refs & helpers. Made by Mr. Stranger */
"use strict";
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
