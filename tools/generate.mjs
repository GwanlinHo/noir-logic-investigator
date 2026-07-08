// tools/generate.mjs
// 世紀末邏輯偵探 —— 關卡產生器
//
// CLI 範例：
//   node tools/generate.mjs --difficulty easy --count 10 --seed 42 --out public/data/easy.json
//
// 流程：種子化隨機選主題與元素 -> 隨機生成解答 -> 生成候選線索池
//   -> 貪婪削減至最小充分集 -> solver 驗證唯一解與難度規則 -> 不合格換種子重試。
// 全程僅用 mulberry32 種子化 PRNG，不使用 Math.random()。

import { writeFileSync } from 'node:fs';
import { solve } from './solver.mjs';
import { THEMES, renderClue } from './wordbanks.mjs';

// --- 種子化 PRNG（mulberry32） ---
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeRng(seed) {
  const r = mulberry32(seed);
  const rint = (n) => Math.floor(r() * n);
  const pick = (arr) => arr[rint(arr.length)];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rint(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  return { r, rint, pick, shuffle };
}

// --- 難度設定 ---
const DIFF = {
  easy: {
    K: 3, N: 3,
    cats: ['persons', 'locations', 'items'],
    grid_mode: 'anchored',
    baseId: 11,
    allow: { crossLink: false, crossNeg: false, before: false, crossBefore: false },
    propOnly: true,
    title: '現場搜查官',
  },
  medium: {
    K: 4, N: 4,
    cats: ['persons', 'times', 'locations', 'items'],
    grid_mode: 'anchored',
    baseId: 41,
    allow: { crossLink: false, crossNeg: false, before: true, crossBefore: false },
    propOnly: true,
    title: '高階調查員',
  },
  hard: {
    K: 4, N: 4,
    cats: ['persons', 'times', 'locations', 'items'],
    grid_mode: 'full',
    baseId: 71,
    allow: { crossLink: true, crossNeg: true, before: true, crossBefore: true },
    propOnly: false,
    title: '特聘神探',
  },
};

const CAT_LABEL = { persons: '人物', times: '時段', locations: '所在', items: '隨身物品' };

// --- 關卡生成 ---
function chooseElements(rng, theme, cfg) {
  const headers = {};
  for (const cat of cfg.cats) {
    const pool = theme.elements[cat];
    if (cat === 'times') {
      // 保持時間先後：取子集後依原始（時序）順序排列。
      const idxs = rng.shuffle(pool.map((_, i) => i)).slice(0, cfg.N).sort((x, y) => x - y);
      headers[cat] = idxs.map((i) => pool[i]);
    } else {
      headers[cat] = rng.shuffle(pool).slice(0, cfg.N);
    }
  }
  return headers;
}

// 隨機解答：每個非 persons 類別一個 person->value(index) 的排列。
function randomSolution(rng, cfg) {
  const sol = {};
  for (const cat of cfg.cats) {
    if (cat === 'persons') continue;
    sol[cat] = rng.shuffle(Array.from({ length: cfg.N }, (_, i) => i));
  }
  return sol;
}

// 建立候選線索池（cond 物件，值以名稱表示）。
function buildPool(rng, cfg, headers, sol) {
  const N = cfg.N;
  const nonPerson = cfg.cats.filter((c) => c !== 'persons');
  const name = (cat, idx) => headers[cat][idx];
  const personName = (p) => headers.persons[p];
  const timeOf = (p) => sol.times ? sol.times[p] : null; // 該人的時間索引
  // 反查：某類別某值屬於哪個 person
  const ownerOf = (cat, idx) => {
    for (let p = 0; p < N; p++) if (sol[cat][p] === idx) return p;
    return -1;
  };

  const anchorLink = [];
  const anchorNeg = [];
  const crossLink = [];
  const crossNeg = [];
  const beforePP = [];
  const crossBefore = [];

  for (const cat of nonPerson) {
    for (let p = 0; p < N; p++) {
      const v = sol[cat][p];
      anchorLink.push({ op: 'link', a: { cat: 'persons', val: personName(p) }, b: { cat, val: name(cat, v) } });
      for (let w = 0; w < N; w++) {
        if (w === v) continue;
        anchorNeg.push({ op: 'neg', a: { cat: 'persons', val: personName(p) }, b: { cat, val: name(cat, w) } });
      }
    }
  }

  if (cfg.allow.crossLink || cfg.allow.crossNeg) {
    const crossCats = nonPerson; // 含 times 亦可交叉
    for (let i = 0; i < crossCats.length; i++) {
      for (let j = i + 1; j < crossCats.length; j++) {
        const c1 = crossCats[i], c2 = crossCats[j];
        for (let p = 0; p < N; p++) {
          if (cfg.allow.crossLink) {
            crossLink.push({ op: 'link', a: { cat: c1, val: name(c1, sol[c1][p]) }, b: { cat: c2, val: name(c2, sol[c2][p]) } });
          }
          if (cfg.allow.crossNeg) {
            for (let q = 0; q < N; q++) {
              if (q === p) continue;
              crossNeg.push({ op: 'neg', a: { cat: c1, val: name(c1, sol[c1][p]) }, b: { cat: c2, val: name(c2, sol[c2][q]) } });
            }
          }
        }
      }
    }
  }

  if (cfg.allow.before && sol.times) {
    // 人-人 before：擁有者即該人本身。
    for (let pa = 0; pa < N; pa++) {
      for (let pb = 0; pb < N; pb++) {
        if (pa === pb) continue;
        const ta = timeOf(pa), tb = timeOf(pb);
        if (ta < tb) {
          beforePP.push({ op: 'before', a: { cat: 'persons', val: personName(pa) }, b: { cat: 'persons', val: personName(pb) }, steps: tb - ta });
          beforePP.push({ op: 'before', a: { cat: 'persons', val: personName(pa) }, b: { cat: 'persons', val: personName(pb) }, steps: null });
        }
      }
    }
  }

  if (cfg.allow.crossBefore && sol.times) {
    // 跨維度 before：以 locations/items 屬性為端點，比較其擁有者的時間。
    const attrCats = nonPerson.filter((c) => c !== 'times');
    const attrs = [];
    for (const c of attrCats) for (let v = 0; v < N; v++) attrs.push({ cat: c, idx: v });
    for (const A of attrs) {
      for (const B of attrs) {
        if (A === B) continue;
        const pa = ownerOf(A.cat, A.idx), pb = ownerOf(B.cat, B.idx);
        const ta = timeOf(pa), tb = timeOf(pb);
        if (ta < tb) {
          crossBefore.push({ op: 'before', a: { cat: A.cat, val: name(A.cat, A.idx) }, b: { cat: B.cat, val: name(B.cat, B.idx) }, steps: tb - ta });
          crossBefore.push({ op: 'before', a: { cat: A.cat, val: name(A.cat, A.idx) }, b: { cat: B.cat, val: name(B.cat, B.idx) }, steps: null });
        }
      }
    }
  }

  // 依難度以優先順序組合（越前面越傾向被保留），各段內部洗牌。
  let ordered;
  if (cfg.grid_mode === 'full') {
    // hard：把跨維度 link / neg / before 混在一起洗牌，讓最小集自然含多種型別；
    // 錨定線索僅作為最後的補強來源，維持「跨維度推理為難度來源」。
    ordered = [
      ...rng.shuffle([...crossBefore, ...crossLink, ...beforePP, ...crossNeg]),
      ...rng.shuffle(anchorLink),
      ...rng.shuffle(anchorNeg),
    ];
  } else if (cfg.allow.before) {
    ordered = [
      ...rng.shuffle(beforePP),
      ...rng.shuffle(anchorLink),
      ...rng.shuffle(anchorNeg),
    ];
  } else {
    ordered = rng.shuffle([...anchorLink, ...anchorNeg]);
  }
  return ordered;
}

const setupOf = (cfg, headers) => ({ categories: cfg.cats, headers });

// 檢查一組線索是否滿足難度不變式。
function meets(cfg, setup, conds) {
  const rep = solve(setup, conds);
  if (rep.solutions !== 1) return { ok: false, rep };
  if (cfg.propOnly && !rep.solvedByPropagationOnly) return { ok: false, rep };
  return { ok: true, rep };
}

// 貪婪組建 + 削減：先加到滿足不變式，再逐一嘗試移除多餘線索。
function reduceClues(cfg, setup, pool) {
  const chosen = [];
  for (const cond of pool) {
    const m = meets(cfg, setup, chosen);
    if (m.ok) break;
    chosen.push(cond);
  }
  // 若加完整池仍不滿足，回傳 null（換種子）。
  const built = meets(cfg, setup, chosen);
  if (!built.ok) return null;

  // 削減：逐一嘗試移除（保留在前面的優先線索，故由後往前試移除）。
  let cur = chosen.slice();
  for (let i = cur.length - 1; i >= 0; i--) {
    const trial = cur.slice(0, i).concat(cur.slice(i + 1));
    if (meets(cfg, setup, trial).ok) cur = trial;
  }
  return cur;
}

// 由最終線索與解答生成 2-3 條提示（偵探語氣）。
function buildHints(rng, cfg, headers, sol, finalConds) {
  const links = finalConds.filter((c) => c.op === 'link');
  const anchorLinks = links.filter((c) => c.a.cat === 'persons' || c.b.cat === 'persons');
  const others = finalConds.filter((c) => c.op !== 'link');
  const pick = (arr) => arr.length ? arr[rng.rint(arr.length)] : null;

  const startClue = pick(anchorLinks) || pick(links) || finalConds[0];
  const crossClue = pick(others) || pick(links.filter((c) => c !== startClue)) || startClue;

  // 幾乎明示一個 O：挑一個人與一個非 persons 類別，直接說近答案。
  // 優先挑「未被錨定 link 線索直接給出」的格子，避免提示淪為線索的複述。
  const nonPerson = cfg.cats.filter((c) => c !== 'persons');
  const givenByLink = new Set();
  for (const c of anchorLinks) {
    const person = c.a.cat === 'persons' ? c.a : c.b;
    const attr = c.a.cat === 'persons' ? c.b : c.a;
    givenByLink.add(`${person.val}|${attr.cat}`);
  }
  const candidates = [];
  for (let p = 0; p < cfg.N; p++) {
    for (const cat of nonPerson) {
      if (!givenByLink.has(`${headers.persons[p]}|${cat}`)) candidates.push({ p, cat });
    }
  }
  const chosenCell = candidates.length
    ? candidates[rng.rint(candidates.length)]
    : { p: rng.rint(cfg.N), cat: nonPerson[rng.rint(nonPerson.length)] };
  const revealCat = chosenCell.cat;
  const revealP = chosenCell.p;
  const revealVal = headers[revealCat][sol[revealCat][revealP]];
  const revealPerson = headers.persons[revealP];

  const hints = [];
  hints.push(`偵探筆記其一：從最直接的一條口供切入——「${startClue.__text}」。它能立刻在矩陣上落下第一個 O，是全局最穩的起點。`);
  if (crossClue && crossClue.__text && crossClue !== startClue) {
    hints.push(`偵探筆記其二：接著別急著猜。把「${crossClue.__text}」和你已確定的 O 交叉比對，一整排的排除（X）會自己浮現。`);
  } else {
    hints.push('偵探筆記其二：把已經確定的 O 沿著同一行同一列往外推，能自動補上大量的 X，路就清楚了。');
  }
  hints.push(`偵探筆記其三：若仍卡著，我幾乎替你說破了——${revealPerson}的${CAT_LABEL[revealCat]}，八成就是${revealVal}。`);
  return hints;
}

// 生成單一關卡。成功回傳 stage 物件，失敗回傳 null。
function generateStage(difficulty, stageId, seed) {
  const cfg = DIFF[difficulty];
  const rng = makeRng(seed);
  const theme = rng.pick(THEMES);
  const headers = chooseElements(rng, theme, cfg);
  const sol = randomSolution(rng, cfg);
  const setup = setupOf(cfg, headers);
  const pool = buildPool(rng, cfg, headers, sol);

  const finalConds = reduceClues(cfg, setup, pool);
  if (!finalConds) return null;
  if (finalConds.length < 2) return null; // 太退化，換種子

  const rep = solve(setup, finalConds);
  if (rep.solutions !== 1) return null;
  if (cfg.propOnly && !rep.solvedByPropagationOnly) return null;

  // 生成線索文字（種子化挑模板）。
  const clues = finalConds.map((cond) => {
    const text = renderClue(theme, cond, (arr) => arr[rng.rint(arr.length)]);
    cond.__text = text;
    return { text, cond: stripCond(cond) };
  });

  const hints = buildHints(rng, cfg, headers, sol, finalConds);

  // 答案（供防劇透 base64）：每位人物對各類別的對應值。
  const answers = [];
  for (let p = 0; p < cfg.N; p++) {
    const row = { persons: headers.persons[p] };
    for (const cat of cfg.cats) {
      if (cat === 'persons') continue;
      row[cat] = headers[cat][sol[cat][p]];
    }
    answers.push(row);
  }
  const answers_b64 = Buffer.from(JSON.stringify(answers), 'utf8').toString('base64');

  return {
    stage_id: stageId,
    title: `${theme.name}・第 ${stageId} 號懸案（${cfg.title}）`,
    difficulty,
    description: rng.pick(theme.descriptions),
    clues,
    matrix_setup: {
      dimensions: { categoryCount: cfg.K, elementCount: cfg.N, categories: cfg.cats.slice() },
      headers,
    },
    grid_mode: cfg.grid_mode,
    answers_b64,
    hints,
    generator_seed: seed,
    solver_report: {
      solutions: rep.solutions,
      solvedByPropagationOnly: rep.solvedByPropagationOnly,
      propagationRounds: rep.propagationRounds,
      clueCount: clues.length,
    },
  };
}

// 移除 cond 上的臨時欄位（__text），只輸出結構化條件。
function stripCond(cond) {
  const out = { op: cond.op, a: { cat: cond.a.cat, val: cond.a.val }, b: { cat: cond.b.cat, val: cond.b.val } };
  if (cond.op === 'before') out.steps = cond.steps == null ? null : cond.steps;
  return out;
}

// --- CLI ---
function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      args[key] = val;
    }
  }
  return args;
}

