import { LEVELS } from '../data/Levels.js';
import { SKINS, UPGRADES } from '../data/ShopData.js';
import { CW, CH } from '../core/Constants.js';

export class UIManager {
    constructor(game) {
        this.game = game;
    }

    updateSidebar() {
        document.getElementById('levelNum').textContent = 'Level ' + (this.game.curLvl + 1) + '/' + LEVELS.length;
        document.getElementById('levelName').textContent = '"' + this.game.level.name + '"';
        document.getElementById('coinCount').textContent = this.game.coins.filter(Boolean).length + '/' + this.game.level.coins.length;
        document.getElementById('totalScore').textContent = 'Score: ' + this.game.score;
        document.querySelectorAll('.pb').forEach(b => b.classList.toggle('selected', this.game.held && this.game.held.type === b.dataset.type));

        // Controls
        const testBtn = document.getElementById('testBtn');
        if (this.game.mode === 'test') {
            testBtn.textContent = '\u25A0 Stop';
            testBtn.classList.add('active');
        } else {
            testBtn.textContent = '\u25B6 Test';
            testBtn.classList.remove('active');
        }
    }

    drawSelect(cx) {
        if (!this.game.showSelect) return;
        const G = this.game;
        cx.save(); cx.fillStyle = 'rgba(0,0,0,.7)'; cx.fillRect(0, 0, CW, CH); cx.fillStyle = '#fff'; cx.font = 'bold 22px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('Select Level', CW / 2, 70);
        G.uiBtns = [];
        for (let i = 0; i < LEVELS.length; i++) {
            const bx = CW / 2 - ((LEVELS.length * 60) / 2) + i * 60, by = 120, bw = 52, bh = 52, ul = i <= G.unlocked;
            cx.fillStyle = ul ? (i === G.curLvl ? '#3498db' : '#2c3e50') : '#1a1a2e';
            G.renderer.rr(bx, by, bw, bh, 8);
            cx.strokeStyle = G.completed.has(i) ? '#ffd700' : ul ? '#556' : '#333'; cx.lineWidth = 1.5; cx.strokeRect(bx, by, bw, bh);
            cx.fillStyle = ul ? '#fff' : '#444'; cx.font = 'bold 18px sans-serif'; cx.fillText('' + (i + 1), bx + bw / 2, by + bh / 2);
            if (G.completed.has(i)) { cx.fillStyle = '#ffd700'; cx.font = '10px sans-serif'; cx.fillText('\u2605', bx + bw / 2, by + bh - 7); }
            if (ul) G.uiBtns.push({ x: bx, y: by, w: bw, h: bh, a: (n => () => G.loadLvl(n))(i) });
        }
        for (let i = 0; i < LEVELS.length; i++) { cx.fillStyle = '#889'; cx.font = '8px sans-serif'; cx.fillText(LEVELS[i].name, CW / 2 - ((LEVELS.length * 60) / 2) + i * 60 + 26, 185); }
        const cb = CW / 2 - 35, ct = 198, cw2 = 70, ch2 = 24;
        cx.fillStyle = '#444'; G.renderer.rr(cb, ct, cw2, ch2, 5); cx.fillStyle = '#ccc'; cx.font = '11px sans-serif'; cx.fillText('Close', CW / 2, ct + 12);
        G.uiBtns.push({ x: cb, y: ct, w: cw2, h: ch2, a: () => { G.showSelect = false; } });
        cx.restore();
    }

