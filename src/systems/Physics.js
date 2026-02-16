import { GRAV, BNC, SFRIC, BR, SPRING_V, FAN_F, CONV_F, SUBS, BH_FORCE, BH_R, PAD, COLS, ROWS, CELL } from '../core/Constants.js';
import { pr, rEdg, oR } from '../entities/Piece.js';

export class Physics {
    constructor(game) {
        this.game = game;
    }

    update(dt) {
        if (this.game.mode !== 'test' || this.game.lvlDone) return;

        // Dead check
        if (this.game.dead) {
            if (performance.now() - this.game.deadT > 1500) this.game.respawn();
            this.game.updParts(dt);
            return;
        }

        const sub = dt / SUBS;
        for (let s = 0; s < SUBS; s++) {
            const b = this.game.ball;
            b.vy += this.game.grav * sub;
            b.vx *= .9998;
            b.vy *= .9998;
            b.x += b.vx * sub;
            b.y += b.vy * sub;

            this.resWalls();
            this.resObs();
            this.resPieces();
            this.applyFans(sub);
            this.applyConveyors(sub);
        }

        if (Math.abs(this.game.ball.vx) < 1.2) this.game.ball.vx = 0;

        // Trail
        this.game.trail.push({ x: this.game.ball.x, y: this.game.ball.y });
        if (this.game.trail.length > 25) this.game.trail.shift();

        this.checkHazards();
        this.checkCoins();
        this.game.updGlass();
        this.checkPortals();

        // Goal Check
        const gx = PAD + (this.game.level.goal.c + .5) * CELL;
        const gy = PAD + (this.game.level.goal.r + .5) * CELL;
        if (!this.game.dead && Math.hypot(this.game.ball.x - gx, this.game.ball.y - gy) < 18 + BR - 4) {
            this.game.levelComplete(gx, gy);
        }

        this.game.updParts(dt);
    }

    // --- Collision Helpers ---
    cSeg(px, py, ax, ay, bx, by) {
        const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
        if (l2 < .01) return { x: ax, y: ay };
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
        return { x: ax + t * dx, y: ay + t * dy };
    }

