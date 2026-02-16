import { CELL, PAD, COLS, ROWS } from '../core/Constants.js';

export const PD = {
    platform: { w: 3, h: 1, color: '#2ecc71', dk: '#219150' },
    ramp: { w: 2, h: 2, color: '#e67e22', dk: '#c0600a' },
    spring: { w: 1, h: 1, color: '#9b59b6', dk: '#76368e' },
    fan: { w: 1, h: 1, color: '#3498db', dk: '#2176a9' },
    bumper: { w: 1, h: 1, color: '#e84393', dk: '#b83279' },
    portal: { w: 1, h: 1, color: '#6c5ce7', dk: '#4834a8' },
    conveyor: { w: 3, h: 1, color: '#fdcb6e', dk: '#c9a63a' },
    blackhole: { w: 2, h: 2, color: '#000000', dk: '#111111' }
};

// Piece Size
export function ps(t, r) {
    const d = PD[t];
    return r % 2 === 0 ? { w: d.w, h: d.h } : { w: d.h, h: d.w };
}

// Piece Rect
export function pr(p) {
    const s = ps(p.type, p.rotation);
    return { x: PAD + p.col * CELL, y: PAD + p.row * CELL, w: s.w * CELL, h: s.h * CELL };
}

// Snap to Grid
export function snap(x, y, t, r) {
    const s = ps(t, r);
    let c = Math.round((x - PAD) / CELL - s.w / 2);
    let rr = Math.round((y - PAD) / CELL - s.h / 2);
    return {
        col: Math.max(0, Math.min(COLS - s.w, c)),
        row: Math.max(0, Math.min(ROWS - s.h, rr))
    };
}

// Overlap (Piece vs Piece)
export function olap(a, b) {
    const sa = ps(a.type, a.rotation);
    const sb = ps(b.type, b.rotation);
    return !(a.col + sa.w <= b.col || b.col + sb.w <= a.col || a.row + sa.h <= b.row || b.row + sb.h <= a.row);
}

// Overlap (Piece vs Object {c,r,w,h})
export function olapO(p, o) {
    const s = ps(p.type, p.rotation);
    return !(p.col + s.w <= o.c || o.c + (o.w || 1) <= p.col || p.row + s.h <= o.r || o.r + (o.h || 1) <= p.row);
}

// Can Place Check
export function canPl(t, c, r, rot, ex, pieces, level) {
    const s = ps(t, rot);
    if (c < 0 || r < 0 || c + s.w > COLS || r + s.h > ROWS) return false;

    const tp = { type: t, col: c, row: r, rotation: rot };

    // Check against other pieces
    for (const p of pieces) {
        if (p === ex) continue;
        if (olap(tp, p)) return false;
    }

    // Check against static level objects
    for (const w of level.walls) if (olapO(tp, w)) return false;
    for (const v of level.lava) if (olapO(tp, v)) return false;
    // Glass: trickier because it has state. We'll assume for placement simple static check is ok, 
    // or pass in glassHP if needed. For now just checking static array.
    for (let i = 0; i < level.glass.length; i++) {
        // If we had game state here we'd check if glass is broken, but for simple placement prevention
        // we can disallow placement on glass even if broken (simpler) or just pass it locally.
        // Retaining original logic: check overlap with level.glass
        if (olapO(tp, level.glass[i])) return false;
    }

    return true;
}

// Piece At coordinates
export function pieceAt(x, y, pieces) {
    for (let i = pieces.length - 1; i >= 0; i--) {
        const r = pr(pieces[i]);
        if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
    }
    return -1;
}

// Ramp Triangle
export function rTri(p) {
    const r = pr(p), x = r.x, y = r.y, w = r.w, h = r.h;
    switch (p.rotation) {
        case 0: return [[x + w, y], [x + w, y + h], [x, y + h]];
        case 1: return [[x, y], [x + w, y + h], [x, y + h]];
        case 2: return [[x, y], [x + w, y], [x, y + h]];
        case 3: return [[x, y], [x + w, y], [x + w, y + h]];
    }
}

// Ramp Edges
export function rEdg(p) {
    const t = rTri(p);
    return [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]];
}

// Object Rect (for walls/lava)
export function oR(o) {
    return { x: PAD + o.c * CELL, y: PAD + o.r * CELL, w: (o.w || 1) * CELL, h: (o.h || 1) * CELL };
}
