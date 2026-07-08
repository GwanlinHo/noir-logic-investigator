// tools/solver.mjs
// 世紀末邏輯偵探 —— 邏輯題庫求解器
//
// 模型：一關 = K 個類別（第一個固定為 persons），每類 N 個元素。
// 解答是每個 person 對每個其他類別恰好對應一個值的雙射（bijection）。
// 內部以「每人 x 每類別」的候選集合（布林矩陣）做約束傳播到固定點；
// 若未能唯一收斂，改用回溯搜索計算解的總數（數到 2 即停）。
//
// 全程不使用 Math.random()（求解過程完全決定性，可重現）。

const PERSONS = 'persons';
const TIMES = 'times';

// 依 headers 把元素名稱轉為索引；times 類別的索引順序即為時間先後（越小越早）。
function idxOf(headers, cat, val) {
  const arr = headers[cat];
  if (!arr) throw new Error(`線索引用了不存在的類別：${cat}`);
  const i = arr.indexOf(val);
  if (i < 0) throw new Error(`線索引用了不存在的元素：${cat} / ${val}`);
  return i;
}

// 將對外的 cond（值以名稱表示）正規化為內部索引表示。
function normalizeConds(headers, conds) {
  const toRef = (r) => ({ cat: r.cat, val: idxOf(headers, r.cat, r.val) });
  return conds.map((cond) => {
    const norm = { op: cond.op, a: toRef(cond.a), b: toRef(cond.b) };
    if (cond.op === 'before') norm.steps = cond.steps == null ? null : cond.steps;
    return norm;
  });
}

// 建立初始候選：每個非 persons 類別一張 N x N 的全真布林矩陣。
function initCand(ctx) {
  const cand = {};
  for (const cat of ctx.nonPersonCats) {
    cand[cat] = Array.from({ length: ctx.N }, () => Array(ctx.N).fill(true));
  }
  return cand;
}

function cloneCand(cand) {
  const out = {};
  for (const cat of Object.keys(cand)) out[cat] = cand[cat].map((row) => row.slice());
  return out;
}

// 傳回某屬性可能的擁有者（person 索引陣列）。persons 類別的擁有者即其值本身。
function ownersOf(cand, ref, ctx) {
  if (ref.cat === PERSONS) return [ref.val];
  const out = [];
  for (let p = 0; p < ctx.N; p++) if (cand[ref.cat][p][ref.val]) out.push(p);
  return out;
}

// 將某格設為 false，回傳是否有變動。
function clear(cand, cat, p, v) {
  if (cand[cat][p][v]) {
    cand[cat][p][v] = false;
    return true;
  }
  return false;
}

// 一致性檢查：任何非 persons 類別若出現「某人無候選值」或「某值無候選人」即矛盾。
function consistent(cand, ctx) {
  for (const cat of ctx.nonPersonCats) {
    for (let p = 0; p < ctx.N; p++) {
      let any = false;
      for (let v = 0; v < ctx.N; v++) if (cand[cat][p][v]) { any = true; break; }
      if (!any) return false;
    }
    for (let v = 0; v < ctx.N; v++) {
      let any = false;
      for (let p = 0; p < ctx.N; p++) if (cand[cat][p][v]) { any = true; break; }
      if (!any) return false;
    }
  }
  return true;
}

// 規則一：雙射的行列互斥（單值指派）。
function applyPermutation(cand, ctx) {
  let changed = false;
  for (const cat of ctx.nonPersonCats) {
    const m = cand[cat];
    // 某人只剩單一候選值 -> 其他人不得再有此值
    for (let p = 0; p < ctx.N; p++) {
      let only = -1, cnt = 0;
      for (let v = 0; v < ctx.N; v++) if (m[p][v]) { only = v; cnt++; }
      if (cnt === 1) {
        for (let q = 0; q < ctx.N; q++) if (q !== p) changed = clear(cand, cat, q, only) || changed;
      }
    }
    // 某值只剩單一候選人 -> 該人不得再有其他值
    for (let v = 0; v < ctx.N; v++) {
      let only = -1, cnt = 0;
      for (let p = 0; p < ctx.N; p++) if (m[p][v]) { only = p; cnt++; }
      if (cnt === 1) {
        for (let w = 0; w < ctx.N; w++) if (w !== v) changed = clear(cand, cat, only, w) || changed;
      }
    }
  }
  return changed;
}

