import { LEVELS } from '../data/Levels.js';
import { GRAV, BNC, PAD, CELL, COLS, ROWS, BR, SUBS } from '../core/Constants.js';
import { Physics } from '../systems/Physics.js';
import { Renderer } from '../systems/Renderer.js';
import { Input } from '../core/Input.js';
import { UIManager } from '../ui/UIManager.js';

export class Game {
    constructor() {
        console.log('Game constructor running');
        this.curLvl = 0;
        this.score = 0;
        this.unlocked = 0;
        this.completed = new Set();
        this.pieces = [];
        this.ball = { x: 0, y: 0, vx: 0, vy: 0 };
        this.mode = 'build';
        this.held = null;
        this.mx = -200;
        this.my = -200;
        this.mOn = false;
        this.trail = [];
        this.parts = [];
        this.confetti = [];
        this.lvlDone = false;
        this.dead = false;
        this.deadT = 0;
        this.teleCD = 0;
        this.anim = 0;
        this.springCD = new WeakMap();
        this.coins = [];
        this.glassHP = [];
        this.showSelect = false;
        this.uiBtns = [];
        this.shopOpen = false;
        this.ownedSkins = ['default'];
        this.activeSkin = 'default';
        this.ownedUP = new Set();
        this.shieldUp = false;
        this.showTitle = true;
        this.grav = GRAV;
        this.bnc = BNC;

        // Modules
        const canvas = document.getElementById('game');
        this.renderer = new Renderer(this, canvas);
        this.physics = new Physics(this);
        this.input = new Input(this, canvas);
        this.ui = new UIManager(this);

        this.lt = 0;

        // Bind methods to this
        this.loop = this.loop.bind(this);
        this.toggleTest = this.toggleTest.bind(this);
        this.resetTest = this.resetTest.bind(this);
        this.showLevels = this.showLevels.bind(this);
        this.toggleShop = this.toggleShop.bind(this);

        // Expose global functions for UI buttons (onclick in HTML removed, now handled by Input/UI logic, 
        // but sidebar buttons use onclick in original HTML. 
        // Wait, I refactored sidebar buttons to use event listeners in Input.js or UIManager.js?
        // In Input.js I added listeners for .pb. 
        // The top buttons #testBtn, #levelsBtn etc need listeners too.
        this.bindUIButtons();
    }

    bindUIButtons() {
        // These elements exist in index.html (or ball-puzzle.html)
        // I need to ensure main.js runs AFTER DOM load.
        document.getElementById('testBtn').addEventListener('click', this.toggleTest);
        document.getElementById('resetBtn').addEventListener('click', this.resetTest);
        document.getElementById('levelsBtn').addEventListener('click', this.showLevels);
        document.getElementById('shopBtn').addEventListener('click', this.toggleShop);
    }

    async init() {
        this.loadGame();
        this.loadLvl(0);
        requestAnimationFrame(this.loop);
    }

    loop(t) {
        const dt = Math.min((t - this.lt) / 1000, .05);
        this.lt = t;
        this.anim += dt;
        this.physics.update(dt);
        if (this.mode !== 'test') this.updParts(dt);
        this.renderer.draw();
        requestAnimationFrame(this.loop);
    }

    //State Management
    saveGame() {
        try {
            localStorage.setItem('ballpuzzle', JSON.stringify({
                score: this.score,
                unlocked: this.unlocked,
                completed: [...this.completed],
                ownedSkins: this.ownedSkins,
                activeSkin: this.activeSkin,
                ownedUP: [...this.ownedUP]
            }));
        } catch (e) { }
    }

    loadGame() {
        try {
            const d = JSON.parse(localStorage.getItem('ballpuzzle'));
            if (d) {
                this.score = d.score || 0;
                this.unlocked = d.unlocked || 0;
                this.completed = new Set(d.completed || []);
                this.ownedSkins = d.ownedSkins || ['default'];
                this.activeSkin = d.activeSkin || 'default';
                this.ownedUP = new Set(d.ownedUP || []);
                this.applyUpgrades();
            }
        } catch (e) { }
    }

