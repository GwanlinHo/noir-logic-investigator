// tests/unit/solver.test.mjs
// 世紀末邏輯偵探 —— tools/solver.mjs 單元測試
//
// solve(setup, conds) 介面：
//   setup: { categories: [...], headers: { cat: [值...] } }（categories[0] 必須是 'persons'）
//   conds: [{ op: 'link'|'neg'|'before', a: {cat,val}, b: {cat,val}, steps? }]
//   回傳: { solutions, solvedByPropagationOnly, propagationRounds }
//
// solve() 本身不回傳完整指派（assign），因此「答案正確」的驗證方式沿用
// tools/validate-stages.mjs 的手法：把正確答案以額外 link 線索釘入後，
// 確認整體仍然恰有一解（一致）；把錯誤答案釘入則應變成無解（矛盾），
// 藉此間接證明 solver 收斂到的唯一解確實等於預期答案。

import { describe, it, expect } from 'vitest';
import { solve } from '../../tools/solver.mjs';

// 依 setup 與「每人一列」的答案陣列，組出把答案釘死的 link 線索。
function pinAnswerConds(setup, answerRows) {
  const nonPerson = setup.categories.filter((c) => c !== 'persons');
  const conds = [];
  for (const row of answerRows) {
    for (const cat of nonPerson) {
      conds.push({ op: 'link', a: { cat: 'persons', val: row.persons }, b: { cat, val: row[cat] } });
    }
  }
  return conds;
}

describe('solver.solve — K=3 N=3 唯一解案例（link 錨定）', () => {
  const setup = {
    categories: ['persons', 'locations', 'items'],
    headers: {
      persons: ['甲', '乙', '丙'],
      locations: ['L1', 'L2', 'L3'],
      items: ['I1', 'I2', 'I3'],
    },
  };
  // 真實解答：甲->L1/I1，乙->L2/I2，丙->L3/I3（由消去法可唯一決定丙）。
  const conds = [
    { op: 'link', a: { cat: 'persons', val: '甲' }, b: { cat: 'locations', val: 'L1' } },
    { op: 'link', a: { cat: 'persons', val: '乙' }, b: { cat: 'locations', val: 'L2' } },
    { op: 'link', a: { cat: 'persons', val: '甲' }, b: { cat: 'items', val: 'I1' } },
    { op: 'link', a: { cat: 'persons', val: '乙' }, b: { cat: 'items', val: 'I2' } },
  ];

  it('solutions == 1 且僅靠傳播即可收斂', () => {
    const rep = solve(setup, conds);
    expect(rep.solutions).toBe(1);
    expect(rep.solvedByPropagationOnly).toBe(true);
  });

  it('答案正確：釘入真實答案後仍恰有一解（一致）', () => {
    const answers = [
      { persons: '甲', locations: 'L1', items: 'I1' },
      { persons: '乙', locations: 'L2', items: 'I2' },
      { persons: '丙', locations: 'L3', items: 'I3' },
    ];
    const rep = solve(setup, [...conds, ...pinAnswerConds(setup, answers)]);
    expect(rep.solutions).toBe(1);
  });

  it('答案錯誤：釘入錯誤答案後變成無解（矛盾）', () => {
    // 把丙硬釘成 L1（與線索矛盾的錯誤答案）。
    const wrongAnswers = [
      { persons: '甲', locations: 'L1', items: 'I1' },
      { persons: '乙', locations: 'L2', items: 'I2' },
      { persons: '丙', locations: 'L1', items: 'I3' }, // 錯誤：L1 已被甲佔用
    ];
    const rep = solve(setup, [...conds, ...pinAnswerConds(setup, wrongAnswers)]);
    expect(rep.solutions).toBe(0);
  });
});

describe('solver.solve — 多解案例（線索不足）', () => {
  const setup = {
    categories: ['persons', 'locations', 'items'],
    headers: {
      persons: ['甲', '乙', '丙'],
      locations: ['L1', 'L2', 'L3'],
      items: ['I1', 'I2', 'I3'],
    },
  };

  it('locations 完全確定，但 items 完全沒有線索 -> solutions >= 2（達 cap）', () => {
    const conds = [
      { op: 'link', a: { cat: 'persons', val: '甲' }, b: { cat: 'locations', val: 'L1' } },
      { op: 'link', a: { cat: 'persons', val: '乙' }, b: { cat: 'locations', val: 'L2' } },
      // items 類別完全沒有任何線索，3! = 6 種可能，solver cap 在 2 即停。
    ];
    const rep = solve(setup, conds);
    expect(rep.solutions).toBeGreaterThanOrEqual(2);
    expect(rep.solvedByPropagationOnly).toBe(false);
  });

  it('完全沒有任何線索 -> solutions >= 2', () => {
    const rep = solve(setup, []);
    expect(rep.solutions).toBeGreaterThanOrEqual(2);
    expect(rep.solvedByPropagationOnly).toBe(false);
  });
});

