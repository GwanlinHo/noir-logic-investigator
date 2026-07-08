// tests/unit/matrix.test.mjs
// 世紀末邏輯偵探 —— src/composables/useMatrix.js 單元測試（GAME_PLAN_V2.md 2.2、3.1 節）
//
// buildSubgrids / computeDerivedMarks 等為明確標示「不依賴 Vue / Pinia」的
// 純函式，直接測；useMatrix() 本身是組合式函式，但只用到 Vue 的 reactive
// API（computed/reactive/ref/watch），不需要元件實例即可運作（onUnmounted
// 在無作用中元件時只會 console.warn，不影響測試），故以 options.progress
// 注入假物件、options.autoSave:false 停用存檔，直接在 Node 測試環境呼叫。

import { describe, it, expect } from 'vitest';
import { ref } from 'vue';
import {
  buildSubgrids,
  cellKey,
  computeDerivedMarks,
  useMatrix,
} from '../../src/composables/useMatrix.js';

describe('buildSubgrids — anchored（K=3）', () => {
  const matrixSetup = {
    dimensions: { categories: ['persons', 'locations', 'items'] },
    headers: {
      persons: ['甲', '乙', '丙'],
      locations: ['L1', 'L2', 'L3'],
      items: ['I1', 'I2', 'I3'],
    },
  };

  it('產生 K-1 = 2 個子矩陣，皆以 persons 為 catA（錨定）', () => {
    const subgrids = buildSubgrids(matrixSetup, 'anchored');
    expect(subgrids).toHaveLength(2);
    expect(subgrids.every((sg) => sg.catA === 'persons')).toBe(true);
    expect(subgrids.map((sg) => sg.catB)).toEqual(['locations', 'items']);
  });

  it('rowBand 固定為 0，colIndex 依序遞增', () => {
    const subgrids = buildSubgrids(matrixSetup, 'anchored');
    expect(subgrids.map((sg) => sg.rowBand)).toEqual([0, 0]);
    expect(subgrids.map((sg) => sg.colIndex)).toEqual([0, 1]);
  });

  it('headersA/headersB 取自 matrix_setup.headers', () => {
    const [sg0] = buildSubgrids(matrixSetup, 'anchored');
    expect(sg0.headersA).toEqual(['甲', '乙', '丙']);
    expect(sg0.headersB).toEqual(['L1', 'L2', 'L3']);
  });
});

describe('buildSubgrids — full（K=4）階梯排列', () => {
  const matrixSetup = {
    dimensions: { categories: ['persons', 'times', 'locations', 'items'] },
    headers: {
      persons: ['甲', '乙', '丙', '丁'],
      times: ['T1', 'T2', 'T3', 'T4'],
      locations: ['L1', 'L2', 'L3', 'L4'],
      items: ['I1', 'I2', 'I3', 'I4'],
    },
  };

  it('產生 K*(K-1)/2 = 6 個子矩陣（所有兩兩配對）', () => {
    const subgrids = buildSubgrids(matrixSetup, 'full');
    expect(subgrids).toHaveLength(6);
    expect(subgrids.map((sg) => sg.key)).toEqual([
      'persons:times',
      'persons:locations',
      'persons:items',
      'times:locations',
      'times:items',
      'locations:items',
    ]);
  });

  it('階梯排列正確：rowBand=i、colIndex=j-1（i<j 為類別索引）', () => {
    const subgrids = buildSubgrids(matrixSetup, 'full');
    const bands = subgrids.map((sg) => [sg.rowBand, sg.colIndex]);
    // (i,j) 依序為 (0,1)(0,2)(0,3)(1,2)(1,3)(2,3) -> (rowBand,colIndex):
    expect(bands).toEqual([
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 1],
      [1, 2],
      [2, 2],
    ]);
  });
});

// 建一個簡單的 anchored 舞台（K=2、N=3），供 cycle / derivedMarks 測試共用。
function makeSimpleStage() {
  return ref({
    stage_id: 1,
    grid_mode: 'anchored',
    matrix_setup: {
      dimensions: { categories: ['persons', 'locations'] },
      headers: {
        persons: ['甲', '乙', '丙'],
        locations: ['X', 'Y', 'Z'],
      },
    },
  });
}

function makeMatrix(stageRef) {
  // progress 給空物件即可：autoSave:false 使 persist() 提前 return，
  // 不會真的呼叫 progress.saveStageState。
  return useMatrix(stageRef, { progress: {}, autoSave: false });
}

