// tests/unit/data.test.mjs
// 世紀末邏輯偵探 —— public/data/ 題庫檔的單元測試
//
// tools/validate-stages.mjs 在被 import 時會立即執行 main()（沒有
// `if (import.meta.url === ...)` 的保護，且結尾直接呼叫 `main();`），
// 一旦驗證失敗還會呼叫 process.exit(1)。因此本測試檔「不」把它當模組
// import，而是以子程序（node tools/validate-stages.mjs）執行，檢查
// exit code 與輸出，這樣才不會讓 vitest 進程被 process.exit 打斷，
// 也才是它原本設計要被使用的方式（CI 把關腳本）。
//
// 除了跑子程序之外，本檔另外針對 GAME_PLAN_V2.md 第 7.1 節列出的
// 「index.json 引用檔案存在」「stage_id 全域唯一」「線索文字無簡體字」
// 直接在 JS 內做一次獨立檢查，作為 validate-stages.mjs 的交叉驗證
// （避免驗證腳本本身有邏輯錯誤卻無人發現）。

import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DATA_DIR = join(ROOT, 'public', 'data');
const VALIDATE_SCRIPT = join(ROOT, 'tools', 'validate-stages.mjs');

function loadJson(file) {
  return JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));
}

describe('public/data/ — 以子程序執行 tools/validate-stages.mjs（完整 schema + solver 重跑）', () => {
  it('exit code 為 0，且輸出「題庫驗證全數通過」', () => {
    let stdout = '';
    let status = 0;
    try {
      stdout = execFileSync('node', [VALIDATE_SCRIPT], { cwd: ROOT, encoding: 'utf8' });
    } catch (e) {
      status = e.status ?? 1;
      stdout = (e.stdout || '') + (e.stderr || '');
    }
    expect(status).toBe(0);
    expect(stdout).toContain('題庫驗證全數通過');
  });
});

describe('public/data/index.json — 引用檔案存在性', () => {
  const index = loadJson('index.json');
  const files = readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'));

  it('categories[].file_source 與 tutorial.file_source 皆存在於 public/data/', () => {
    const refs = [...index.categories.map((c) => c.file_source), index.tutorial.file_source];
    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) {
      expect(files).toContain(ref);
    }
  });

  it('categories 至少涵蓋 easy / medium / hard 三個難度 id', () => {
    const ids = index.categories.map((c) => c.id);
    expect(ids).toEqual(expect.arrayContaining(['easy', 'medium', 'hard']));
  });
});

describe('全題庫 — stage_id 全域唯一', () => {
  const files = readdirSync(DATA_DIR).filter((f) => f.endsWith('.json') && f !== 'index.json');

  it('所有 stage_id 在跨檔案範圍內互不重複', () => {
    const seen = new Map(); // stage_id -> file
    const dups = [];
    for (const file of files) {
      const data = loadJson(file);
      for (const stage of data.stages) {
        if (seen.has(stage.stage_id)) {
          dups.push(`stage_id ${stage.stage_id} 同時出現於 ${seen.get(stage.stage_id)} 與 ${file}`);
        } else {
          seen.set(stage.stage_id, file);
        }
      }
    }
    expect(dups).toEqual([]);
    expect(seen.size).toBeGreaterThan(0);
  });
});

describe('全題庫 — 線索文字無簡體字（抽驗）', () => {
  // 輕量抽驗清單：僅收「字形只存在於簡體字集」且高頻可能出現於偵探故事文字的字，
  // 與 tools/validate-stages.mjs 內完整黑名單邏輯相同精神（不可含繁簡通用字），
  // 此處僅作獨立交叉驗證，非取代該腳本內的完整清單。
  const SPOT_CHECK_CHARS = ['们', '发', '语', '词', '证', '谎', '记', '让', '谈', '钟', '银', '门', '车', '这', '还'];
  const files = readdirSync(DATA_DIR).filter((f) => f.endsWith('.json') && f !== 'index.json');

  it('抽驗 title / description / clues.text / hints 不含清單內簡體字', () => {
    const offenders = [];
    for (const file of files) {
      const data = loadJson(file);
      for (const stage of data.stages) {
        const texts = [
          ['title', stage.title],
          ['description', stage.description],
          ...stage.clues.map((c, i) => [`clues[${i}].text`, c.text]),
          ...stage.hints.map((h, i) => [`hints[${i}]`, h]),
        ];
        for (const [label, text] of texts) {
          for (const ch of SPOT_CHECK_CHARS) {
            if (text.includes(ch)) offenders.push(`${file} #${stage.stage_id} ${label} 含疑似簡體字「${ch}」`);
          }
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