    drawShop(cx) {
        if (!this.game.shopOpen) return;
        const G = this.game;
        cx.save(); cx.fillStyle = 'rgba(0,0,0,.75)'; cx.fillRect(0, 0, CW, CH);
        G.uiBtns = [];
        const pw = 560, ph = 420, px = (CW - pw) / 2, py = (CH - ph) / 2;
        // Panel bg
        cx.fillStyle = '#1a1a3e'; G.renderer.rr(px, py, pw, ph, 14);
        cx.strokeStyle = '#ffd700'; cx.lineWidth = 2; cx.strokeRect(px, py, pw, ph);
        // Title
        cx.fillStyle = '#ffd700'; cx.font = 'bold 22px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillText('SHOP', CW / 2, py + 28);
        cx.fillStyle = '#aab'; cx.font = '13px sans-serif';
        cx.fillText('You have ' + G.score + ' pts', CW / 2, py + 50);
        // Divider
        cx.fillStyle = 'rgba(255,255,255,.08)'; cx.fillRect(px + 20, py + 65, pw - 40, 1);
        cx.fillRect(px + pw / 2, py + 75, 1, ph - 120);

        // === LEFT: Ball Skins ===
        const lx = px + 20, ly = py + 75, lw = pw / 2 - 30;
        cx.fillStyle = '#ffd700'; cx.font = 'bold 13px sans-serif'; cx.textAlign = 'left'; cx.textBaseline = 'middle';
        cx.fillText('Ball Skins', lx, ly + 8);
        for (let i = 0; i < SKINS.length; i++) {
            const s = SKINS[i], iy = ly + 28 + i * 50;
            const owned = G.ownedSkins.includes(s.id), active = G.activeSkin === s.id;
            // Ball preview
            let pc1 = s.c1, pc2 = s.c2, pc3 = s.c3;
            if (s.id === 'rainbow') { const h = (G.anim * 120) % 360; pc1 = `hsl(${h},100%,75%)`; pc2 = `hsl(${h},100%,55%)`; pc3 = `hsl(${h},100%,35%)`; }
            const bg = cx.createRadialGradient(lx + 14, iy + 12, 1, lx + 16, iy + 14, 12);
            bg.addColorStop(0, pc1); bg.addColorStop(.7, pc2); bg.addColorStop(1, pc3);
            cx.fillStyle = bg; cx.beginPath(); cx.arc(lx + 16, iy + 14, 12, 0, Math.PI * 2); cx.fill();
            if (s.id === 'smiley') {
                cx.fillStyle = '#333'; cx.beginPath(); cx.arc(lx + 13, iy + 12, 1.5, 0, Math.PI * 2); cx.fill();
                cx.beginPath(); cx.arc(lx + 19, iy + 12, 1.5, 0, Math.PI * 2); cx.fill();
                cx.strokeStyle = '#333'; cx.lineWidth = 1; cx.beginPath(); cx.arc(lx + 16, iy + 14, 4, 0.2, Math.PI - 0.2); cx.stroke();
            }
            // Name
            cx.fillStyle = '#fff'; cx.font = '12px sans-serif'; cx.textAlign = 'left';
            cx.fillText(s.name, lx + 35, iy + 10);
            // Status / button
            if (active) {
                cx.fillStyle = '#ffd700'; cx.font = 'bold 10px sans-serif'; cx.fillText('ACTIVE', lx + 35, iy + 24);
            } else if (owned) {
                const bx2 = lx + lw - 55, by2 = iy + 4, bw2 = 55, bh2 = 22;
                cx.fillStyle = '#3498db'; G.renderer.rr(bx2, by2, bw2, bh2, 4);
                cx.fillStyle = '#fff'; cx.font = 'bold 10px sans-serif'; cx.textAlign = 'center';
                cx.fillText('Equip', bx2 + bw2 / 2, by2 + bh2 / 2); cx.textAlign = 'left';
                G.uiBtns.push({ x: bx2, y: by2, w: bw2, h: bh2, a: (id => () => { G.activeSkin = id; G.saveGame(); })(s.id) });
            } else {
                cx.fillStyle = '#889'; cx.font = '10px sans-serif'; cx.fillText(s.cost + ' pts', lx + 35, iy + 24);
                const canBuy = G.score >= s.cost;
                const bx2 = lx + lw - 50, by2 = iy + 4, bw2 = 50, bh2 = 22;
                cx.fillStyle = canBuy ? '#27ae60' : '#333'; G.renderer.rr(bx2, by2, bw2, bh2, 4);
                cx.fillStyle = canBuy ? '#fff' : '#666'; cx.font = 'bold 10px sans-serif'; cx.textAlign = 'center';
                cx.fillText('Buy', bx2 + bw2 / 2, by2 + bh2 / 2); cx.textAlign = 'left';
                if (canBuy) G.uiBtns.push({
                    x: bx2, y: by2, w: bw2, h: bh2, a: (sk => () => {
                        G.score -= sk.cost; G.ownedSkins.push(sk.id); G.activeSkin = sk.id; G.updUI(); G.saveGame();
                        for (let j = 0; j < 12; j++) {
                            const a2 = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 100;
                            G.parts.push({ x: CW / 2, y: CH / 2, vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp, life: .5, mx: .5, sz: 3, c: '#ffd700' });
                        }
                    })(s)
                });
            }
        }

        // === RIGHT: Upgrades ===
        const rx = px + pw / 2 + 15, ry = py + 75, rw = pw / 2 - 35;
        cx.fillStyle = '#ffd700'; cx.font = 'bold 13px sans-serif'; cx.textAlign = 'left';
        cx.fillText('Upgrades', rx, ry + 8);
        for (let i = 0; i < UPGRADES.length; i++) {
            const u = UPGRADES[i], iy = ry + 28 + i * 58;
            const owned = G.ownedUP.has(u.id);
            // Color dot
            cx.fillStyle = u.col; cx.beginPath(); cx.arc(rx + 10, iy + 14, 8, 0, Math.PI * 2); cx.fill();
            if (owned) { cx.fillStyle = '#fff'; cx.font = 'bold 10px sans-serif'; cx.textAlign = 'center'; cx.fillText('\u2713', rx + 10, iy + 15); cx.textAlign = 'left'; }
            // Name + desc
            cx.fillStyle = '#fff'; cx.font = '12px sans-serif'; cx.textAlign = 'left';
            cx.fillText(u.name, rx + 24, iy + 10);
            cx.fillStyle = '#778'; cx.font = '10px sans-serif';
            cx.fillText(u.desc, rx + 24, iy + 24);
            // Button
            if (owned) {
                cx.fillStyle = '#ffd700'; cx.font = 'bold 10px sans-serif'; cx.fillText('OWNED', rx + 24, iy + 38);
            } else {
                cx.fillStyle = '#889'; cx.font = '10px sans-serif'; cx.fillText(u.cost + ' pts', rx + 24, iy + 38);
                const canBuy = G.score >= u.cost;
                const bx2 = rx + rw - 50, by2 = iy + 6, bw2 = 50, bh2 = 22;
                cx.fillStyle = canBuy ? '#27ae60' : '#333'; G.renderer.rr(bx2, by2, bw2, bh2, 4);
                cx.fillStyle = canBuy ? '#fff' : '#666'; cx.font = 'bold 10px sans-serif'; cx.textAlign = 'center';
                cx.fillText('Buy', bx2 + bw2 / 2, by2 + bh2 / 2); cx.textAlign = 'left';
                if (canBuy) G.uiBtns.push({
                    x: bx2, y: by2, w: bw2, h: bh2, a: (up => () => {
                        G.score -= up.cost; G.ownedUP.add(up.id); G.applyUpgrades(); G.updUI(); G.saveGame();
                        for (let j = 0; j < 15; j++) {
                            const a2 = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 120;
                            G.parts.push({ x: CW / 2, y: CH / 2, vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp, life: .6, mx: .6, sz: 3 + Math.random() * 2, c: up.col });
                        }
                    })(u)
                });
            }
        }

        // Close button
        const cbx = CW / 2 - 40, cby = py + ph - 42, cbw = 80, cbh = 28;
        cx.fillStyle = '#444'; G.renderer.rr(cbx, cby, cbw, cbh, 6);
        cx.fillStyle = '#ccc'; cx.font = 'bold 12px sans-serif'; cx.textAlign = 'center';
        cx.fillText('Close', CW / 2, cby + 14);
        G.uiBtns.push({ x: cbx, y: cby, w: cbw, h: cbh, a: () => { G.shopOpen = false; } });

        cx.restore();
    }

