import { snap, canPl, pieceAt } from '../entities/Piece.js';

export class Input {
    constructor(game, canvas) {
        this.game = game;
        this.canvas = canvas;

        // Bind events
        canvas.addEventListener('mousemove', e => this.onMouseMove(e));
        canvas.addEventListener('mouseleave', () => { this.game.mOn = false; });
        canvas.addEventListener('mousedown', e => this.onMouseDown(e));
        canvas.addEventListener('contextmenu', e => this.onContextMenu(e));
        document.addEventListener('keydown', e => this.onKeyDown(e));

        // Sidebar buttons
        document.querySelectorAll('.pb').forEach(b => {
            b.addEventListener('click', () => {
                if (this.game.mode === 'test' || this.game.showTitle || this.game.showSelect || this.game.shopOpen) return;
                const t = b.dataset.type;
                if (this.game.held && this.game.held.type === t) {
                    this.game.held = null;
                    this.game.updUI();
                    return;
                }
                this.game.held = { type: t, rotation: 0 };
                this.game.updUI();
            });
        });
    }

    getPos(e) {
        const r = this.canvas.getBoundingClientRect();
        return {
            x: (e.clientX - r.left) * (this.canvas.width / r.width),
            y: (e.clientY - r.top) * (this.canvas.height / r.height)
        };
    }

    onMouseMove(e) {
        const p = this.getPos(e);
        this.game.mx = p.x;
        this.game.my = p.y;
        this.game.mOn = true;
    }

    onMouseDown(e) {
        const p = this.getPos(e);
        // UI Buttons (Shop, Level Select, Title)
        for (const b of this.game.uiBtns) {
            if (p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h) {
                b.a();
                return;
            }
        }

        if (this.game.showTitle || this.game.showSelect || this.game.shopOpen || this.game.lvlDone || this.game.mode === 'test') return;

        if (this.game.held) {
            // Place piece
            const s = snap(p.x, p.y, this.game.held.type, this.game.held.rotation);
            if (canPl(this.game.held.type, s.col, s.row, this.game.held.rotation, null, this.game.pieces, this.game.level)) {
                this.game.pieces.push({ type: this.game.held.type, col: s.col, row: s.row, rotation: this.game.held.rotation });
                this.game.held = null;
                this.game.updUI();
            }
        } else {
            // Pick up piece
            const i = pieceAt(p.x, p.y, this.game.pieces);
            if (i >= 0) {
                this.game.held = { type: this.game.pieces[i].type, rotation: this.game.pieces[i].rotation };
                this.game.pieces.splice(i, 1);
                this.game.updUI();
            }
        }
    }

    onContextMenu(e) {
        e.preventDefault();
        if (this.game.held) {
            this.game.held = null;
            this.game.updUI();
        }
    }

    onKeyDown(e) {
        if (e.key === 'r' || e.key === 'R') {
            if (this.game.held) this.game.held.rotation = (this.game.held.rotation + 1) % 4;
        }
        if (e.key === 'Delete' || e.key === 'Backspace' || e.key === 'x' || e.key === 'X') {
            if (this.game.held) {
                this.game.held = null;
                this.game.updUI();
            }
        }
        if (e.key === 'Escape') {
            if (this.game.shopOpen) this.game.shopOpen = false;
            else if (this.game.showSelect) this.game.showSelect = false;
            else if (this.game.held) {
                this.game.held = null;
                this.game.updUI();
            }
        }
    }
}