    hitSeg(ax, ay, bx, by, bn, fr) {
        const b = this.game.ball;
        const c = this.cSeg(b.x, b.y, ax, ay, bx, by);
        let dx = b.x - c.x, dy = b.y - c.y;
        const d = Math.sqrt(dx * dx + dy * dy);

        if (d < BR && d > .001) {
            const nx = dx / d, ny = dy / d;
            b.x += nx * (BR - d);
            b.y += ny * (BR - d);
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
                b.vx -= (1 + bn) * vn * nx;
                b.vy -= (1 + bn) * vn * ny;
                const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty;
                b.vx -= (fr || SFRIC) * vt * tx;
                b.vy -= (fr || SFRIC) * vt * ty;
            }
            this.game.spHit(c.x, c.y, nx, ny);
            return true;
        }
        return false;
    }

    hitBox(r, bn) {
        const b = this.game.ball;
        const cx2 = Math.max(r.x, Math.min(b.x, r.x + r.w));
        const cy2 = Math.max(r.y, Math.min(b.y, r.y + r.h));
        let dx = b.x - cx2, dy = b.y - cy2, d = Math.sqrt(dx * dx + dy * dy);

        if (d >= BR) return false;

        if (d < .001) {
            const dL = b.x - r.x, dR = r.x + r.w - b.x, dT = b.y - r.y, dB = r.y + r.h - b.y;
            const m = Math.min(dL, dR, dT, dB);
            if (m === dL) { dx = -1; dy = 0; d = dL; }
            else if (m === dR) { dx = 1; dy = 0; d = dR; }
            else if (m === dT) { dx = 0; dy = -1; d = dT; }
            else { dx = 0; dy = 1; d = dB; }
            b.x += dx * (BR + d); b.y += dy * (BR + d);
        } else {
            const nx = dx / d, ny = dy / d;
            b.x += nx * (BR - d); b.y += ny * (BR - d);
            dx = nx; dy = ny;
        }

        const vn = b.vx * dx + b.vy * dy;
        if (vn < 0) {
            const bnc = bn != null ? bn : this.game.bnc;
            b.vx -= (1 + bnc) * vn * dx;
            b.vy -= (1 + bnc) * vn * dy;
            const tx = -dy, ty = dx, vt = b.vx * tx + b.vy * ty;
            b.vx -= SFRIC * vt * tx;
            b.vy -= SFRIC * vt * ty;
        }
        this.game.spHit(cx2, cy2, dx, dy);
        return true;
    }

    // --- Resolution ---
    resWalls() {
        const L2 = PAD, R = PAD + COLS * CELL, T = PAD, B = PAD + ROWS * CELL;
        const b = this.game.ball;
        if (b.x - BR < L2) { b.x = L2 + BR; if (b.vx < 0) { b.vx *= -this.game.bnc; this.game.spHit(L2, b.y, 1, 0); } }
        if (b.x + BR > R) { b.x = R - BR; if (b.vx > 0) { b.vx *= -this.game.bnc; this.game.spHit(R, b.y, -1, 0); } }
        if (b.y - BR < T) { b.y = T + BR; if (b.vy < 0) { b.vy *= -this.game.bnc; this.game.spHit(b.x, T, 0, 1); } }
        if (b.y + BR > B) { b.y = B - BR; if (b.vy > 0) { b.vy *= -this.game.bnc; this.game.spHit(b.x, B, 0, -1); } }
    }

    resObs() {
        for (const w of this.game.level.walls) this.hitBox(oR(w), this.game.bnc);
        for (let i = 0; i < this.game.level.glass.length; i++) {
            const g = this.game.glassHP[i];
            if (g.s === 'gone') continue;
            if (this.hitBox(oR(this.game.level.glass[i]), this.game.bnc * .7) && g.s === 'ok') {
                g.s = 'crack';
                g.t = performance.now();
            }
        }
    }

    resPieces() {
        const b = this.game.ball;
        for (const p of this.game.pieces) {
            const r = pr(p);
            if (p.type === 'platform') {
                this.hitBox({ x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 }, this.game.bnc);
            } else if (p.type === 'ramp') {
                for (const [a, b2] of rEdg(p)) this.hitSeg(a[0], a[1], b2[0], b2[1], this.game.bnc * .85, SFRIC * .6);
            } else if (p.type === 'fan') {
                this.hitBox({ x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 }, this.game.bnc);
            } else if (p.type === 'conveyor') {
                this.hitBox({ x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 }, this.game.bnc * .6);
            } else if (p.type === 'spring') {
                if (this.hitBox({ x: r.x + 2, y: r.y + 2, w: r.w - 4, h: r.h - 4 }, .05)) {
                    const now = performance.now(), last = this.game.springCD.get(p) || 0;
                    if (now - last > 250) {
                        this.game.springCD.set(p, now);
                        p.trig = now;
                        const ds = [{ vx: 0, vy: -SPRING_V }, { vx: SPRING_V, vy: 0 }, { vx: 0, vy: SPRING_V }, { vx: -SPRING_V, vy: 0 }];
                        const d = ds[p.rotation];
                        b.vx = b.vx * .3 + d.vx;
                        b.vy = b.vy * .3 + d.vy;
                        this.game.spSpring(b.x, b.y, p.rotation);
                    }
                }
            } else if (p.type === 'bumper') {
                const cx2 = r.x + r.w / 2, cy2 = r.y + r.h / 2, bR = r.w / 2 - 2;
                const dx = b.x - cx2, dy = b.y - cy2, d = Math.sqrt(dx * dx + dy * dy), minD = BR + bR;
                if (d < minD && d > .001) {
                    const nx = dx / d, ny = dy / d;
                    b.x = cx2 + nx * minD;
                    b.y = cy2 + ny * minD;
                    const vn = b.vx * nx + b.vy * ny;
                    b.vx -= (1 + 1.3) * vn * nx;
                    b.vy -= (1 + 1.3) * vn * ny;
                    const spd = Math.hypot(b.vx, b.vy);
                    if (spd < 250) { b.vx = nx * 250; b.vy = ny * 250; }
                    p.hit = performance.now();
                    this.game.spBumper(b.x, b.y, nx, ny);
                }
            } else if (p.type === 'blackhole') {
                const r = pr(p);
                const cx2 = r.x + r.w / 2, cy2 = r.y + r.h / 2;
                const dx = cx2 - b.x, dy = cy2 - b.y, dist2 = dx * dx + dy * dy;
                if (dist2 < BH_R * BH_R && dist2 > 100) {
                    const f = BH_FORCE / dist2, d = Math.sqrt(dist2);
                    b.vx += dx / d * f * (1 / 60);
                    b.vy += dy / d * f * (1 / 60);
                    if (d < BR + 10) { this.game.kill(); return; }
                }
            }
        }
    }

    applyFans(dt) {
        for (const p of this.game.pieces) {
            if (p.type !== 'fan') continue;
            const r = pr(p), cx2 = r.x + r.w / 2, cy2 = r.y + r.h / 2;
            const ds = [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 0, dy: -1 }];
            const d = ds[p.rotation];
            let zx, zy, zw, zh;
            if (d.dx !== 0) { zx = d.dx > 0 ? r.x + r.w : r.x - 140; zy = cy2 - 30; zw = 140; zh = 60; }
            else { zx = cx2 - 30; zy = d.dy > 0 ? r.y + r.h : r.y - 140; zw = 60; zh = 140; }
            const b = this.game.ball;
            if (b.x > zx && b.x < zx + zw && b.y > zy && b.y < zy + zh) {
                b.vx += d.dx * FAN_F * dt;
                b.vy += d.dy * FAN_F * dt;
            }
        }
    }

    applyConveyors(dt) {
        for (const p of this.game.pieces) {
            if (p.type !== 'conveyor') continue;
            const r = pr(p);
            const b = this.game.ball;
            const cx2 = Math.max(r.x, Math.min(b.x, r.x + r.w)), cy2 = Math.max(r.y, Math.min(b.y, r.y + r.h));
            if (Math.hypot(b.x - cx2, b.y - cy2) < BR + 2) {
                const ds = [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 0, dy: -1 }];
                const d = ds[p.rotation % 4];
                b.vx += d.dx * CONV_F * dt;
                b.vy += d.dy * CONV_F * dt;
            }
        }
    }

    checkPortals() {
        if (this.game.dead) return;
        const now = performance.now();
        if (now - this.game.teleCD < 400) return;
        const pts = this.game.pieces.filter(p => p.type === 'portal');
        const b = this.game.ball;
        for (let i = 0; i < pts.length - 1; i += 2) {
            const a = pr(pts[i]), b2 = pr(pts[i + 1]);
            const ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx2 = b2.x + b2.w / 2, by2 = b2.y + b2.h / 2;
            if (Math.hypot(b.x - ax, b.y - ay) < BR + 10) { b.x = bx2; b.y = by2; this.game.teleCD = now; this.game.spTele(ax, ay); this.game.spTele(bx2, by2); return; }
            if (Math.hypot(b.x - bx2, b.y - by2) < BR + 10) { b.x = ax; b.y = ay; this.game.teleCD = now; this.game.spTele(bx2, by2); this.game.spTele(ax, ay); return; }
        }
    }

    checkHazards() {
        if (this.game.dead) return;
        const b = this.game.ball;
        for (const lv of this.game.level.lava) { const r = oR(lv); if (b.x > r.x && b.x < r.x + r.w && b.y + BR > r.y && b.y < r.y + r.h) { this.game.kill(); return; } }
        for (const ls of this.game.level.lasers) {
            let ax, ay, bx2, by2;
            if (ls.type === 'h') { ax = PAD + ls.c1 * CELL; ay = PAD + ls.r * CELL; bx2 = PAD + ls.c2 * CELL; by2 = ay; }
            else { ax = PAD + ls.c * CELL; ay = PAD + ls.r1 * CELL; bx2 = ax; by2 = PAD + ls.r2 * CELL; }
            const c = this.cSeg(b.x, b.y, ax, ay, bx2, by2); if (Math.hypot(b.x - c.x, b.y - c.y) < BR + 3) { this.game.kill(); return; }
        }
    }

    checkCoins() {
        const magR = this.game.ownedUP.has('magnet') ? BR + 24 : BR + 12;
        const b = this.game.ball;
        for (let i = 0; i < this.game.level.coins.length; i++) {
            if (this.game.coins[i]) continue;
            const cx2 = PAD + (this.game.level.coins[i].c + .5) * CELL, cy2 = PAD + (this.game.level.coins[i].r + .5) * CELL;
            if (Math.hypot(b.x - cx2, b.y - cy2) < magR) {
                this.game.coins[i] = true;
                this.game.score += 10;
                this.game.spCoin(cx2, cy2);
                this.game.updUI();
                this.game.saveGame();
            }
        }
    }
}