    drawTitle(cx) {
        if (!this.game.showTitle) return;
        const G = this.game;
        cx.save();
        // Darken background
        cx.fillStyle = 'rgba(10,10,30,.92)'; cx.fillRect(0, 0, CW, CH);

        // Animated floating balls in background
        for (let i = 0; i < 8; i++) {
            const bx = CW * .1 + ((G.anim * 30 + i * 110) % (CW * .8)), by = CH * .25 + Math.sin(G.anim * 1.5 + i * 1.8) * 60 + i * 25;
            const hue = (G.anim * 40 + i * 45) % 360;
            cx.globalAlpha = .12 + .04 * Math.sin(G.anim * 2 + i);
            cx.fillStyle = `hsl(${hue},80%,60%)`;
            cx.beginPath(); cx.arc(bx, by, 6 + Math.sin(G.anim + i) * 2, 0, Math.PI * 2); cx.fill();
        }
        cx.globalAlpha = 1;

        // Title glow
        const glow = .15 + .06 * Math.sin(G.anim * 2);
        cx.save(); cx.globalAlpha = glow; cx.fillStyle = '#ffd700';
        cx.beginPath(); cx.arc(CW / 2, CH * .32, 90, 0, Math.PI * 2); cx.fill(); cx.restore();

        // Title text
        cx.fillStyle = '#ffd700'; cx.font = 'bold 42px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillText('Ball Puzzle', CW / 2, CH * .3);

        // Subtitle
        cx.fillStyle = '#7fa4d4'; cx.font = '15px sans-serif';
        cx.fillText('A Rube Goldberg Puzzle Game', CW / 2, CH * .3 + 36);

        // Animated demo ball bouncing
        const dby = CH * .55 + Math.abs(Math.sin(G.anim * 2.5)) * -35;
        const skin = G.renderer.getSkin(); // Using renderer helper
        let bc1 = skin.c1, bc2 = skin.c2, bc3 = skin.c3;
        if (skin.id === 'rainbow') { const h = (G.anim * 120) % 360; bc1 = `hsl(${h},100%,75%)`; bc2 = `hsl(${h},100%,55%)`; bc3 = `hsl(${h},100%,35%)`; }
        cx.fillStyle = 'rgba(0,0,0,.3)'; cx.beginPath(); cx.arc(CW / 2 + 2, dby + 2, 14, 0, Math.PI * 2); cx.fill();
        const dbg = cx.createRadialGradient(CW / 2 - 2, dby - 2, 1, CW / 2, dby, 14);
        dbg.addColorStop(0, bc1); dbg.addColorStop(.7, bc2); dbg.addColorStop(1, bc3);
        cx.fillStyle = dbg; cx.beginPath(); cx.arc(CW / 2, dby, 14, 0, Math.PI * 2); cx.fill();
        cx.fillStyle = 'rgba(255,255,255,.35)'; cx.beginPath(); cx.arc(CW / 2 - 3, dby - 4, 3.5, 0, Math.PI * 2); cx.fill();

        // Play button
        const pbw = 160, pbh = 44, pbx = CW / 2 - pbw / 2, pby = CH * .7;
        const pulse = 1 + .03 * Math.sin(G.anim * 4);
        cx.save(); cx.translate(CW / 2, pby + pbh / 2); cx.scale(pulse, pulse); cx.translate(-CW / 2, -pby - pbh / 2);
        cx.fillStyle = '#27ae60'; G.renderer.rr(pbx, pby, pbw, pbh, 10);
        cx.fillStyle = '#fff'; cx.font = 'bold 20px sans-serif';
        cx.fillText('Play', CW / 2, pby + pbh / 2);
        cx.restore();
        G.uiBtns = [{ x: pbx, y: pby, w: pbw, h: pbh, a: () => { G.showTitle = false; G.uiBtns = []; } }];

        // Version/credit
        cx.fillStyle = '#445'; cx.font = '10px sans-serif';
        cx.fillText('Click Play to start!', CW / 2, CH * .86);

        cx.restore();
    }
}