describe('solver.solve — 無解案例（矛盾線索）', () => {
  const setup = {
    categories: ['persons', 'locations'],
    headers: {
      persons: ['甲', '乙', '丙'],
      locations: ['L1', 'L2', 'L3'],
    },
  };

  it('同一人被 link 釘到兩個不同值 -> solutions == 0', () => {
    const conds = [
      { op: 'link', a: { cat: 'persons', val: '甲' }, b: { cat: 'locations', val: 'L1' } },
      { op: 'link', a: { cat: 'persons', val: '甲' }, b: { cat: 'locations', val: 'L2' } },
    ];
    const rep = solve(setup, conds);
    expect(rep.solutions).toBe(0);
    expect(rep.solvedByPropagationOnly).toBe(false);
  });

  it('link 與 neg 直接矛盾（釘死同一格又否定它）-> solutions == 0', () => {
    const conds = [
      { op: 'link', a: { cat: 'persons', val: '甲' }, b: { cat: 'locations', val: 'L1' } },
      { op: 'neg', a: { cat: 'persons', val: '甲' }, b: { cat: 'locations', val: 'L1' } },
    ];
    const rep = solve(setup, conds);
    expect(rep.solutions).toBe(0);
  });
});

describe('solver.solve — before 線索（times 有序）排序推理', () => {
  const setup = {
    categories: ['persons', 'times'],
    headers: {
      persons: ['甲', '乙', '丙'],
      // headers.times 陣列順序即時間先後（越前面越早）。
      times: ['T1', 'T2', 'T3'],
    },
  };

  it('甲早於乙、乙早於丙 -> 唯一解為 甲=T1,乙=T2,丙=T3，且僅靠傳播可解', () => {
    const conds = [
      { op: 'before', a: { cat: 'persons', val: '甲' }, b: { cat: 'persons', val: '乙' }, steps: null },
      { op: 'before', a: { cat: 'persons', val: '乙' }, b: { cat: 'persons', val: '丙' }, steps: null },
    ];
    const rep = solve(setup, conds);
    expect(rep.solutions).toBe(1);
    expect(rep.solvedByPropagationOnly).toBe(true);

    // 驗證答案正確：釘入 甲=T1,乙=T2,丙=T3 後仍一致；釘入顛倒順序則矛盾。
    const correctPin = [
      { op: 'link', a: { cat: 'persons', val: '甲' }, b: { cat: 'times', val: 'T1' } },
      { op: 'link', a: { cat: 'persons', val: '乙' }, b: { cat: 'times', val: 'T2' } },
      { op: 'link', a: { cat: 'persons', val: '丙' }, b: { cat: 'times', val: 'T3' } },
    ];
    expect(solve(setup, [...conds, ...correctPin]).solutions).toBe(1);

    const wrongPin = [
      { op: 'link', a: { cat: 'persons', val: '甲' }, b: { cat: 'times', val: 'T2' } },
      { op: 'link', a: { cat: 'persons', val: '乙' }, b: { cat: 'times', val: 'T1' } },
    ];
    expect(solve(setup, [...conds, ...wrongPin]).solutions).toBe(0);
  });

  it('指定間隔 steps 的 before：甲比乙早 2 格 -> 唯一解 甲=T1,乙=T3', () => {
    const setup4 = {
      categories: ['persons', 'times'],
      headers: {
        persons: ['甲', '乙', '丙', '丁'],
        times: ['T1', 'T2', 'T3', 'T4'],
      },
    };
    const conds = [
      { op: 'before', a: { cat: 'persons', val: '甲' }, b: { cat: 'persons', val: '乙' }, steps: 2 },
      { op: 'link', a: { cat: 'persons', val: '丙' }, b: { cat: 'times', val: 'T2' } },
      { op: 'link', a: { cat: 'persons', val: '丁' }, b: { cat: 'times', val: 'T4' } },
    ];
    const rep = solve(setup4, conds);
    expect(rep.solutions).toBe(1);
    const correctPin = [
      { op: 'link', a: { cat: 'persons', val: '甲' }, b: { cat: 'times', val: 'T1' } },
      { op: 'link', a: { cat: 'persons', val: '乙' }, b: { cat: 'times', val: 'T3' } },
    ];
    expect(solve(setup4, [...conds, ...correctPin]).solutions).toBe(1);
  });

  it('矛盾的 before（形成順序環）-> solutions == 0', () => {
    const conds = [
      { op: 'before', a: { cat: 'persons', val: '甲' }, b: { cat: 'persons', val: '乙' }, steps: null },
      { op: 'before', a: { cat: 'persons', val: '乙' }, b: { cat: 'persons', val: '丙' }, steps: null },
      { op: 'before', a: { cat: 'persons', val: '丙' }, b: { cat: 'persons', val: '甲' }, steps: null },
    ];
    const rep = solve(setup, conds);
    expect(rep.solutions).toBe(0);
  });
});