describe('useMatrix().cycle — 0 -> 1 -> 2 -> 0 循環', () => {
  it('依序點擊同一格：空白 -> X -> O -> 空白', () => {
    const matrix = makeMatrix(makeSimpleStage());
    const key = cellKey('persons', '甲', 'locations', 'X');

    expect(matrix.displayValue(key)).toBe(0);

    matrix.cycle(key);
    expect(matrix.userMarks[key]).toBe(1);
    expect(matrix.displayValue(key)).toBe(1);

    matrix.cycle(key);
    expect(matrix.userMarks[key]).toBe(2);
    expect(matrix.displayValue(key)).toBe(2);

    matrix.cycle(key);
    expect(matrix.userMarks[key]).toBeUndefined();
    expect(matrix.displayValue(key)).toBe(0);
  });
});

describe('useMatrix() — derivedMarks 雙層標記模型迴歸案例', () => {
  it('點 O 後，同行同列的空白格自動推導為 X（derivedMarks=1）', () => {
    const matrix = makeMatrix(makeSimpleStage());
    const keyAX = cellKey('persons', '甲', 'locations', 'X');

    matrix.cycle(keyAX); // -> 1 (X)
    matrix.cycle(keyAX); // -> 2 (O)

    // 同行（甲）其餘欄位
    expect(matrix.derivedMarks[cellKey('persons', '甲', 'locations', 'Y')]).toBe(1);
    expect(matrix.derivedMarks[cellKey('persons', '甲', 'locations', 'Z')]).toBe(1);
    // 同列（X）其餘列
    expect(matrix.derivedMarks[cellKey('persons', '乙', 'locations', 'X')]).toBe(1);
    expect(matrix.derivedMarks[cellKey('persons', '丙', 'locations', 'X')]).toBe(1);
    // 非同行同列者不受影響
    expect(matrix.derivedMarks[cellKey('persons', '乙', 'locations', 'Y')]).toBeUndefined();

    expect(matrix.isDerived(cellKey('persons', '甲', 'locations', 'Y'))).toBe(true);
  });

  it('取消該 O 後，derivedMarks 整組重算並消失', () => {
    const matrix = makeMatrix(makeSimpleStage());
    const keyAX = cellKey('persons', '甲', 'locations', 'X');

    matrix.cycle(keyAX); // 0 -> 1
    matrix.cycle(keyAX); // 1 -> 2 (O)
    expect(matrix.derivedMarks[cellKey('persons', '甲', 'locations', 'Y')]).toBe(1);

    matrix.cycle(keyAX); // 2 -> 0，取消

    expect(matrix.userMarks[keyAX]).toBeUndefined();
    expect(Object.keys(matrix.derivedMarks)).toHaveLength(0);
  });

  it('兩個 O 交錯後取消其一，另一個的 derived 保留（雙層模型核心迴歸案例）', () => {
    const matrix = makeMatrix(makeSimpleStage());
    const keyAX = cellKey('persons', '甲', 'locations', 'X'); // row 甲, col X
    const keyBY = cellKey('persons', '乙', 'locations', 'Y'); // row 乙, col Y（不同行不同列，兩者互不衝突）

    // 交錯點出兩個 O：甲-X 與 乙-Y
    matrix.cycle(keyAX);
    matrix.cycle(keyAX); // -> O
    matrix.cycle(keyBY);
    matrix.cycle(keyBY); // -> O

    // 交錯後應同時具備兩組推導：
    expect(matrix.derivedMarks[cellKey('persons', '甲', 'locations', 'Y')]).toBe(1); // 來自甲-X（同行）與乙-Y（同列）雙重來源
    expect(matrix.derivedMarks[cellKey('persons', '甲', 'locations', 'Z')]).toBe(1); // 來自甲-X（同行）
    expect(matrix.derivedMarks[cellKey('persons', '丙', 'locations', 'X')]).toBe(1); // 來自甲-X（同列）
    expect(matrix.derivedMarks[cellKey('persons', '乙', 'locations', 'X')]).toBe(1); // 來自乙-Y（同行）
    expect(matrix.derivedMarks[cellKey('persons', '丙', 'locations', 'Y')]).toBe(1); // 來自乙-Y（同列）

    // 取消甲-X 這個 O（2 -> 0）
    matrix.cycle(keyAX);
    expect(matrix.userMarks[keyAX]).toBeUndefined();

    // 乙-Y 仍是 O，其推導（同行的乙-X、同列的丙-Y）應保留
    expect(matrix.userMarks[keyBY]).toBe(2);
    expect(matrix.derivedMarks[cellKey('persons', '乙', 'locations', 'X')]).toBe(1);
    expect(matrix.derivedMarks[cellKey('persons', '丙', 'locations', 'Y')]).toBe(1);
    // 甲-Y 仍應是 1：雖然來自甲-X 的來源已消失，但仍是乙-Y 同列的推導對象
    expect(matrix.derivedMarks[cellKey('persons', '甲', 'locations', 'Y')]).toBe(1);

    // 只依賴甲-X 的推導（甲-Z、丙-X）應隨甲-X 被取消而消失
    expect(matrix.derivedMarks[cellKey('persons', '甲', 'locations', 'Z')]).toBeUndefined();
    expect(matrix.derivedMarks[cellKey('persons', '丙', 'locations', 'X')]).toBeUndefined();
  });

  it('userMarks 的 X 不被 derived 覆寫：手動標記的 X 於重算後仍視為玩家自己標的，不會被歸類為系統推導', () => {
    const matrix = makeMatrix(makeSimpleStage());
    const keyAX = cellKey('persons', '甲', 'locations', 'X');
    const keyAY = cellKey('persons', '甲', 'locations', 'Y'); // 同一行，之後會被系統推導成 1

    // 玩家先手動把 甲-Y 標成 X（userMarks=1）
    matrix.cycle(keyAY);
    expect(matrix.userMarks[keyAY]).toBe(1);

    // 再點 甲-X 成為 O，觸發同行推導；甲-Y 理應仍顯示 1，但因為
    // userMarks 優先於 derivedMarks，且推導不會去改寫 userMarks，
    // 甲-Y 應繼續被視為「玩家標的 X」而非「系統推導的 X」。
    matrix.cycle(keyAX);
    matrix.cycle(keyAX); // -> O

    expect(matrix.userMarks[keyAY]).toBe(1); // 玩家的手動標記完全未被動過
    expect(matrix.displayValue(keyAY)).toBe(1);
    expect(matrix.isDerived(keyAY)).toBe(false); // 不應被誤判為系統推導

    // 取消 甲-X 的 O 之後，甲-Y 的玩家手動 X 仍應原封不動地保留。
    matrix.cycle(keyAX); // O -> 0
    expect(matrix.userMarks[keyAY]).toBe(1);
    expect(matrix.displayValue(keyAY)).toBe(1);
  });
});

