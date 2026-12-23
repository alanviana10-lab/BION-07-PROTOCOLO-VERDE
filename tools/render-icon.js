const { chromium } = require('playwright'); const fs = require('fs');
const OUT = process.argv[2] || require('path').resolve(__dirname, '..', 'android', 'icon-src');
// Uso: node tools/render-icon.js [pasta]  → bg.png, fgB.png, fgW.png, full.png (1024x1024)
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  const res = await p.evaluate(() => {
    const S = 1024, out = {};
    Save.data.config.dicas = false; Game.startRun(1); Game.titleCardT = 0; Enemies.list = [];
    canvas.width = S; canvas.height = S;
    const K = 6.6, X0 = 1320, Y0 = 300 - 1024 / K + 26;   // janela do mundo
    const T = 2.3;
    const world = () => ctx.setTransform(K, 0, 0, K, -X0 * K, -Y0 * K);
    const bloom = (amt) => {
      const c = document.createElement('canvas'); c.width = 160; c.height = 160; const g = c.getContext('2d');
      g.drawImage(canvas, 0, 0, 160, 160); g.globalCompositeOperation = 'multiply'; g.drawImage(c, 0, 0); g.drawImage(c, 0, 0);
      const c2 = document.createElement('canvas'); c2.width = 64; c2.height = 64; c2.getContext('2d').drawImage(c, 0, 0, 64, 64);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = amt * 0.5; ctx.drawImage(c, 0, 0, S, S); ctx.globalAlpha = amt; ctx.drawImage(c2, 0, 0, S, S);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    };
    // ---------- fundo (camada de trás do ícone adaptativo)
    const drawBg = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, S, S);
      const sky = ctx.createLinearGradient(0, 0, 0, S);
      sky.addColorStop(0, '#0a0620'); sky.addColorStop(0.55, '#141040'); sky.addColorStop(0.85, '#0b3a3a'); sky.addColorStop(1, '#0a2a2c');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, S, S);
      // lua
      ctx.globalCompositeOperation = 'lighter';
      for (const [r, a] of [[260, 0.06], [150, 0.09], [70, 0.16]]) { ctx.fillStyle = `rgba(150,110,255,${a})`; ctx.beginPath(); ctx.arc(760, 230, r, 0, 6.28); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
      // camadas do jogo (parallax) ampliadas: ficam desfocadas = profundidade
      const kL = K * 0.62;
      ctx.setTransform(kL, 0, 0, kL, -X0 * 0.15 * kL, -(Y0 + 18) * kL); ctx.drawImage(Render.bgFar, 0, 0, Render.TW, 360); ctx.drawImage(Render.bgFar, Render.TW, 0, Render.TW, 360);
      const kM = K * 0.8;
      ctx.setTransform(kM, 0, 0, kM, -X0 * 0.4 * kM, -(Y0 + 8) * kM); ctx.drawImage(Render.bgMid, 0, 0, Render.TW, 360); ctx.drawImage(Render.bgMid, Render.TW, 0, Render.TW, 360);
      world();
      View.worldW = 1024 / K + 80;
      Level.draw(X0 - 40, T);
      Render.drawGroundFog(X0, T);
      bloom(0.55);
    };
    // ---------- personagens (camada da frente)
    const drawFg = () => {
      world();
      const kaiX = X0 + 52, kaiY = 300;
      // tiros
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const [bx, by, l] of [[kaiX + 54, kaiY - 30, 16], [kaiX + 80, kaiY - 31, 14]]) {
        ctx.strokeStyle = 'rgba(63,246,255,0.4)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(bx - l, by + l * 0.05); ctx.lineTo(bx, by); ctx.stroke();
        ctx.strokeStyle = '#e8ffff'; ctx.lineWidth = 2.4; ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      // inimigo corredor sendo atingido, à direita
      const ex = X0 + 128, ey = 300;
      ctx.save(); ctx.translate(ex, ey); ctx.scale(-1.15, 1.15);
      Enemies.drawRunner({ type: 'runner', x: 0, y: 0, facing: -1, anim: 0.4, flash: 0, tele: 0, vx: -60, state: 'charge', w: 18 }, T); ctx.restore();
      // drone no alto
      ctx.save(); ctx.translate(X0 + 118, Y0 + 52); ctx.scale(-1.1, 1.1);
      Enemies.drawDrone({ type: 'drone', x: 0, y: 0, facing: -1, anim: 0.7, flash: 0, tele: 1, vx: 0, w: 22 }, T); ctx.restore();
      // impacto + explosão
      ctx.globalCompositeOperation = 'lighter';
      const hx = ex - 12, hy = ey - 24;
      for (const [r, c] of [[20, 'rgba(255,140,40,0.35)'], [11, 'rgba(255,210,120,0.6)'], [5, 'rgba(255,255,240,0.95)']]) { const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, r, 0, 6.28); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,200,120,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(hx, hy, 14, 0, 6.28); ctx.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + 0.3, r0 = 6, r1 = 11 + (i % 3) * 5; ctx.strokeStyle = i % 2 ? '#ffe27a' : '#ff9a3c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * r0, hy + Math.sin(a) * r0); ctx.lineTo(hx + Math.cos(a) * r1, hy + Math.sin(a) * r1); ctx.stroke(); }
      ctx.globalCompositeOperation = 'source-over';
      // KAI-4 atirando (com brilho atrás)
      ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createRadialGradient(kaiX, kaiY - 24, 2, kaiX, kaiY - 24, 40); hg.addColorStop(0, 'rgba(85,255,154,0.25)'); hg.addColorStop(1, 'rgba(85,255,154,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(kaiX, kaiY - 24, 40, 0, 6.28); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.translate(kaiX, kaiY); ctx.scale(1.25, 1.25);
      const fake = { dead: false, mech: null, invuln: 0, crouch: false, x: 0, y: 0, facing: 1, onGround: true, vx: 120, runPhase: 0.9, vy: 0, dashT: 0, aimA: -0.04, muzzle: 0.05, weapon: 'pulse', knifeT: 0, h: 32, sq: 1 };
      Player.draw.call(fake, T); ctx.restore();
    };
    const dump = () => canvas.toDataURL('image/png');
    drawBg(); out.bg = dump();
    // o canvas do jogo é opaco: a camada da frente sai sobre preto e sobre branco e a transparência é extraída depois
    Math.random = () => 0.5;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S); drawFg(); out.fgB = dump();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, S, S); drawFg(); out.fgW = dump();
    drawBg(); drawFg(); bloom(0.3); out.full = dump();
    return out;
  });
  for (const k of ['bg', 'fgB', 'fgW', 'full']) fs.writeFileSync(OUT + '/' + k + '.png', Buffer.from(res[k].split(',')[1], 'base64'));
  console.log('errs', errs); await b.close();
})();