export function generateBatch(difficulty, count, seed) {
  const cfg = DIFF[difficulty];
  if (!cfg) throw new Error(`未知難度：${difficulty}`);
  const stages = [];
  for (let i = 0; i < count; i++) {
    const stageId = cfg.baseId + i;
    let trySeed = (seed * 1000003 + i * 101 + stageId) >>> 0;
    let stage = null;
    for (let attempt = 0; attempt < 500 && !stage; attempt++) {
      stage = generateStage(difficulty, stageId, trySeed);
      if (!stage) trySeed = (trySeed + 0x9E3779B1) >>> 0;
    }
    if (!stage) throw new Error(`第 ${stageId} 關在 500 次嘗試內無法生成合格題目`);
    stages.push(stage);
  }
  return stages;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const difficulty = args.difficulty;
  const count = parseInt(args.count || '1', 10);
  const seed = parseInt(args.seed || '1', 10);
  const out = args.out;
  if (!difficulty || !out) {
    console.error('用法：node tools/generate.mjs --difficulty <easy|medium|hard> --count <n> --seed <s> --out <path>');
    process.exit(2);
  }
  const stages = generateBatch(difficulty, count, seed);
  writeFileSync(out, JSON.stringify({ difficulty, stages }, null, 2) + '\n', 'utf8');
  console.log(`已產生 ${stages.length} 關 ${difficulty}，寫入 ${out}`);
  for (const s of stages) {
    console.log(`  #${s.stage_id} ${s.title}  線索 ${s.clues.length} 條  傳播可解=${s.solver_report.solvedByPropagationOnly}`);
  }
}

// 僅在直接執行時跑 CLI。
if (import.meta.url === `file://${process.argv[1]}`) main();

export default { generateBatch, generateStage };