    applyUpgrades() {
        this.grav = this.ownedUP.has('feather') ? GRAV * 0.7 : GRAV;
        this.bnc = this.ownedUP.has('bounce') ? BNC * 1.5 : BNC;
    }

    get level() { return LEVELS[this.curLvl]; }
    get LEVEL_COUNT() { return LEVELS.length; } // Helper for UI
    get LEVELS() { return LEVELS; } // Helper for UI

    loadLvl(n) {
        this.curLvl = n;
        this.pieces = [];
        this.held = null;
        this.mode = 'build';
        this.resetBall();
        this.trail = [];
        this.parts = [];
        this.confetti = [];
        this.lvlDone = false;
        this.dead = false;
        this.teleCD = 0;
        this.springCD = new WeakMap();
        this.coins = this.level.coins.map(() => false);
        this.glassHP = this.level.glass.map(() => ({ s: 'ok', t: 0 }));
        this.showSelect = false;
        this.shopOpen = false;
        this.uiBtns = [];
        this.updUI();
    }

    resetBall() {
        const sx = PAD + (this.level.start.c + .5) * CELL;
        const sy = PAD + (this.level.start.r + .5) * CELL;
        this.ball = { x: sx, y: sy, vx: 0, vy: 0 };
    }

    updUI() {
        this.ui.updateSidebar();
    }

    toggleTest() {
        if (this.showTitle || this.showSelect || this.shopOpen) return;
        if (this.mode === 'build') {
            this.mode = 'test';
            this.resetBall();
            this.trail = []; this.parts = []; this.confetti = [];
            this.lvlDone = false; this.dead = false; this.teleCD = 0;
            this.coins = this.level.coins.map(() => false);
            this.glassHP = this.level.glass.map(() => ({ s: 'ok', t: 0 }));
            this.springCD = new WeakMap();
            this.held = null;
            this.shieldUp = this.ownedUP.has('shield');
            this.applyUpgrades();
            this.updUI();
        } else this.resetTest();
    }

    resetTest() {
        this.mode = 'build';
        this.resetBall();
        this.trail = []; this.parts = []; this.confetti = [];
        this.lvlDone = false; this.dead = false;
        this.coins = this.level.coins.map(() => false);
        this.glassHP = this.level.glass.map(() => ({ s: 'ok', t: 0 }));
        this.springCD = new WeakMap();
        this.held = null;
        this.updUI();
    }

    showLevels() {
        this.showSelect = !this.showSelect;
        if (this.showSelect) this.shopOpen = false;
        this.uiBtns = [];
    }

    toggleShop() {
        this.shopOpen = !this.shopOpen;
        if (this.shopOpen) this.showSelect = false;
        this.uiBtns = [];
    }

    // Helpers delegated to Game from Physics/others
    updGlass() {
        const now = performance.now(), dur = this.ownedUP.has('tough') ? 2400 : 1200;
        for (let i = 0; i < this.glassHP.length; i++) {
            if (this.glassHP[i].s === 'crack' && now - this.glassHP[i].t > dur) {
                this.glassHP[i].s = 'gone';
                const r = { x: PAD + this.level.glass[i].c * CELL, y: PAD + this.level.glass[i].r * CELL, w: this.level.glass[i].w * CELL, h: 1 * CELL }; // Simplified oR
                this.spGlass(r.x + r.w / 2, r.y + r.h / 2);
            }
        }
    }

    levelComplete(gx, gy) {
        this.lvlDone = true;
        this.score += 100;
        this.completed.add(this.curLvl);
        if (this.curLvl + 1 > this.unlocked && this.curLvl + 1 < LEVELS.length) this.unlocked = this.curLvl + 1;
        this.spConfetti(gx, gy);
        this.updUI();
        this.saveGame();
    }

