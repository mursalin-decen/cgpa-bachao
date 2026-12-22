# CGPA Bachao! 🏃‍♂️📚

Funny CSE semester runner game — semester jail theke palao, CGPA bachao!

No login, no signup. Link khullei khela shuru.

## Characters
- **CR Bhai** — attendance sheet, freeze power: “Sir, ajke class hobe na?”
- **Last Bencher** — hoodie + cha, double jump
- **Lab Report Warrior** — bag vorti report, report chhure obstacle vange
- **Proxy Master** — kichukkhon invisible
- **CGPA Pagla** — chosma + boi, double credit

## Kivabe khelba
- **Jump:** Space / ↑ / tap / JUMP button
- **Duck:** ↓ / DUCK button (Viva question ashle!)
- **Power:** E / POWER button

Assignment, Lab Report, Attendance 75% gate ar Data Structure / Algorithm / DBMS / OS / Discrete Math laf diye par hao. Cha, friend-er notes ar credit star collect kore CGPA baraw. Majhe majhe character kothao bolbe — “Kire, CG low ken?”, “Kire, viva crack naki?” 😂

Background music ar voice line ElevenLabs diye banano (`audio/` folder-e mp3 hishebe ache).

## Project structure
```
index.html          Markup only — page structure, meta, favicon, analytics
css/style.css       All styles
js/characters.js    5 playable characters & powers
js/dom.js           DOM refs & helpers
js/audio.js         SFX, BGM, cute voice-line engine (queue + ducking)
js/state-v2.js      Game state + V2: best save, challenge, missions, Zen, events
js/render.js        Adaptive quality, resize, drawing, background, obstacles, FX
js/game.js          Actions, update loop, HUD, flow, controls
audio/              bgm.mp3 + 12 voice-line mp3s
assets/             favicon.svg, apple-touch-icon.png
```
Plain HTML/CSS/JavaScript — no build step, no framework, no login.
Serve the folder over HTTP (e.g. `python3 -m http.server`) and open `index.html`.
Live: https://cgpa-bachao.vercel.app

---

Made by Mr. Stranger
