// tests/unit/validator.test.mjs
// 世紀末邏輯偵探 —— src/logic/validator.js 單元測試（GAME_PLAN_V2.md 3.3 節）
//
// 使用 public/data/ 內真實關卡（easy #11、hard #71，hard #71 與
// tests/unit/solver.test.mjs 的「需回溯」案例同一關，兩份測試互相呼應），
// 不自行捏造 matrix_setup，確保驗證引擎與實際題庫格式相容。
//
// 所有測試情境的「標記狀態」皆由 buildFullCorrectMarks() 從
// decodeAnswers() 的正解出發、以程式方式推導出「全部子矩陣皆已鋪滿 O」的
// 基準狀態，再依情境做最小幅度的程式化調整（刪一格 / 加一格 / 移動一格 /
// 整列互換 / 對某子矩陣套用不動點的錯位排列），刻意不硬編中文字串座標，
// 避免題庫內容調整後測試跟著碎裂。

import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { validateStage } from '../../src/logic/validator.js';
import { buildSubgrids, cellKey } from '../../src/composables/useMatrix.js';
import { decodeAnswers } from '../../src/stores/catalog.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DATA_DIR = join(ROOT, 'public', 'data');

function loadStage(file, stageId) {
  const data = JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));
  const stage = data.stages.find((s) => s.stage_id === stageId);
  if (!stage) throw new Error(`找不到 ${file} 內 stage_id=${stageId}`);
  return stage;
}

// 由正解 rows 出發，鋪出「每個子矩陣皆為合法雙射、且與正解一致」的基準
// marks（純 plain object，key -> 2）。回傳 marks 物件與對應的 getValue。
function buildFullCorrectMarks(stage) {
  const subgrids = buildSubgrids(stage.matrix_setup, stage.grid_mode);
  const rows = decodeAnswers(stage);
  const marks = {};
  for (const sg of subgrids) {
    for (const row of rows) {
      const valA = row[sg.catA];
      const valB = row[sg.catB];
      marks[cellKey(sg.catA, valA, sg.catB, valB)] = 2;
    }
  }
  return { subgrids, rows, marks };
}

function getValueOf(marks) {
  return (key) => marks[key] ?? 0;
}

describe('validateStage — easy #11（anchored，K=3 N=3，2 個子矩陣）', () => {
  let stage;
  let subgrids;
  let rows;
  let marks;

  beforeAll(() => {
    stage = loadStage('easy.json', 11);
    ({ subgrids, rows, marks } = buildFullCorrectMarks(stage));
  });

  it('正解鋪滿全部子矩陣 -> solved', () => {
    const result = validateStage(stage, getValueOf(marks));
    expect(result).toEqual({ status: 'solved' });
  });

  it('少一個 O -> incomplete，missing 為正確缺額數（1）', () => {
    const partial = { ...marks };
    const someKey = Object.keys(partial).find((k) => partial[k] === 2);
    delete partial[someKey];

    const result = validateStage(stage, getValueOf(partial));
    expect(result.status).toBe('incomplete');
    expect(result.missing).toBe(1);
  });

  it('多一個 O（在某子矩陣裡多點一格，未移除其他任何格）-> incomplete，missing 為負數（依實作：完整性檢查以總數為準，優先於子矩陣內合法性檢查，故不會是 invalid_grid）', () => {
    const extra = { ...marks };
    const sg = subgrids[0];
    let extraKey = null;
    outer: for (const valA of sg.headersA) {
      for (const valB of sg.headersB) {
        const k = cellKey(sg.catA, valA, sg.catB, valB);
        if (extra[k] !== 2) {
          extraKey = k;
          break outer;
        }
      }
    }
    expect(extraKey).not.toBeNull();
    extra[extraKey] = 2;

    const result = validateStage(stage, getValueOf(extra));
    expect(result.status).toBe('incomplete');
    expect(result.missing).toBeLessThan(0);
    expect(result.missing).toBe(-1);
  });

  it('同一行有兩個 O（總數不變，僅把某格的 O 挪到同行另一格，原欄位改為空）-> invalid_grid', () => {
    const bad = { ...marks };
    const sg = subgrids[0];
    const [valA0, valA1] = sg.headersA;
    const findB = (valA) =>
      sg.headersB.find((valB) => bad[cellKey(sg.catA, valA, sg.catB, valB)] === 2);
    const b0 = findB(valA0);
    const b1 = findB(valA1);
    expect(b0).toBeTruthy();
    expect(b1).toBeTruthy();

    // valA0 這一行多長出一個 O（在 b1 這欄），valA1 那一行原本的 O 被拿掉，
    // 總數不變（一加一減），但 valA0 這一行變成兩個 O、valA1 這一行變成零個。
    bad[cellKey(sg.catA, valA0, sg.catB, b1)] = 2;
    delete bad[cellKey(sg.catA, valA1, sg.catB, b1)];

    const result = validateStage(stage, getValueOf(bad));
    expect(result.status).toBe('invalid_grid');
    expect(result.grids).toContain(sg.key);
  });

  it('完整但錯誤的雙射（整列互換兩位嫌疑人的全部指派，各子矩陣仍是合法排列）-> wrong，relatedClueIndex 為有效索引', () => {
    const categories = stage.matrix_setup.dimensions.categories;
    const anchor = categories[0];
    const persons = stage.matrix_setup.headers[anchor];
    expect(persons.length).toBeGreaterThanOrEqual(2);
    const [p0, p1] = persons;
    const row0 = rows.find((r) => r[anchor] === p0);
    const row1 = rows.find((r) => r[anchor] === p1);

    const swapped = { ...marks };
    for (const sg of subgrids) {
      if (sg.catA !== anchor) continue;
      // 把 p0/p1 在此子矩陣的指派整組互換。
      delete swapped[cellKey(sg.catA, p0, sg.catB, row0[sg.catB])];
      delete swapped[cellKey(sg.catA, p1, sg.catB, row1[sg.catB])];
      swapped[cellKey(sg.catA, p0, sg.catB, row1[sg.catB])] = 2;
      swapped[cellKey(sg.catA, p1, sg.catB, row0[sg.catB])] = 2;
    }

    const result = validateStage(stage, getValueOf(swapped));
    expect(result.status).toBe('wrong');
    expect(typeof result.relatedClueIndex).toBe('number');
    expect(result.relatedClueIndex).toBeGreaterThanOrEqual(0);
    expect(result.relatedClueIndex).toBeLessThan(stage.clues.length);
  });
});