describe('solver.solve — solvedByPropagationOnly 旗標：傳播可解 vs 需回溯', () => {
  it('傳播可解案例：純錨定 link 線索應收斂為 solvedByPropagationOnly == true', () => {
    const setup = {
      categories: ['persons', 'locations', 'items'],
      headers: {
        persons: ['甲', '乙', '丙'],
        locations: ['L1', 'L2', 'L3'],
        items: ['I1', 'I2', 'I3'],
      },
    };
    const conds = [
      { op: 'link', a: { cat: 'persons', val: '甲' }, b: { cat: 'locations', val: 'L1' } },
      { op: 'link', a: { cat: 'persons', val: '乙' }, b: { cat: 'locations', val: 'L2' } },
      { op: 'link', a: { cat: 'persons', val: '甲' }, b: { cat: 'items', val: 'I1' } },
      { op: 'link', a: { cat: 'persons', val: '乙' }, b: { cat: 'items', val: 'I2' } },
    ];
    const rep = solve(setup, conds);
    expect(rep.solutions).toBe(1);
    expect(rep.solvedByPropagationOnly).toBe(true);
  });

  // 需要回溯的案例：取自已通過 validate-stages 驗證的真實題庫 public/data/hard.json
  // #71（solver_report.solvedByPropagationOnly === false）。手動構造一個「純傳播規則
  // （雙射行列互斥 + link/neg 錨定與交叉 + before 界限收縮）無法直接收斂、但確有唯一解」
  // 的最小案例並不容易保證真的卡住傳播（solver 的傳播規則本身頗強，容易被意外解開）；
  // 改用已知在真實生成流程中確實需要假設法（回溯）才能收斂的關卡線索組合，
  // 作為 solvedByPropagationOnly == false 的可重現案例。
  it('需回溯案例（取自 hard.json #71 的固定線索組合）：solutions == 1 且 solvedByPropagationOnly == false', () => {
    const setup = {
      categories: ['persons', 'times', 'locations', 'items'],
      headers: {
        persons: ['包商人', '麥小姐', '葛神父', '莫伯爵夫人'],
        times: ['21:00', '21:45', '23:15', '午夜零時'],
        locations: ['吸菸室', '餐車', '頭等臥舖', '司機室'],
        items: ['銀懷錶', '褪色車票', '皮質手套', '鍍金打火機'],
      },
    };
    const conds = [
      { op: 'before', a: { cat: 'items', val: '鍍金打火機' }, b: { cat: 'items', val: '皮質手套' }, steps: null },
      { op: 'link', a: { cat: 'times', val: '21:45' }, b: { cat: 'items', val: '銀懷錶' } },
      { op: 'before', a: { cat: 'items', val: '鍍金打火機' }, b: { cat: 'locations', val: '頭等臥舖' }, steps: 1 },
      { op: 'neg', a: { cat: 'times', val: '午夜零時' }, b: { cat: 'locations', val: '餐車' } },
      { op: 'before', a: { cat: 'locations', val: '吸菸室' }, b: { cat: 'locations', val: '司機室' }, steps: 2 },
      { op: 'before', a: { cat: 'persons', val: '葛神父' }, b: { cat: 'persons', val: '包商人' }, steps: 1 },
      { op: 'before', a: { cat: 'persons', val: '莫伯爵夫人' }, b: { cat: 'persons', val: '葛神父' }, steps: null },
      { op: 'before', a: { cat: 'persons', val: '麥小姐' }, b: { cat: 'persons', val: '莫伯爵夫人' }, steps: null },
    ];
    const rep = solve(setup, conds);
    expect(rep.solutions).toBe(1);
    expect(rep.solvedByPropagationOnly).toBe(false);
  });
});