// 規則二：套用單條線索。
function applyClue(cand, cond, ctx) {
  let changed = false;
  const a = cond.a, b = cond.b;

  if (cond.op === 'link') {
    // 直接錨定：一端是 persons，等同把該人的該屬性釘死為某值。
    const pin = (person, ref) => {
      if (ref.cat === PERSONS) return; // person = person 恆真，無資訊
      for (let v = 0; v < ctx.N; v++) if (v !== ref.val) changed = clear(cand, ref.cat, person, v) || changed;
    };
    if (a.cat === PERSONS) pin(a.val, b);
    if (b.cat === PERSONS) pin(b.val, a);
    if (a.cat !== PERSONS && b.cat !== PERSONS) {
      // 交叉：擁有 a 的人 = 擁有 b 的人，取兩側可能擁有者交集。
      const PA = new Set(ownersOf(cand, a, ctx));
      const PB = new Set(ownersOf(cand, b, ctx));
      for (let p = 0; p < ctx.N; p++) {
        if (cand[a.cat][p][a.val] && !PB.has(p)) changed = clear(cand, a.cat, p, a.val) || changed;
        if (cand[b.cat][p][b.val] && !PA.has(p)) changed = clear(cand, b.cat, p, b.val) || changed;
      }
    }
    return changed;
  }

  if (cond.op === 'neg') {
    const pin = (person, ref) => {
      if (ref.cat === PERSONS) return;
      changed = clear(cand, ref.cat, person, ref.val) || changed;
    };
    if (a.cat === PERSONS) pin(a.val, b);
    if (b.cat === PERSONS) pin(b.val, a);
    if (a.cat !== PERSONS && b.cat !== PERSONS) {
      // 交叉：一端擁有者已唯一確定時，另一端排除該人。
      const PA = ownersOf(cand, a, ctx);
      const PB = ownersOf(cand, b, ctx);
      if (PA.length === 1) changed = clear(cand, b.cat, PA[0], b.val) || changed;
      if (PB.length === 1) changed = clear(cand, a.cat, PB[0], a.val) || changed;
    }
    return changed;
  }

  if (cond.op === 'before') {
    if (!ctx.hasTimes) return changed;
    changed = applyBefore(cand, cond, ctx) || changed;
    return changed;
  }

  return changed;
}

// 有序類別（times）的界限收縮。sound：只在擁有者唯一時才收縮其時間列，
// 或在某候選擁有者的所有可能時間都不合法時，剔除其擁有身分。
function applyBefore(cand, cond, ctx) {
  let changed = false;
  const a = cond.a, b = cond.b, k = cond.steps;
  const rel = (ta, tb) => (k == null ? ta < tb : ta === tb - k);

  // 擁有者若擁有該屬性，其時間的可能集合。
  const ownedTimes = (ref, p) => {
    if (ref.cat === TIMES) return [ref.val];
    const out = [];
    for (let t = 0; t < ctx.N; t++) if (cand[TIMES][p][t]) out.push(t);
    return out;
  };

  const ownersA = ownersOf(cand, a, ctx);
  const ownersB = ownersOf(cand, b, ctx);

  const collect = (ref, owners) => {
    const s = new Set();
    for (const p of owners) for (const t of ownedTimes(ref, p)) s.add(t);
    return s;
  };
  const possA = collect(a, ownersA);
  const possB = collect(b, ownersB);

  const allowedA = new Set();
  for (const ta of possA) for (const tb of possB) if (rel(ta, tb)) { allowedA.add(ta); break; }
  const allowedB = new Set();
  for (const tb of possB) for (const ta of possA) if (rel(ta, tb)) { allowedB.add(tb); break; }

  // 剔除不可能的擁有者：若候選擁有者 p 的所有可能時間都不在 allowed 內，p 不可能擁有此屬性。
  const prunable = (ref) => ref.cat !== PERSONS && ref.cat !== TIMES;
  if (prunable(a)) {
    for (const p of ownersA) {
      const ts = ownedTimes(a, p);
      if (!ts.some((t) => allowedA.has(t))) changed = clear(cand, a.cat, p, a.val) || changed;
    }
  }
  if (prunable(b)) {
    for (const p of ownersB) {
      const ts = ownedTimes(b, p);
      if (!ts.some((t) => allowedB.has(t))) changed = clear(cand, b.cat, p, b.val) || changed;
    }
  }

  // 擁有者唯一時，收縮其時間列到 allowed。
  const owA = ownersOf(cand, a, ctx);
  const owB = ownersOf(cand, b, ctx);
  if (owA.length === 1 && a.cat !== TIMES) {
    const p = owA[0];
    for (let t = 0; t < ctx.N; t++) if (cand[TIMES][p][t] && !allowedA.has(t)) changed = clear(cand, TIMES, p, t) || changed;
  }
  if (owB.length === 1 && b.cat !== TIMES) {
    const p = owB[0];
    for (let t = 0; t < ctx.N; t++) if (cand[TIMES][p][t] && !allowedB.has(t)) changed = clear(cand, TIMES, p, t) || changed;
  }
  return changed;
}

// 傳播到固定點。回傳 { ok, rounds }。
function propagate(cand, conds, ctx) {
  let rounds = 0;
  let changed = true;
  while (changed) {
    changed = false;
    rounds++;
    if (applyPermutation(cand, ctx)) changed = true;
    for (const cond of conds) if (applyClue(cand, cond, ctx)) changed = true;
    if (!consistent(cand, ctx)) return { ok: false, rounds };
    if (rounds > 1000) break; // 安全上限（實務上 N<=4 遠不會觸及）
  }
  return { ok: true, rounds };
}