    kill() {
        if (this.shieldUp) {
            this.shieldUp = false;
            for (let i = 0; i < 15; i++) {
                const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 150;
                this.parts.push({ x: this.ball.x, y: this.ball.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .5, mx: .5, sz: 3 + Math.random() * 2, c: i % 2 ? '#44aaff' : '#88ddff' });
            }
            return;
        }
        this.dead = true;
        this.deadT = performance.now();
        for (let i = 0; i < 20; i++) {
            const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 200;
            this.parts.push({ x: this.ball.x, y: this.ball.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .6 + Math.random() * .4, mx: 1, sz: 3 + Math.random() * 3, c: i % 2 ? '#f44' : '#f80' });
        }
    }

    respawn() {
        this.dead = false;
        this.resetBall();
        this.trail = [];
        this.glassHP = this.level.glass.map(() => ({ s: 'ok', t: 0 }));
        this.shieldUp = this.ownedUP.has('shield');
    }

    // Particle Spawners
    spHit(x, y, nx, ny) { if (Math.abs(this.ball.vx) + Math.abs(this.ball.vy) < 50) return; for (let i = 0; i < 3; i++) { const a = Math.atan2(ny, nx) + (Math.random() - .5) * 1.5, s = 50 + Math.random() * 100; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .3, mx: .5, sz: 2 + Math.random() * 2, c: '#fa4' }); } }
    spSpring(x, y, r) { const ds = [{ dx: 0, dy: -1 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }], d = ds[r]; for (let i = 0; i < 8; i++) { const a = Math.atan2(d.dy, d.dx) + (Math.random() - .5), s = 100 + Math.random() * 200; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .4 + Math.random() * .3, mx: .7, sz: 2 + Math.random() * 3, c: '#d4af' }); } }
    spBumper(x, y, nx, ny) { for (let i = 0; i < 6; i++) { const a = Math.atan2(ny, nx) + (Math.random() - .5) * 1.2, s = 80 + Math.random() * 150; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .3 + Math.random() * .2, mx: .5, sz: 2 + Math.random() * 3, c: '#ff69b4' }); } }
    spTele(x, y) { for (let i = 0; i < 10; i++) { const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 100; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .4 + Math.random() * .3, mx: .7, sz: 2 + Math.random() * 3, c: '#a29bfe' }); } }
    spCoin(x, y) { for (let i = 0; i < 8; i++) { const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 120; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 50, life: .5, mx: .6, sz: 2 + Math.random() * 2, c: '#ffd700' }); } }
    spGlass(x, y) { for (let i = 0; i < 12; i++) { const a = Math.random() * Math.PI * 2, s = 50 + Math.random() * 150; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .5 + Math.random() * .3, mx: .8, sz: 3 + Math.random() * 4, c: i % 2 ? '#adf' : '#fff' }); } }
    spConfetti(x, y) { const cs = ['#ff6b6b', '#feca57', '#48dbfb', '#ff9ff3', '#54a0ff', '#1dd1a1', '#ff9f43']; for (let i = 0; i < 100; i++) { const a = Math.random() * Math.PI * 2, s = 100 + Math.random() * 450; this.confetti.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 250, life: 2 + Math.random() * 2, mx: 4, sz: 4 + Math.random() * 6, c: cs[~~(Math.random() * cs.length)], rot: Math.random() * 6.28, rs: (Math.random() - .5) * 12 }); } }

    updParts(dt) {
        for (let i = this.parts.length - 1; i >= 0; i--) { const p = this.parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; if (p.life <= 0) this.parts.splice(i, 1); }
        for (let i = this.confetti.length - 1; i >= 0; i--) { const c = this.confetti[i]; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 350 * dt; c.vx *= .99; c.rot += c.rs * dt; c.life -= dt; if (c.life <= 0) this.confetti.splice(i, 1); }
    }
}