describe('computeDerivedMarks — 純函式直接測試（不經 useMatrix 組合式函式）', () => {
  const matrixSetup = {
    dimensions: { categories: ['persons', 'locations'] },
    headers: {
      persons: ['甲', '乙', '丙'],
      locations: ['X', 'Y', 'Z'],
    },
  };
  const subgrids = buildSubgrids(matrixSetup, 'anchored');

  it('無任何 O 時，derivedMarks 為空物件', () => {
    expect(computeDerivedMarks(subgrids, {})).toEqual({});
  });

  it('單一 O 推導出同行同列共 4 格 X，總數等於 2*(N-1)', () => {
    const userMarks = { [cellKey('persons', '甲', 'locations', 'X')]: 2 };
    const derived = computeDerivedMarks(subgrids, userMarks);
    expect(Object.keys(derived)).toHaveLength(4);
  });

  it('已是 O 的格子不會被推導覆寫成 X（同列另一格玩家自己標了 O，維持不變不受影響）', () => {
    // 甲-X 與乙-Y 皆為 O（不同行不同列，結構上不衝突，只是驗證引擎另有職責判斷是否合法）。
    const userMarks = {
      [cellKey('persons', '甲', 'locations', 'X')]: 2,
      [cellKey('persons', '乙', 'locations', 'Y')]: 2,
    };
    const derived = computeDerivedMarks(subgrids, userMarks);
    // 甲-Y 與乙-X 皆應該是 1（交叉推導），但 O 格本身絕不會出現在 derived 內。
    expect(derived[cellKey('persons', '甲', 'locations', 'X')]).toBeUndefined();
    expect(derived[cellKey('persons', '乙', 'locations', 'Y')]).toBeUndefined();
  });
});
