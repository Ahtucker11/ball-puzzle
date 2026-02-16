import { CW, CH, PAD, COLS, ROWS, CELL, BR } from '../core/Constants.js';
import { pr, rTri, oR, ps, snap, canPl, PD } from '../entities/Piece.js';
import { SKINS, UPGRADES } from '../data/ShopData.js';

export class Renderer {
    constructor(game, canvas) {
        this.game = game;
        this.canvas = canvas;
        this.cx = canvas.getContext('2d');
        console.log('Renderer init. CW:', CW, 'CH:', CH);
        this.canvas.width = CW;
        this.canvas.height = CH;

        // Bind resize to window (or handle in Game)
        window.addEventListener('resize', () => this.resize());
        this.resize();
    }

    resize() {
        const a = this.canvas.parentElement; // gameArea
        if (!a) return;
        const mw = a.clientWidth - 16, mh = a.clientHeight - 16;
        const s = Math.min(mw / CW, mh / CH, 1.4);
        this.canvas.style.width = CW * s + 'px';
        this.canvas.style.height = CH * s + 'px';
    }

    draw() {
        const cx = this.cx;
        cx.clearRect(0, 0, CW, CH);

        // BG
        const bg = cx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#1a1a3e');
        bg.addColorStop(1, '#0f0f23');
        cx.fillStyle = bg;
        cx.fillRect(0, 0, CW, CH);

        this.drawGrid();
        this.drawBorder();
        this.drawLava();
        this.drawLvlWalls();
        this.drawGlass();
        this.drawLasers();
        this.drawCoins();
        this.drawGoal();
        this.drawStart();

        for (const p of this.game.pieces) this.drawPiece(p, 1);

        this.drawGhost();
        this.drawBall();
        this.drawParts();
        this.drawDeath();
        this.drawComplete(); // Moved UI drawing to separate UI handling? 
        // Actually original code draws UI overlays in draw(). Let's keep it here for now
        // but cleaner would be UIManager to handle DOM or separate canvas layer.
        // Original implementation uses single canvas for everything including overlays like Shop.
        // For this refactor, I will keep drawing them here to maintain parity.
        this.game.ui.drawSelect(cx);
        this.game.ui.drawShop(cx);
        this.game.ui.drawTitle(cx);
    }

