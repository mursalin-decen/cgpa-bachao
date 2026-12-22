/* CGPA Bachao! — playable characters & powers. Made by Mr. Stranger */
"use strict";
/* ================= Characters ================= */
var CHARS = [
  { id:"cr",      name:"CR Bhai",           shirt:"#3b82f6", shirtD:"#1d4ed8", shirtL:"#93c5fd",
    pants:"#334155", pantsD:"#1e293b", skin:"#f6cfa3", skinD:"#e0a878", hair:"#2b2118", hairL:"#574434",
    shoe:"#f8fafc", shoeAccent:"#2563eb",
    power:"Attendance sheet haate", desc:"⚡ Freeze: ‘Class hobe na?’", cd:12 },
  { id:"bencher", name:"Last Bencher",      shirt:"#8b5cf6", shirtD:"#6d28d9", shirtL:"#c4b5fd",
    pants:"#3b3663", pantsD:"#27224a", skin:"#eebd93", skinD:"#d19a6b", hair:"#171321", hairL:"#3d3358",
    shoe:"#f8fafc", shoeAccent:"#7c3aed",
    power:"Hoodie + cha", desc:"🦘 Double Jump + cha boost", cd:10 },
  { id:"warrior", name:"Lab Report Warrior",shirt:"#ef4444", shirtD:"#b91c1c", shirtL:"#fca5a5",
    pants:"#475569", pantsD:"#334155", skin:"#f6cfa3", skinD:"#e0a878", hair:"#14100d", hairL:"#443a30",
    shoe:"#f8fafc", shoeAccent:"#dc2626",
    power:"Bag vorti report", desc:"⚡ Report chhure bhango!", cd:6 },
  { id:"proxy",   name:"Proxy Master",      shirt:"#10b981", shirtD:"#047857", shirtL:"#6ee7b7",
    pants:"#134e3a", pantsD:"#0b3527", skin:"#e2ac7c", skinD:"#c07f4e", hair:"#1f2937", hairL:"#4b5563",
    shoe:"#f8fafc", shoeAccent:"#059669",
    power:"Proxy expert", desc:"⚡ 3s invisible!", cd:12 },
  { id:"pagla",   name:"CGPA Pagla",        shirt:"#f59e0b", shirtD:"#b45309", shirtL:"#fcd34d",
    pants:"#7c4a21", pantsD:"#5b3413", skin:"#f8d7ab", skinD:"#e5b47e", hair:"#1c1710", hairL:"#4a3b28",
    shoe:"#f8fafc", shoeAccent:"#d97706",
    power:"Chosma + boi", desc:"⭐ Double Credit + magnet", cd:10 }
];
var charIdx = 0;