describe('validateStage — hard #71（full，K=4 N=4，6 個子矩陣，含跨矩陣一致性）', () => {
  let stage;
  let subgrids;
  let rows;
  let marks;

  beforeAll(() => {
    stage = loadStage('hard.json', 71);
    ({ subgrids, rows, marks } = buildFullCorrectMarks(stage));
  });

  it('正解鋪滿全部子矩陣 -> solved（跨矩陣一致性亦通過）', () => {
    const result = validateStage(stage, getValueOf(marks));
    expect(result).toEqual({ status: 'solved' });
  });

  it('對某個「兩個都非錨定類別」的子矩陣套用無不動點的錯位排列 -> inconsistent（不指出格子）', () => {
    const categories = stage.matrix_setup.dimensions.categories;
    const anchor = categories[0];
    // 找一個 catA、catB 皆非 anchor 的子矩陣（例如 times x locations）。
    const sg = subgrids.find((s) => s.catA !== anchor && s.catB !== anchor);
    expect(sg).toBeTruthy();

    const inconsistent = { ...marks };
    const headersB = sg.headersB;
    const n = headersB.length;

    // 先清空這個子矩陣原本的 O，再用「headersB 陣列位移一格」的錯位排列
    // 重新鋪 O：new_valB(valA) = headersB[(index(correct_valB(valA)) + 1) % n]。
    // 位移排列本身仍是合法雙射（每行每列恰一個 O），但因為位移量非 0，
    // 對任何 valA 而言 new_valB(valA) 必定 != correct_valB(valA)，
    // 因此每一位嫌疑人的 (catA, catB) 這一格都會與其 (anchor x catA)、
    // (anchor x catB) 兩個子矩陣鋪出的正解不一致，形成傳遞閉包矛盾。
    for (const valA of sg.headersA) {
      const oldValB = headersB.find(
        (valB) => inconsistent[cellKey(sg.catA, valA, sg.catB, valB)] === 2,
      );
      delete inconsistent[cellKey(sg.catA, valA, sg.catB, oldValB)];
    }
    for (const valA of sg.headersA) {
      const correctValB = rows.find((r) => r[sg.catA] === valA)[sg.catB];
      const idx = headersB.indexOf(correctValB);
      const shiftedValB = headersB[(idx + 1) % n];
      inconsistent[cellKey(sg.catA, valA, sg.catB, shiftedValB)] = 2;
    }

    // 位移排列仍是合法雙射，其餘子矩陣（含錨定子矩陣）完全未動，故完整性
    // 與子矩陣內合法性兩步驟皆應通過，才會走到跨矩陣一致性檢查。
    const result = validateStage(stage, getValueOf(inconsistent));
    expect(result).toEqual({ status: 'inconsistent' });
  });
});
