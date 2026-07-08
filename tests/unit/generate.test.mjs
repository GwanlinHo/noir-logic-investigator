// tests/unit/generate.test.mjs
// 世紀末邏輯偵探 —— tools/generate.mjs 單元測試
//
// generateBatch(difficulty, count, seed) 介面：回傳 stage 物件陣列（不含外層 { difficulty, stages } 包裝，
// 該包裝只在 CLI 的 main() 寫檔時才加上，見 tools/generate.mjs 的 writeFileSync 呼叫）。
//
// 為了不讓測試在 CI/樹莓派上跑太久（產生器內部最多每關重試 500 次種子），
// 每個難度只取極少數關卡數（2~3 關）即足以驗證行為。

import { describe, it, expect } from 'vitest';
import { generateBatch } from '../../tools/generate.mjs';
import { solve } from '../../tools/solver.mjs';

// 難度 -> 預期的 grid_mode 與類別數（categoryCount），對應 tools/generate.mjs 的 DIFF 設定
// 與 GAME_PLAN_V2.md 第 3.1 節難度表。
const EXPECTED = {
  easy: { grid_mode: 'anchored', K: 3, N: 3 },
  medium: { grid_mode: 'anchored', K: 4, N: 4 },
  hard: { grid_mode: 'full', K: 4, N: 4 },
};

describe('generate.generateBatch — 決定性（同種子兩次生成輸出一致）', () => {
  it('easy 難度：同種子兩次呼叫，輸出完全一致（deep equal）', () => {
    const a = generateBatch('easy', 3, 12345);
    const b = generateBatch('easy', 3, 12345);
    expect(a).toEqual(b);
  });

  it('medium 難度：同種子兩次呼叫，輸出完全一致', () => {
    const a = generateBatch('medium', 2, 777);
    const b = generateBatch('medium', 2, 777);
    expect(a).toEqual(b);
  });

  it('不同種子應產生不同內容（至少 title 或 clues 有差異，非退化測試）', () => {
    const a = generateBatch('easy', 2, 111);
    const b = generateBatch('easy', 2, 222);
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
  });
});

// 由 answers_b64 解碼，驗證是與 matrix_setup 一致的合法雙射。
function decodeAndCheckBijection(stage) {
  const answers = JSON.parse(Buffer.from(stage.answers_b64, 'base64').toString('utf8'));
  const cats = stage.matrix_setup.dimensions.categories;
  const N = stage.matrix_setup.dimensions.elementCount;
  const headers = stage.matrix_setup.headers;

  expect(Array.isArray(answers)).toBe(true);
  expect(answers.length).toBe(N);

  // persons 欄位應恰好等於 headers.persons 的一個排列（每人一列，不重不漏）。
  const personSet = new Set(answers.map((r) => r.persons));
  expect(personSet.size).toBe(N);
  for (const p of headers.persons) expect(personSet.has(p)).toBe(true);

  for (const cat of cats) {
    if (cat === 'persons') continue;
    const vals = answers.map((r) => r[cat]);
    const valSet = new Set(vals);
    // 雙射：N 個值互不相同，且都落在該類別的 headers 內。
    expect(valSet.size).toBe(N);
    const allowed = new Set(headers[cat]);
    for (const v of vals) expect(allowed.has(v)).toBe(true);
  }
}

describe.each(['easy', 'medium', 'hard'])('generate.generateBatch — 難度 %s', (difficulty) => {
  const expected = EXPECTED[difficulty];
  const stages = generateBatch(difficulty, 2, 55555);

  it('每關 answers_b64 解碼後為合法雙射', () => {
    expect(stages.length).toBe(2);
    for (const s of stages) decodeAndCheckBijection(s);
  });

  it('clues 數量在合理範圍內（>=2，且不超過 K*N*(N-1) 的寬鬆上限）', () => {
    for (const s of stages) {
      const K = s.matrix_setup.dimensions.categoryCount;
      const N = s.matrix_setup.dimensions.elementCount;
      expect(s.clues.length).toBeGreaterThanOrEqual(2);
      expect(s.clues.length).toBeLessThanOrEqual(K * N * (N - 1));
    }
  });

  it(`grid_mode 與難度對應正確（${difficulty} -> ${expected.grid_mode}, K=${expected.K}, N=${expected.N}）`, () => {
    for (const s of stages) {
      expect(s.grid_mode).toBe(expected.grid_mode);
      expect(s.matrix_setup.dimensions.categoryCount).toBe(expected.K);
      expect(s.matrix_setup.dimensions.elementCount).toBe(expected.N);
      expect(s.difficulty).toBe(difficulty);
    }
  });

  it('每關 clues 的 cond 皆可被 solver 重新解析為唯一解（solutions == 1）', () => {
    for (const s of stages) {
      const setup = { categories: s.matrix_setup.dimensions.categories, headers: s.matrix_setup.headers };
      const rep = solve(setup, s.clues.map((c) => c.cond));
      expect(rep.solutions).toBe(1);
      // solver_report 應與重新求解的結果一致（generate.mjs 內已跑過一次 solve 並存入 stage）。
      expect(rep.solvedByPropagationOnly).toBe(s.solver_report.solvedByPropagationOnly);
      expect(rep.solutions).toBe(s.solver_report.solutions);
    }
  });
});

describe('generate.generateBatch — easy / medium 每關 solver 重跑 solvedByPropagationOnly == true', () => {
  it('easy 難度（propOnly 規則）', () => {
    const stages = generateBatch('easy', 3, 2026);
    for (const s of stages) {
      const setup = { categories: s.matrix_setup.dimensions.categories, headers: s.matrix_setup.headers };
      const rep = solve(setup, s.clues.map((c) => c.cond));
      expect(rep.solvedByPropagationOnly).toBe(true);
    }
  });

  it('medium 難度（propOnly 規則）', () => {
    const stages = generateBatch('medium', 3, 2027);
    for (const s of stages) {
      const setup = { categories: s.matrix_setup.dimensions.categories, headers: s.matrix_setup.headers };
      const rep = solve(setup, s.clues.map((c) => c.cond));
      expect(rep.solvedByPropagationOnly).toBe(true);
    }
  });
});

describe('generate.generateBatch — stage_id 依難度的 baseId 遞增，且無重複', () => {
  it('easy 難度 baseId 為 11 起遞增', () => {
    const stages = generateBatch('easy', 4, 42);
    const ids = stages.map((s) => s.stage_id);
    expect(ids).toEqual([11, 12, 13, 14]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