    rr(x, y, w, h, r) {
        const cx = this.cx;
        cx.beginPath(); cx.moveTo(x + r, y); cx.lineTo(x + w - r, y); cx.quadraticCurveTo(x + w, y, x + w, y + r); cx.lineTo(x + w, y + h - r); cx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); cx.lineTo(x + r, y + h); cx.quadraticCurveTo(x, y + h, x, y + h - r); cx.lineTo(x, y + r); cx.quadraticCurveTo(x, y, x + r, y); cx.closePath(); cx.fill();
    }

    drawGrid() {
        const cx = this.cx;
        cx.fillStyle = 'rgba(255,255,255,0.03)';
        for (let c = 0; c <= COLS; c++)cx.fillRect(PAD + c * CELL - .5, PAD, 1, ROWS * CELL);
        for (let r = 0; r <= ROWS; r++)cx.fillRect(PAD, PAD + r * CELL - .5, COLS * CELL, 1);
        cx.fillStyle = 'rgba(255,255,255,0.05)';
        for (let c = 0; c <= COLS; c++)for (let r = 0; r <= ROWS; r++)cx.fillRect(PAD + c * CELL - 1, PAD + r * CELL - 1, 2, 2);
    }

    drawBorder() {
        const cx = this.cx;
        cx.strokeStyle = '#334'; cx.lineWidth = 3; cx.strokeRect(PAD - 2, PAD - 2, COLS * CELL + 4, ROWS * CELL + 4);
        cx.strokeStyle = 'rgba(100,150,255,0.1)'; cx.lineWidth = 6; cx.strokeRect(PAD - 4, PAD - 4, COLS * CELL + 8, ROWS * CELL + 8);
    }

    sx() { return PAD + (this.game.level.start.c + .5) * CELL; }
    sy() { return PAD + (this.game.level.start.r + .5) * CELL; }
    gx() { return PAD + (this.game.level.goal.c + .5) * CELL; }
    gy() { return PAD + (this.game.level.goal.r + .5) * CELL; }

    drawStart() {
        const cx = this.cx;
        cx.save(); cx.globalAlpha = .5 + .2 * Math.sin(this.game.anim * 3); cx.fillStyle = '#ff6b35'; cx.beginPath(); cx.arc(this.sx(), this.sy(), 14, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = .4; cx.fillStyle = '#fff'; cx.font = 'bold 10px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('S', this.sx(), this.sy()); cx.restore();
    }

    drawGoal() {
        const cx = this.cx;
        cx.save(); const px = this.gx(), py = this.gy(), p = 1 + .08 * Math.sin(this.game.anim * 4); cx.translate(px, py); cx.scale(p, p); const g = cx.createRadialGradient(0, 0, 8, 0, 0, 35); g.addColorStop(0, 'rgba(241,196,15,0.3)'); g.addColorStop(1, 'rgba(241,196,15,0)'); cx.fillStyle = g; cx.fillRect(-35, -35, 70, 70); cx.fillStyle = '#c9952a'; cx.beginPath(); cx.moveTo(-11, -6); cx.quadraticCurveTo(-13, 10, 0, 13); cx.quadraticCurveTo(13, 10, 11, -6); cx.closePath(); cx.fill(); cx.fillStyle = '#b8860b'; cx.beginPath(); cx.ellipse(0, -6, 11, 5, 0, 0, Math.PI * 2); cx.fill(); cx.fillStyle = '#8B6914'; cx.fillRect(-2, -11, 4, 5); cx.fillStyle = '#ffd700'; cx.font = 'bold 11px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('$', 0, 3); cx.restore();
    }

    drawLvlWalls() {
        const cx = this.cx;
        for (const w of this.game.level.walls) {
            const r = oR(w); cx.fillStyle = 'rgba(0,0,0,.3)'; this.rr(r.x + 2, r.y + 2, r.w, r.h, 3); const g = cx.createLinearGradient(r.x, r.y, r.x, r.y + r.h); g.addColorStop(0, '#5a6173'); g.addColorStop(1, '#3d4252'); cx.fillStyle = g; this.rr(r.x, r.y, r.w, r.h, 3); cx.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < Math.floor(r.w / CELL); i++)for (let j = 0; j < Math.floor(r.h / CELL); j++) { cx.beginPath(); cx.arc(r.x + i * CELL + CELL / 2, r.y + j * CELL + CELL / 2, 2, 0, Math.PI * 2); cx.fill(); } cx.strokeStyle = 'rgba(255,255,255,.06)'; cx.lineWidth = 1; cx.strokeRect(r.x + .5, r.y + .5, r.w - 1, r.h - 1);
        }
    }

    drawLava() {
        const cx = this.cx;
        for (const lv of this.game.level.lava) { const r = oR(lv); const g = cx.createLinearGradient(r.x, r.y, r.x, r.y + r.h); g.addColorStop(0, '#ff4400'); g.addColorStop(.5, '#cc2200'); g.addColorStop(1, '#881100'); cx.fillStyle = g; this.rr(r.x, r.y, r.w, r.h, 2); cx.fillStyle = 'rgba(255,200,0,.4)'; for (let i = 0; i < r.w / 18; i++) { const bx = r.x + 8 + ((i * 37 + this.game.anim * 40) % r.w), by = r.y + 4 + Math.sin(this.game.anim * 3 + i * 2) * 6; cx.beginPath(); cx.arc(bx, by, Math.max(1, 2 + Math.sin(this.game.anim * 5 + i) * 1.5), 0, Math.PI * 2); cx.fill(); } cx.fillStyle = 'rgba(255,150,0,.3)'; cx.fillRect(r.x, r.y, r.w, 3); }
    }

    drawGlass() {
        const cx = this.cx;
        for (let i = 0; i < this.game.level.glass.length; i++) {
            const gs = this.game.glassHP[i]; if (gs.s === 'gone') continue; const r = oR(this.game.level.glass[i]); cx.save(); cx.globalAlpha = gs.s === 'crack' ? .4 : .65; cx.fillStyle = 'rgba(150,210,255,.4)'; this.rr(r.x, r.y, r.w, r.h, 2); cx.strokeStyle = 'rgba(200,230,255,.6)'; cx.lineWidth = 1.5; cx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2); cx.fillStyle = 'rgba(255,255,255,.12)'; cx.fillRect(r.x + 3, r.y + 2, r.w * .25, r.h * .3); if (gs.s === 'crack') { cx.strokeStyle = 'rgba(255,255,255,.5)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(r.x + r.w * .3, r.y); cx.lineTo(r.x + r.w * .5, r.y + r.h * .5); cx.lineTo(r.x + r.w * .7, r.y + r.h); cx.stroke(); cx.beginPath(); cx.moveTo(r.x + r.w * .5, r.y + r.h * .5); cx.lineTo(r.x + r.w * .8, r.y + r.h * .3); cx.stroke(); } cx.restore();
        }
    }

    drawLasers() {
        const cx = this.cx;
        for (const ls of this.game.level.lasers) { let ax, ay, bx2, by2; if (ls.type === 'h') { ax = PAD + ls.c1 * CELL; ay = PAD + ls.r * CELL; bx2 = PAD + ls.c2 * CELL; by2 = ay; } else { ax = PAD + ls.c * CELL; ay = PAD + ls.r1 * CELL; bx2 = ax; by2 = PAD + ls.r2 * CELL; } cx.save(); cx.globalAlpha = .12 + .05 * Math.sin(this.game.anim * 8); cx.strokeStyle = '#f00'; cx.lineWidth = 10; cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx2, by2); cx.stroke(); cx.globalAlpha = .7 + .2 * Math.sin(this.game.anim * 10); cx.strokeStyle = '#f33'; cx.lineWidth = 2.5; cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx2, by2); cx.stroke(); cx.globalAlpha = .9; cx.strokeStyle = '#f88'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx2, by2); cx.stroke(); cx.restore(); cx.fillStyle = '#a00'; cx.fillRect(ax - 3, ay - 3, 6, 6); cx.fillRect(bx2 - 3, by2 - 3, 6, 6); cx.fillStyle = '#f44'; cx.fillRect(ax - 1.5, ay - 1.5, 3, 3); cx.fillRect(bx2 - 1.5, by2 - 1.5, 3, 3); }
    }

    drawCoins() {
        const cx = this.cx;
        for (let i = 0; i < this.game.level.coins.length; i++) {
            if (this.game.coins[i]) continue; const cx2 = PAD + (this.game.level.coins[i].c + .5) * CELL, cy2 = PAD + (this.game.level.coins[i].r + .5) * CELL; cx.save(); cx.globalAlpha = .2; cx.fillStyle = '#ffd700'; cx.beginPath(); cx.arc(cx2, cy2, 14, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = 1; const sc = Math.abs(Math.cos(this.game.anim * 3 + i)); cx.translate(cx2, cy2); cx.scale(Math.max(.2, sc), 1); const g = cx.createRadialGradient(-2, -2, 1, 0, 0, 10); g.addColorStop(0, '#fff4a3'); g.addColorStop(.5, '#ffd700'); g.addColorStop(1, '#b8860b'); cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, 10, 0, Math.PI * 2); cx.fill(); cx.strokeStyle = '#a70'; cx.lineWidth = 1; cx.beginPath(); cx.arc(0, 0, 10, 0, Math.PI * 2); cx.stroke(); if (sc > .5) { cx.fillStyle = '#a70'; cx.font = 'bold 10px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('$', 0, 1); } cx.restore();
        }
    }

    drawPlatform(p, a) { const cx = this.cx; const r = pr(p); cx.save(); cx.globalAlpha = a || 1; cx.fillStyle = 'rgba(0,0,0,.3)'; this.rr(r.x + 2, r.y + 2, r.w, r.h, 5); const g = cx.createLinearGradient(r.x, r.y, r.x, r.y + r.h); g.addColorStop(0, '#2ecc71'); g.addColorStop(1, '#219150'); cx.fillStyle = g; this.rr(r.x, r.y, r.w, r.h, 5); cx.fillStyle = 'rgba(255,255,255,.12)'; this.rr(r.x + 2, r.y + 2, r.w - 4, r.h * .35, 3); cx.strokeStyle = 'rgba(255,255,255,.15)'; cx.lineWidth = 1; cx.strokeRect(r.x + .5, r.y + .5, r.w - 1, r.h - 1); cx.restore(); }
    drawRamp(p, a) { const cx = this.cx; const t = rTri(p); cx.save(); cx.globalAlpha = a || 1; cx.fillStyle = 'rgba(0,0,0,.3)'; cx.beginPath(); cx.moveTo(t[0][0] + 2, t[0][1] + 2); for (let i = 1; i < 3; i++)cx.lineTo(t[i][0] + 2, t[i][1] + 2); cx.closePath(); cx.fill(); const r = pr(p), g = cx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h); g.addColorStop(0, '#e67e22'); g.addColorStop(1, '#c0600a'); cx.fillStyle = g; cx.beginPath(); cx.moveTo(t[0][0], t[0][1]); for (let i = 1; i < 3; i++)cx.lineTo(t[i][0], t[i][1]); cx.closePath(); cx.fill(); let ml = 0, hi = 0; const e = [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]; e.forEach(([a2, b], i) => { const l = Math.hypot(b[0] - a2[0], b[1] - a2[1]); if (l > ml) { ml = l; hi = i; } }); cx.strokeStyle = 'rgba(255,255,255,.25)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(e[hi][0][0], e[hi][0][1]); cx.lineTo(e[hi][1][0], e[hi][1][1]); cx.stroke(); cx.restore(); }
    drawSpring(p, a) { const cx = this.cx; const r = pr(p), af = Math.max(0, 1 - (performance.now() - (p.trig || 0)) / 300), sq = af * .3; cx.save(); cx.globalAlpha = a || 1; cx.translate(r.x + r.w / 2, r.y + r.h / 2); cx.rotate(p.rotation * Math.PI / 2); cx.fillStyle = 'rgba(0,0,0,.3)'; this.rr(-r.w / 2 + 2, -r.h / 2 + 2, r.w, r.h, 5); cx.fillStyle = PD.spring.dk; this.rr(-r.w / 2, -r.h / 2, r.w, r.h, 5); cx.strokeStyle = '#c98edc'; cx.lineWidth = 2.5; cx.beginPath(); const co = 4, ch = r.h * .55 * (1 - sq), cw = r.w * .45, sy2 = ch / 2; for (let i = 0; i <= co; i++) { const y = sy2 - ch * i / co, x = (i % 2 === 0 ? -1 : 1) * cw / 2; if (i === 0) cx.moveTo(0, y); else cx.lineTo(x, y); } cx.stroke(); cx.fillStyle = 'rgba(255,255,255,.4)'; cx.beginPath(); cx.moveTo(0, -r.h / 2 + 3); cx.lineTo(-5, -r.h / 2 + 9); cx.lineTo(5, -r.h / 2 + 9); cx.closePath(); cx.fill(); cx.restore(); }
    drawFan(p, a) { const cx = this.cx; const r = pr(p); cx.save(); cx.globalAlpha = a || 1; cx.translate(r.x + r.w / 2, r.y + r.h / 2); cx.rotate(p.rotation * Math.PI / 2); cx.fillStyle = 'rgba(0,0,0,.3)'; this.rr(-r.w / 2 + 2, -r.h / 2 + 2, r.w, r.h, 5); cx.fillStyle = PD.fan.dk; this.rr(-r.w / 2, -r.h / 2, r.w, r.h, 5); cx.save(); cx.rotate(this.game.anim * 8); cx.fillStyle = '#5dade2'; for (let i = 0; i < 3; i++) { cx.rotate(Math.PI * 2 / 3); cx.beginPath(); cx.ellipse(0, -6, 3, 8, 0, 0, Math.PI * 2); cx.fill(); } cx.restore(); cx.fillStyle = '#2c3e50'; cx.beginPath(); cx.arc(0, 0, 3, 0, Math.PI * 2); cx.fill(); cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(6, 0); cx.lineTo(r.w / 2 - 2, 0); cx.stroke(); cx.fillStyle = 'rgba(255,255,255,.35)'; cx.beginPath(); cx.moveTo(r.w / 2 - 2, 0); cx.lineTo(r.w / 2 - 6, -3); cx.lineTo(r.w / 2 - 6, 3); cx.closePath(); cx.fill(); cx.restore(); if (this.game.mode === 'test') { cx.save(); cx.globalAlpha = (a || 1) * .18; const ds = [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 0, dy: -1 }], d = ds[p.rotation]; cx.strokeStyle = '#87ceeb'; cx.lineWidth = 1; for (let i = 0; i < 5; i++) { const o = (this.game.anim * 130 + i * 28) % 140, pp = { dx: -d.dy, dy: d.dx }, sp = (i - 2) * 10; cx.beginPath(); cx.moveTo(r.x + r.w / 2 + d.dx * (r.w / 2 + o) + pp.dx * sp, r.y + r.h / 2 + d.dy * (r.h / 2 + o) + pp.dy * sp); cx.lineTo(r.x + r.w / 2 + d.dx * (r.w / 2 + o + 16) + pp.dx * sp, r.y + r.h / 2 + d.dy * (r.h / 2 + o + 16) + pp.dy * sp); cx.stroke(); } cx.restore(); } }
    drawBumper(p, a) { const cx = this.cx; const r = pr(p), cx2 = r.x + r.w / 2, cy2 = r.y + r.h / 2, bR = r.w / 2 - 2, ht = Math.max(0, 1 - (performance.now() - (p.hit || 0)) / 200); cx.save(); cx.globalAlpha = a || 1; if (ht > 0) { cx.save(); cx.globalAlpha = ht * .4; cx.fillStyle = '#ff69b4'; cx.beginPath(); cx.arc(cx2, cy2, bR + 6, 0, Math.PI * 2); cx.fill(); cx.restore(); } cx.fillStyle = 'rgba(0,0,0,.3)'; cx.beginPath(); cx.arc(cx2 + 2, cy2 + 2, bR, 0, Math.PI * 2); cx.fill(); const bg = cx.createRadialGradient(cx2 - 2, cy2 - 2, 1, cx2, cy2, bR); bg.addColorStop(0, '#ff85b8'); bg.addColorStop(.7, '#e84393'); bg.addColorStop(1, '#b83279'); cx.fillStyle = bg; cx.beginPath(); cx.arc(cx2, cy2, bR, 0, Math.PI * 2); cx.fill(); cx.strokeStyle = 'rgba(255,255,255,.25)'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(cx2, cy2, bR - 2, 0, Math.PI * 2); cx.stroke(); cx.fillStyle = 'rgba(255,255,255,.3)'; cx.beginPath(); cx.arc(cx2 - 2, cy2 - 3, 3, 0, Math.PI * 2); cx.fill(); cx.restore(); }
    drawPortal(p, a) {
        const cx = this.cx;
        const r = pr(p), cx2 = r.x + r.w / 2, cy2 = r.y + r.h / 2, pR = r.w / 2 - 3;
        const pts = this.game.pieces.filter(q => q.type === 'portal'), idx = pts.indexOf(p);
        let pi = 0, f = true, paired = false;
        if (idx >= 0) { pi = Math.floor(idx / 2); f = idx % 2 === 0; paired = f ? idx + 1 < pts.length : idx - 1 >= 0; } else { pi = Math.floor(pts.length / 2); f = pts.length % 2 === 0; paired = false; }
        const pCols = [['#4488ff', '#ff8844'], ['#44ff88', '#ff44aa'], ['#44ddff', '#ff4444'], ['#ffff44', '#aa44ff']], cols = pCols[((pi % pCols.length) + pCols.length) % pCols.length], col = f ? cols[0] : cols[1];
        cx.save(); cx.globalAlpha = a || 1; cx.save(); cx.globalAlpha = (a || 1) * .25; cx.fillStyle = col; cx.beginPath(); cx.arc(cx2, cy2, pR + 5, 0, Math.PI * 2); cx.fill(); cx.restore(); cx.fillStyle = '#1a1a2e'; cx.beginPath(); cx.arc(cx2, cy2, pR, 0, Math.PI * 2); cx.fill(); cx.save(); cx.translate(cx2, cy2); cx.rotate(this.game.anim * 3 * (f ? 1 : -1)); cx.strokeStyle = col; cx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { cx.beginPath(); cx.arc(0, 0, pR * (.3 + i * .2), i * Math.PI * 2 / 3, i * Math.PI * 2 / 3 + Math.PI * .7); cx.stroke(); } cx.restore(); if (paired) { cx.fillStyle = 'rgba(255,255,255,.35)'; cx.font = 'bold 8px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText((pi + 1) + (f ? 'A' : 'B'), cx2, cy2); } else { cx.fillStyle = 'rgba(255,255,255,.25)'; cx.font = '8px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('?', cx2, cy2); } cx.strokeStyle = col; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(cx2, cy2, pR, 0, Math.PI * 2); cx.stroke(); cx.restore();
    }
    drawConveyor(p, a) { const cx = this.cx; const r = pr(p); cx.save(); cx.globalAlpha = a || 1; cx.fillStyle = 'rgba(0,0,0,.3)'; this.rr(r.x + 2, r.y + 2, r.w, r.h, 4); const g = cx.createLinearGradient(r.x, r.y, r.x, r.y + r.h); g.addColorStop(0, '#fdcb6e'); g.addColorStop(1, '#c9a63a'); cx.fillStyle = g; this.rr(r.x, r.y, r.w, r.h, 4); cx.save(); cx.beginPath(); cx.rect(r.x, r.y, r.w, r.h); cx.clip(); const ds = [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 0, dy: -1 }], d = ds[p.rotation % 4], sp = 12, o = (this.game.anim * 80) % sp; cx.strokeStyle = 'rgba(100,70,0,.35)'; cx.lineWidth = 1.5; if (d.dx !== 0) { for (let x = -sp; x < r.w + sp; x += sp) { const ax = r.x + x + o * d.dx, ay = r.y + r.h / 2; cx.beginPath(); cx.moveTo(ax - 3 * d.dx, ay - 4); cx.lineTo(ax, ay); cx.lineTo(ax - 3 * d.dx, ay + 4); cx.stroke(); } } else { for (let y = -sp; y < r.h + sp; y += sp) { const ax = r.x + r.w / 2, ay = r.y + y + o * d.dy; cx.beginPath(); cx.moveTo(ax - 4, ay - 3 * d.dy); cx.lineTo(ax, ay); cx.lineTo(ax + 4, ay - 3 * d.dy); cx.stroke(); } } cx.restore(); cx.strokeStyle = 'rgba(255,255,255,.15)'; cx.lineWidth = 1; cx.strokeRect(r.x + .5, r.y + .5, r.w - 1, r.h - 1); cx.restore(); }
    drawBlackHole(p, a) {
        const cx = this.cx;
        const r = pr(p), cx2 = r.x + r.w / 2, cy2 = r.y + r.h / 2; cx.save(); cx.globalAlpha = a || 1;
        // Event Horizon
        const g = cx.createRadialGradient(cx2, cy2, r.w * .1, cx2, cy2, r.w * .6);
        g.addColorStop(0, '#000'); g.addColorStop(0.5, '#111'); g.addColorStop(1, 'transparent');
        cx.fillStyle = g; cx.beginPath(); cx.arc(cx2, cy2, r.w * .6, 0, Math.PI * 2); cx.fill();
        // Accretion Disk
        cx.save(); cx.translate(cx2, cy2); cx.rotate(this.game.anim * 2);
        cx.strokeStyle = 'rgba(100,0,200,0.6)'; cx.lineWidth = 2;
        for (let i = 0; i < 3; i++) { cx.beginPath(); cx.arc(0, 0, r.w * (.3 + i * .1), i, i + Math.PI); cx.stroke(); }
        cx.restore();
        // Singularity
        cx.fillStyle = '#000'; cx.beginPath(); cx.arc(cx2, cy2, r.w * .15, 0, Math.PI * 2); cx.fill();
        cx.strokeStyle = '#fff'; cx.lineWidth = 0.5; cx.stroke();
        cx.restore();
    }

    drawPiece(p, a) {
        const t = p.type;
        if (t === 'platform') this.drawPlatform(p, a);
        else if (t === 'ramp') this.drawRamp(p, a);
        else if (t === 'spring') this.drawSpring(p, a);
        else if (t === 'fan') this.drawFan(p, a);
        else if (t === 'bumper') this.drawBumper(p, a);
        else if (t === 'portal') this.drawPortal(p, a);
        else if (t === 'conveyor') this.drawConveyor(p, a);
        else if (t === 'blackhole') this.drawBlackHole(p, a);
    }

    getSkin() { return SKINS.find(s => s.id === this.game.activeSkin) || SKINS[0]; }

    drawBall() {
        const cx = this.cx;
        const skin = this.getSkin();
        if (this.game.mode !== 'test' && !this.game.lvlDone) { cx.save(); cx.globalAlpha = .4; cx.fillStyle = skin.c2; cx.beginPath(); cx.arc(this.sx(), this.sy(), BR, 0, Math.PI * 2); cx.fill(); cx.restore(); return; }
        if (this.game.dead) { cx.save(); cx.globalAlpha = .3 * Math.max(0, 1 - (performance.now() - this.game.deadT) / 1500); cx.fillStyle = '#f00'; cx.beginPath(); cx.arc(this.game.ball.x, this.game.ball.y, BR * 2, 0, Math.PI * 2); cx.fill(); cx.restore(); return; }
        // Trail
        for (let i = 0; i < this.game.trail.length; i++) {
            const t = this.game.trail[i], a = i / this.game.trail.length * .25;
            if (skin.id === 'rainbow') { cx.fillStyle = `hsla(${(this.game.anim * 200 + i * 20) % 360},100%,60%,${a})`; }
            else { cx.fillStyle = skin.tc + a + ')'; }
            cx.beginPath(); cx.arc(t.x, t.y, BR * .5 * (i / this.game.trail.length), 0, Math.PI * 2); cx.fill();
        }
        // Shadow
        cx.fillStyle = 'rgba(0,0,0,.3)'; cx.beginPath(); cx.arc(this.game.ball.x + 2, this.game.ball.y + 2, BR, 0, Math.PI * 2); cx.fill();
        // Gold glow
        if (skin.id === 'gold') { cx.save(); cx.globalAlpha = .15 + .05 * Math.sin(this.game.anim * 4); cx.fillStyle = '#ffd700'; cx.beginPath(); cx.arc(this.game.ball.x, this.game.ball.y, BR * 1.8, 0, Math.PI * 2); cx.fill(); cx.restore(); }
        // Shield glow
        if (this.game.shieldUp) { cx.save(); cx.globalAlpha = .2 + .08 * Math.sin(this.game.anim * 5); cx.strokeStyle = '#44aaff'; cx.lineWidth = 2; cx.beginPath(); cx.arc(this.game.ball.x, this.game.ball.y, BR + 4, 0, Math.PI * 2); cx.stroke(); cx.globalAlpha = .08; cx.fillStyle = '#44aaff'; cx.beginPath(); cx.arc(this.game.ball.x, this.game.ball.y, BR + 4, 0, Math.PI * 2); cx.fill(); cx.restore(); }
        // Ball body
        let c1, c2, c3;
        if (skin.id === 'rainbow') { const h = (this.game.anim * 120) % 360; c1 = `hsl(${h},100%,75%)`; c2 = `hsl(${h},100%,55%)`; c3 = `hsl(${h},100%,35%)`; }
        else { c1 = skin.c1; c2 = skin.c2; c3 = skin.c3; }
        const bg = cx.createRadialGradient(this.game.ball.x - 2, this.game.ball.y - 2, 1, this.game.ball.x, this.game.ball.y, BR);
        bg.addColorStop(0, c1); bg.addColorStop(.7, c2); bg.addColorStop(1, c3);
        cx.fillStyle = bg; cx.beginPath(); cx.arc(this.game.ball.x, this.game.ball.y, BR, 0, Math.PI * 2); cx.fill();
        // Highlight
        cx.fillStyle = 'rgba(255,255,255,.35)'; cx.beginPath(); cx.arc(this.game.ball.x - 2, this.game.ball.y - 3, 3, 0, Math.PI * 2); cx.fill();
        const ra = (this.game.ball.x + this.game.ball.y) * .12; cx.strokeStyle = 'rgba(255,255,255,.25)'; cx.lineWidth = 1; cx.beginPath(); cx.arc(this.game.ball.x, this.game.ball.y, BR * .5, ra, ra + Math.PI * .7); cx.stroke();
        // Smiley face
        if (skin.id === 'smiley') {
            cx.fillStyle = '#333'; cx.beginPath(); cx.arc(this.game.ball.x - 3, this.game.ball.y - 2, 1.5, 0, Math.PI * 2); cx.fill();
            cx.beginPath(); cx.arc(this.game.ball.x + 3, this.game.ball.y - 2, 1.5, 0, Math.PI * 2); cx.fill();
            cx.strokeStyle = '#333'; cx.lineWidth = 1; cx.beginPath(); cx.arc(this.game.ball.x, this.game.ball.y, 5, 0.2, Math.PI - 0.2); cx.stroke();
        }
        // Fire particles
        if (skin.id === 'fire' && this.game.mode === 'test' && !this.game.dead) {
            if (Math.random() < .35) { this.game.parts.push({ x: this.game.ball.x + (Math.random() - .5) * 4, y: this.game.ball.y + BR * .5, vx: (Math.random() - .5) * 30, vy: -40 - Math.random() * 60, life: .25 + Math.random() * .15, mx: .4, sz: 2 + Math.random() * 2, c: Math.random() > .5 ? '#ff4400' : '#ff8800' }); }
        }
        // Ice sparkles
        if (skin.id === 'ice' && this.game.mode === 'test' && !this.game.dead) {
            if (Math.random() < .2) { this.game.parts.push({ x: this.game.ball.x + (Math.random() - .5) * 8, y: this.game.ball.y + (Math.random() - .5) * 8, vx: (Math.random() - .5) * 40, vy: -20 - Math.random() * 30, life: .35 + Math.random() * .2, mx: .55, sz: 1 + Math.random() * 2, c: Math.random() > .5 ? '#aaddff' : '#ffffff' }); }
        }
    }

    drawParts() {
        const cx = this.cx;
        for (const p of this.game.parts) { cx.globalAlpha = Math.max(0, p.life / p.mx); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.sz, 0, Math.PI * 2); cx.fill(); }
        for (const c of this.game.confetti) { cx.save(); cx.globalAlpha = Math.min(1, c.life / c.mx * 2); cx.translate(c.x, c.y); cx.rotate(c.rot); cx.fillStyle = c.c; cx.fillRect(-c.sz / 2, -c.sz / 4, c.sz, c.sz / 2); cx.restore(); }
        cx.globalAlpha = 1;
    }

    drawGhost() {
        const cx = this.cx;
        if (!this.game.held || !this.game.mOn || this.game.mode === 'test') return;
        const p = snap(this.game.mx, this.game.my, this.game.held.type, this.game.held.rotation);
        const ok = canPl(this.game.held.type, p.col, p.row, this.game.held.rotation, null, this.game.pieces, this.game.level);
        const g = { type: this.game.held.type, col: p.col, row: p.row, rotation: this.game.held.rotation };
        this.drawPiece(g, .45);
        if (!ok) { const r = pr(g); cx.fillStyle = 'rgba(255,0,0,.18)'; cx.fillRect(r.x, r.y, r.w, r.h); }
    }

    drawComplete() {
        if (!this.game.lvlDone) return;
        const cx = this.cx;
        cx.save();
        cx.fillStyle = 'rgba(0,0,0,.5)';
        cx.fillRect(0, 0, CW, CH);
        const bw = 340, bh = 110, bx = (CW - bw) / 2, by = (CH - bh) / 2 - 10;
        cx.fillStyle = '#1a1a3e';
        this.rr(bx, by, bw, bh, 14);
        cx.strokeStyle = '#ffd700'; cx.lineWidth = 2; cx.strokeRect(bx, by, bw, bh);
        cx.fillStyle = '#ffd700'; cx.font = 'bold 24px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillText('Level Complete!', CW / 2, by + 28);
        const cc = this.game.coins.filter(Boolean).length;
        cx.fillStyle = '#aab'; cx.font = '14px sans-serif';
        cx.fillText('Coins: ' + cc + '/' + this.game.level.coins.length + '  |  +' + (cc * 10 + 100) + ' pts', CW / 2, by + 55);

        this.game.uiBtns = [];
        if (this.game.curLvl < this.game.LEVELS.length - 1) {
            const nx = CW / 2 - 50, ny = by + 72, nw = 100, nh = 28;
            cx.fillStyle = '#27ae60'; this.rr(nx, ny, nw, nh, 6);
            cx.fillStyle = '#fff'; cx.font = 'bold 12px sans-serif'; cx.fillText('Next Level', CW / 2, ny + 14);
            this.game.uiBtns.push({ x: nx, y: ny, w: nw, h: nh, a: () => this.game.loadLvl(this.game.curLvl + 1) });
        } else {
            cx.fillStyle = '#ffd700'; cx.font = 'bold 14px sans-serif'; cx.fillText('All levels complete!', CW / 2, by + 88);
        }
        cx.restore();
    }

    drawDeath() {
        if (!this.game.dead) return;
        const e = performance.now() - this.game.deadT;
        if (e > 1200) return;
        const cx = this.cx;
        cx.save();
        cx.globalAlpha = Math.max(0, 1 - e / 1200);
        cx.fillStyle = '#f44'; cx.font = 'bold 20px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillText('Oops!', CW / 2, CH / 2 - 25);
        cx.restore();
    }
}