function allSingletons(cand, ctx) {
  for (const cat of ctx.nonPersonCats) {
    for (let p = 0; p < ctx.N; p++) {
      let cnt = 0;
      for (let v = 0; v < ctx.N; v++) if (cand[cat][p][v]) cnt++;
      if (cnt !== 1) return false;
    }
  }
  return true;
}

// 由已收斂為單值的候選抽出完整指派：assign[cat][person] = value。
function extractAssign(cand, ctx) {
  const assign = {};
  for (const cat of ctx.nonPersonCats) {
    assign[cat] = Array(ctx.N).fill(-1);
    for (let p = 0; p < ctx.N; p++) {
      for (let v = 0; v < ctx.N; v++) if (cand[cat][p][v]) { assign[cat][p] = v; break; }
    }
  }
  return assign;
}

function ownerOfAssign(assign, ref, ctx) {
  if (ref.cat === PERSONS) return ref.val;
  for (let p = 0; p < ctx.N; p++) if (assign[ref.cat][p] === ref.val) return p;
  return -1;
}

// 完整指派的線索驗證（求解正確性的最終防線）。
function verifyComplete(assign, conds, ctx) {
  // 雙射合法性
  for (const cat of ctx.nonPersonCats) {
    const seen = new Set();
    for (let p = 0; p < ctx.N; p++) {
      const v = assign[cat][p];
      if (v < 0 || seen.has(v)) return false;
      seen.add(v);
    }
  }
  for (const cond of conds) {
    const oa = ownerOfAssign(assign, cond.a, ctx);
    const ob = ownerOfAssign(assign, cond.b, ctx);
    if (oa < 0 || ob < 0) return false;
    if (cond.op === 'link' && oa !== ob) return false;
    if (cond.op === 'neg' && oa === ob) return false;
    if (cond.op === 'before') {
      const ta = assign[TIMES][oa];
      const tb = assign[TIMES][ob];
      if (cond.steps == null) { if (!(ta < tb)) return false; }
      else if (ta !== tb - cond.steps) return false;
    }
  }
  return true;
}

// 回溯計數（最多數到 cap）。
function countSolutions(cand, conds, ctx, cap) {
  const pr = propagate(cand, conds, ctx);
  if (!pr.ok) return 0;
  // 最小剩餘值（MRV）挑選未定變數
  let best = null;
  for (const cat of ctx.nonPersonCats) {
    for (let p = 0; p < ctx.N; p++) {
      let cnt = 0;
      for (let v = 0; v < ctx.N; v++) if (cand[cat][p][v]) cnt++;
      if (cnt > 1 && (best === null || cnt < best.cnt)) best = { cat, p, cnt };
    }
  }
  if (best === null) {
    const assign = extractAssign(cand, ctx);
    return verifyComplete(assign, conds, ctx) ? 1 : 0;
  }
  let total = 0;
  for (let v = 0; v < ctx.N; v++) {
    if (!cand[best.cat][best.p][v]) continue;
    const c2 = cloneCand(cand);
    for (let w = 0; w < ctx.N; w++) c2[best.cat][best.p][w] = (w === v);
    total += countSolutions(c2, conds, ctx, cap);
    if (total >= cap) return cap;
  }
  return total;
}

// 由 matrix_setup 推導求解上下文。
function buildCtx(setup) {
  const categories = setup.categories || Object.keys(setup.headers);
  if (categories[0] !== PERSONS) throw new Error('第一個類別必須是 persons');
  const N = setup.headers[PERSONS].length;
  const nonPersonCats = categories.filter((c) => c !== PERSONS);
  return { N, categories, nonPersonCats, hasTimes: categories.includes(TIMES), headers: setup.headers };
}

// 對外主函式。
// setup: { categories:[...], headers:{cat:[值...]} }
// conds: cond 物件陣列（值以名稱表示）
// 回傳：{ solutions, solvedByPropagationOnly, propagationRounds }
export function solve(setup, conds) {
  const ctx = buildCtx(setup);
  const norm = normalizeConds(setup.headers, conds);

  // 初始傳播固定點，用以判定是否「僅靠傳播即可唯一收斂」。
  const candProp = initCand(ctx);
  const pr = propagate(candProp, norm, ctx);
  let solvedByPropagationOnly = false;
  if (pr.ok && allSingletons(candProp, ctx)) {
    const assign = extractAssign(candProp, ctx);
    solvedByPropagationOnly = verifyComplete(assign, norm, ctx);
  }

  // 完整計數（含回溯），最多 2。
  const solutions = countSolutions(initCand(ctx), norm, ctx, 2);

  return { solutions, solvedByPropagationOnly, propagationRounds: pr.rounds };
}

export default { solve };
