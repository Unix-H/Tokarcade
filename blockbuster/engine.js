/* Block Buster rules. No DOM in here, so it can be tested in Node.
 *
 * Pieces, line multipliers, combo tiers and the all-clear bonus follow what bot
 * authors measured in the real Block Blast (miles2542/ultimate-block-blast-bot).
 * Frequencies start from rshk941/block-blast-solver's estimate, with the rarest shapes raised.
 * Hungry Studio publishes none of these, so they are the best known values, not official ones.
 */
(function (root) {
  "use strict";
  const N = 8;
  const COLORS = 8; // 1..8, 0 is empty

  /* family: [weight of the whole family, its fixed orientations] */
  const FAMILIES = {
    dot: [1, ["#"]],
    line2: [2, ["##", "#/#"]],
    line3: [4, ["###", "#/#/#"]],
    line4: [10, ["####", "#/#/#/#"]],
    line5: [12, ["#####", "#/#/#/#/#"]],
    square2: [9, ["##/##"]],
    square3: [7, ["###/###/###"]],
    rect: [14, ["###/###", "##/##/##"]],
    corner3: [5, ["##/#.", "##/.#", "#./##", ".#/##"]],
    corner5: [8, ["###/#../#..", "###/..#/..#", "#../#../###", "..#/..#/###"]],
    tee: [6, ["###/.#.", ".#./###", "#./##/#.", ".#/##/.#"]],
    ess: [2.5, [".##/##.", "#./##/.#"]],
    zed: [2.5, ["##./.##", ".#/##/#."]],
    jay: [8, ["#../###", "###/..#", ".#/.#/##", "##/#./#."]],
    ell: [8, ["..#/###", "###/#..", "##/.#/.#", "#./#./##"]],
    diag2: [1, ["#./.#", ".#/#."]],
    diag3: [1.5, ["#../.#./..#", "..#/.#./#.."]],
  };

  const SHAPES = [];
  const FAMILY_LIST = Object.keys(FAMILIES).map((name) => {
    const [weight, forms] = FAMILIES[name];
    const ids = forms.map((f) => {
      const rows = f.split("/");
      const cells = [];
      rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === "#") cells.push([r, c]); }));
      SHAPES.push({ id: SHAPES.length, family: name, h: rows.length, w: rows[0].length, cells });
      return SHAPES.length - 1;
    });
    return { name, weight, ids };
  });

  const emptyBoard = () => new Array(N * N).fill(0);

  function fits(board, shape, r, c) {
    if (r < 0 || c < 0 || r + shape.h > N || c + shape.w > N) return false;
    for (const [y, x] of shape.cells) if (board[(r + y) * N + c + x]) return false;
    return true;
  }
  function fitsAnywhere(board, shape) {
    for (let r = 0; r <= N - shape.h; r++) for (let c = 0; c <= N - shape.w; c++) if (fits(board, shape, r, c)) return true;
    return false;
  }
  /** full rows and columns, judged together so crossing lines clear at once */
  function fullLines(board) {
    const rows = [], cols = [];
    for (let i = 0; i < N; i++) {
      let a = true, b = true;
      for (let j = 0; j < N; j++) { if (!board[i * N + j]) a = false; if (!board[j * N + i]) b = false; }
      if (a) rows.push(i);
      if (b) cols.push(i);
    }
    return { rows, cols };
  }
  /** returns the new board and what cleared; does not touch the old one */
  function drop(board, shape, r, c, color) {
    const next = board.slice();
    for (const [y, x] of shape.cells) next[(r + y) * N + c + x] = color;
    const filled = next.slice();
    const { rows, cols } = fullLines(next);
    const cleared = new Set();
    rows.forEach((y) => { for (let x = 0; x < N; x++) cleared.add(y * N + x); });
    cols.forEach((x) => { for (let y = 0; y < N; y++) cleared.add(y * N + x); });
    cleared.forEach((i) => { next[i] = 0; });
    return { board: next, filled, rows, cols, cleared: [...cleared] };
  }

  /* ── scoring ── */
  const LINE_MULT = [0, 1, 2, 6, 6, 6, 6]; // lines cleared by one drop
  const BASE = 26.4;
  const ALL_CLEAR = 300;
  const tier = (combo) => (combo < 5 ? 1 : combo < 10 ? 1.5 : 2);
  /** combo counts this clear as well */
  function lineScore(lines, combo) {
    if (!lines) return 0;
    return Math.floor(BASE * LINE_MULT[Math.min(lines, 6)] * (combo + 1) * tier(combo) + 0.5);
  }

  /* ── dealing ── */
  function weightedIndex(weights, rng) {
    let x = rng() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < weights.length; i++) if ((x -= weights[i]) < 0) return i;
    return weights.length - 1;
  }
  /** three pieces from three different families, in three different colours */
  function randomSet(rng, soft) {
    const pool = FAMILY_LIST.slice();
    const colors = Array.from({ length: COLORS }, (_, i) => i + 1);
    const set = [];
    for (let k = 0; k < 3; k++) {
      // soft: big blocks come up less often (weights pulled towards even)
      const f = pool.splice(weightedIndex(pool.map((p) => (soft && soft !== 1 ? Math.pow(p.weight, soft) : p.weight)), rng), 1)[0];
      const color = colors.splice(Math.floor(rng() * colors.length), 1)[0];
      set.push({ shape: f.ids[Math.floor(rng() * f.ids.length)], color });
    }
    return set;
  }
  /* the dot is dealt elsewhere in the real game; its normal pool is the other 40 shapes */
  /** can all pieces be placed in some order, counting lines cleared on the way? */
  function solvable(board, shapes, budget) {
    if (!shapes.length) return true;
    for (let i = 0; i < shapes.length; i++) {
      const s = shapes[i], rest = shapes.filter((_, j) => j !== i);
      for (let r = 0; r <= N - s.h; r++) for (let c = 0; c <= N - s.w; c++) {
        if (--budget.n < 0) return false;
        if (fits(board, s, r, c) && solvable(drop(board, s, r, c, 1).board, rest, budget)) return true;
      }
    }
    return false;
  }
  const shuffled = (a, rng) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /** depth-first: a block that fits, then another family that still fits after it, then a third */
  function buildSet(board, rng) {
    let steps = 300000;
    const colors = shuffled(Array.from({ length: COLORS }, (_, i) => i + 1), rng);
    const go = (b, picked) => {
      if (picked.length === 3) return picked;
      const fams = new Set(picked.map((id) => SHAPES[id].family));
      for (const id of shuffled(SHAPES.map((s) => s.id), rng)) {
        const s = SHAPES[id];
        if (fams.has(s.family)) continue;
        for (let r = 0; r <= N - s.h; r++) for (let c = 0; c <= N - s.w; c++) {
          if (--steps < 0) return null;
          if (!fits(b, s, r, c)) continue;
          const got = go(drop(b, s, r, c, 1).board, picked.concat(id));
          if (got) return got;
        }
      }
      return null;
    };
    const ids = go(board, []);
    return ids && shuffled(ids, rng).map((shape, i) => ({ shape, color: colors[i] }));
  }

  /* ── the helping dealer ──
   * The real game's dealer picks between named strategies, several of them there to help:
   * CLEAR_HELP, LOW_WEIGHT_CLEAR, REGRESSION_FILL_CLEAR, CLEAR_BOARD_MODEL, algo_fill_prefect.
   * Their internals are not public, so this is our own take on the idea: look at many
   * candidate sets and usually hand over one that can clear the most lines.
   * Boards are 8 row bitmasks here so the search stays fast. */
  const MASK = SHAPES.map((s) => { const m = new Array(s.h).fill(0); s.cells.forEach(([r, c]) => { m[r] |= 1 << c; }); return m; });
  const toRows = (board) => { const rows = new Array(N).fill(0); for (let i = 0; i < N * N; i++) if (board[i]) rows[i >> 3] |= 1 << (i & 7); return rows; };
  const bits = (x) => { let n = 0; while (x) { x &= x - 1; n++; } return n; };
  /** every legal drop of shape `id` on `rows`: [new rows, lines cleared] */
  function drops(rows, id, out) {
    const s = SHAPES[id], m = MASK[id];
    for (let r = 0; r <= N - s.h; r++) for (let c = 0; c <= N - s.w; c++) {
      let ok = true;
      for (let y = 0; y < s.h; y++) if (rows[r + y] & (m[y] << c)) { ok = false; break; }
      if (!ok) continue;
      const nr = rows.slice();
      for (let y = 0; y < s.h; y++) nr[r + y] |= m[y] << c;
      let full = 255, lines = 0;
      for (let y = 0; y < N; y++) full &= nr[y];
      for (let y = 0; y < N; y++) if (nr[y] === 255) { nr[y] = 0; lines++; }
      if (full) { lines += bits(full); for (let y = 0; y < N; y++) nr[y] &= ~full; }
      out.push([nr, lines]);
    }
  }
  /** rewards boards with nearly full lines, so the search looks for set-ups as well as clears */
  function shapeValue(rows) {
    let v = 0, cols = 0;
    for (let y = 0; y < N; y++) { const b = bits(rows[y]); v += b * b; }
    for (let x = 0; x < N; x++) { cols = 0; for (let y = 0; y < N; y++) if (rows[y] >> x & 1) cols++; v += cols * cols; }
    return v;
  }
  /** beam search over orders and spots: best number of lines the set can clear, and whether it fits at all */
  function potential(rows, ids) {
    let beam = [{ rows, left: ids, lines: 0, hits: 0 }];
    for (let depth = 0; depth < ids.length; depth++) {
      const next = [];
      for (const st of beam) st.left.forEach((id, k) => {
        const out = [];
        drops(st.rows, id, out);
        const left = st.left.filter((_, j) => j !== k);
        for (const [nr, l] of out) next.push({ rows: nr, left, lines: st.lines + l, hits: st.hits + (l > 0 ? 1 : 0), v: (st.lines + l) * 1000 + shapeValue(nr) });
      });
      if (!next.length) return { fits: false, lines: 0, hits: 0 };
      next.sort((a, b) => b.v - a.v);
      beam = next.slice(0, 18);
    }
    const best = beam.reduce((a, b) => (b.v > a.v ? b : a));
    let fill = 0;
    for (let y = 0; y < N; y++) fill += bits(best.rows[y]);
    return { fits: true, lines: best.lines, hits: best.hits, fill };
  }
  /* how generous the dealer is; tuned with simulated players */
  const HELPER = {
    help: 1,        // share of deals that pick the most helpful set; the rest are plain fair sets
    tries: 60,      // sets compared per helped deal
    lines: 2,       // value per line the set can clear
    hits: 1,        // value per block in the set that clears something
    fill: 0.12,     // cost per filled cell left behind
    crowded: 99,    // filled cells from which every deal is helped and emptying the board counts double
    soft: 0.6,      // 1 = normal block mix; lower = flatter mix with fewer big blocks in helped deals
    // casual simulated player, 140 games: median score 3,719 -> 4,617, survival 41 -> 53 moves
  };
  function deal(board, rng, opts) {
    const rows = toRows(board), H = HELPER;
    let filled = 0;
    for (let i = 0; i < N * N; i++) if (board[i]) filled++;
    const tight = filled >= H.crowded;
    const help = !(opts && opts.plain) && (tight || rng() < H.help);
    let partial = null, bestSet = null, bestScore = -1;
    for (let t = 0; t < (help ? H.tries : 60); t++) {
      const set = randomSet(rng, help ? H.soft : 0), ids = set.map((p) => p.shape);
      const pot = potential(rows, ids);
      let ok = pot.fits;
      if (!ok) {
        const shapes = ids.map((id) => SHAPES[id]);
        if (!partial && shapes.some((s) => fitsAnywhere(board, s))) partial = set;
        ok = solvable(board, shapes.sort((a, b) => b.cells.length - a.cells.length), { n: 6000 });
      }
      if (!ok) continue;
      if (!help) return set;
      // lines it can clear, how many of the three help, and how empty it leaves the board
      const score = pot.lines * H.lines + pot.hits * H.hits - pot.fill * H.fill * (tight ? 2 : 1) + rng() * 0.5;
      if (score > bestScore) { bestScore = score; bestSet = set; }
    }
    if (help && !bestSet) return deal(board, rng, { plain: true }); // crowded board: fall back to the full fair search
    if (bestSet) return bestSet;
    // nearly full board: placeable sets are rare, so build one block by block instead of guessing
    const built = buildSet(board, rng);
    if (built) return built;
    return partial || randomSet(rng); // no three different blocks fit any more: the game is over
  }

  /* ── game ── */
  function create(rng, opts) {
    rng = rng || Math.random;
    const g = {
      board: emptyBoard(), tray: [null, null, null], score: 0, combo: 0, setCleared: false,
      over: false, bestCombo: 0, lines: 0,
    };
    g.tray = deal(g.board, rng, opts);

    g.canPlace = (slot, r, c) => !g.over && !!g.tray[slot] && fits(g.board, SHAPES[g.tray[slot].shape], r, c);
    g.usable = (slot) => !!g.tray[slot] && fitsAnywhere(g.board, SHAPES[g.tray[slot].shape]);

    g.place = (slot, r, c) => {
      if (!g.canPlace(slot, r, c)) return null;
      const piece = g.tray[slot], shape = SHAPES[piece.shape];
      const d = drop(g.board, shape, r, c, piece.color);
      const lines = d.rows.length + d.cols.length;
      g.board = d.board;
      g.tray[slot] = null;
      if (lines) { g.combo++; g.setCleared = true; g.lines += lines; g.bestCombo = Math.max(g.bestCombo, g.combo); }
      const linePoints = lineScore(lines, g.combo);
      const allClear = lines > 0 && g.board.every((v) => !v);
      const gained = shape.cells.length + linePoints + (allClear ? ALL_CLEAR : 0);
      g.score += gained;

      const res = {
        piece, shape, r, c, lines, rows: d.rows, cols: d.cols, cleared: d.cleared, filled: d.filled,
        placePoints: shape.cells.length, linePoints, allClear, gained, combo: lines ? g.combo : 0, comboLost: 0, dealt: false,
      };
      if (g.tray.every((p) => !p)) {
        // a combo only dies when a whole set of three clears nothing
        if (!g.setCleared) { res.comboLost = g.combo; g.combo = 0; }
        g.setCleared = false;
        g.tray = deal(g.board, rng, opts);
        res.dealt = true;
      }
      g.over = !g.tray.some((p, i) => p && g.usable(i));
      res.over = g.over;
      return res;
    };

    g.save = () => ({ v: 1, board: g.board, tray: g.tray, score: g.score, combo: g.combo, setCleared: g.setCleared, bestCombo: g.bestCombo, lines: g.lines });
    g.load = (s) => {
      const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
      const ok = s && s.v === 1 && Array.isArray(s.board) && s.board.length === N * N && s.board.every((x) => int(x, 0, COLORS)) &&
        Array.isArray(s.tray) && s.tray.length === 3 && s.tray.every((p) => p === null || (p && int(p.shape, 0, SHAPES.length - 1) && int(p.color, 1, COLORS))) &&
        s.tray.some(Boolean) && [s.score, s.combo, s.bestCombo, s.lines].every((x) => int(x, 0, 1e9));
      if (!ok) return false;
      g.board = s.board.slice(); g.tray = s.tray.map((p) => p && { shape: p.shape, color: p.color });
      g.score = s.score; g.combo = s.combo; g.setCleared = !!s.setCleared; g.bestCombo = s.bestCombo; g.lines = s.lines;
      g.over = !g.tray.some((p, i) => p && g.usable(i));
      return !g.over;
    };
    return g;
  }

  const api = { HELPER, potential, toRows, N, COLORS, SHAPES, FAMILY_LIST, emptyBoard, fits, fitsAnywhere, fullLines, drop, lineScore, randomSet, solvable, deal, create, ALL_CLEAR };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BB = api;
})(typeof window !== "undefined" ? window : globalThis);
