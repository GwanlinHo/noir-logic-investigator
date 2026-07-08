// tools/validate-stages.mjs
// 世紀末邏輯偵探 —— 題庫驗證工具（CI 把關用）
//
// 讀取 public/data/ 下所有題庫檔逐關驗證：
//   1. zod schema 通過
//   2. answers_b64 可解碼且結構正確（與 matrix_setup 一致的完整雙射）
//   3. solver 重跑：唯一解、答案吻合、難度規則（easy/medium 必須僅傳播可解）
//   4. 線索與提示文字非空、不含常見簡體字
//   5. stage_id 全域唯一，且落在該難度的編號區間
//
// 結束碼非 0 表示驗證失敗。輸出逐檔統計表。

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { solve } from './solver.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = join(ROOT, 'public', 'data');

// --- 難度規則 ---
const DIFF_RULES = {
  tutorial: { K: 2, N: 3, grid_mode: 'anchored', idMin: 1, idMax: 10, propOnly: true },
  easy: { K: 3, N: 3, grid_mode: 'anchored', idMin: 11, idMax: 40, propOnly: true },
  medium: { K: 4, N: 4, grid_mode: 'anchored', idMin: 41, idMax: 70, propOnly: true },
  hard: { K: 4, N: 4, grid_mode: 'full', idMin: 71, idMax: 99, propOnly: false },
};

// --- 常見簡體字黑名單 ---
// 注意：僅收「該字形只存在於簡體字集」的字（如 们、发、时），
// 繁簡通用字（如 查、房、明、理、品）一律不得列入，否則會誤殺正常繁體文字。
const SIMPLIFIED_CHARS =
  '们发见说话语词诉请读谁证询谎记让谈议论识谢误' +
  '钟银针钱铁锁错镜钥门问间闻风飞马驶鱼鸟鸡' +
  '车轨边达过还进运这远违迟纸线组织经结给绝继续红级纪' +
  '贝财责贼购货质费资赛页顶顺须题颜' +
  '仅众优伤华单卖长张现观觉视规计订认讨' +
  '时实书点断处备恶爱惊惧业严丽举义乌乐乔习乡' +
  '园圆图团国声妇学写军农冻刘则刚创动势劳医区变' +
  '号吓吗听启员响坏块坚头夹夺奖妈审对寻导将' +
  '岁岛币师带帮广庄庆应庙废开异弃归忆忧怀态总恋' +
  '戏战执扩扫扬护报拥损换温湿满灯热' +
  '狱环电画畅疗监盘码离种积称笔简类' +
  '罚罗职联肃胁脏脑脸舱苏药虑亏亲仓仪价伞伟传伦' +
  '无为么与专丛东丝两丧个丰临';
const simplifiedSet = new Set([...SIMPLIFIED_CHARS]);

function findSimplified(text) {
  const hits = [];
  for (const ch of text) if (simplifiedSet.has(ch)) hits.push(ch);
  return hits;
}

// --- zod schema ---
const RefSchema = z.object({ cat: z.string().min(1), val: z.string().min(1) });
const CondSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('link'), a: RefSchema, b: RefSchema }),
  z.object({ op: z.literal('neg'), a: RefSchema, b: RefSchema }),
  z.object({ op: z.literal('before'), a: RefSchema, b: RefSchema, steps: z.number().int().positive().nullable() }),
]);
const ClueSchema = z.object({ text: z.string().min(1), cond: CondSchema });
const StageSchema = z.object({
  stage_id: z.number().int().positive(),
  title: z.string().min(1),
  difficulty: z.enum(['tutorial', 'easy', 'medium', 'hard']),
  description: z.string().min(1),
  clues: z.array(ClueSchema).min(1),
  matrix_setup: z.object({
    dimensions: z.object({
      categoryCount: z.number().int().min(2),
      elementCount: z.number().int().min(2),
      categories: z.array(z.string().min(1)).min(2),
    }),
    headers: z.record(z.string(), z.array(z.string().min(1))),
  }),
  grid_mode: z.enum(['anchored', 'full']),
  answers_b64: z.string().min(1),
  hints: z.array(z.string().min(1)).min(2).max(3),
  generator_seed: z.number().int(),
  solver_report: z.object({
    solutions: z.number().int(),
    solvedByPropagationOnly: z.boolean(),
    propagationRounds: z.number().int(),
    clueCount: z.number().int().optional(),
  }),
});
const FileSchema = z.object({
  difficulty: z.enum(['tutorial', 'easy', 'medium', 'hard']),
  stages: z.array(StageSchema).min(1),
});
const IndexSchema = z.object({
  categories: z.array(z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    dimension_description: z.string().min(1),
    file_source: z.string().min(1),
  })).min(3),
  tutorial: z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    dimension_description: z.string().min(1),
    file_source: z.string().min(1),
  }),
});

// --- 驗證單一關卡，回傳錯誤訊息陣列（空陣列 = 通過） ---
function validateStage(stage) {
  const errs = [];
  const rules = DIFF_RULES[stage.difficulty];
  const setup = stage.matrix_setup;
  const cats = setup.dimensions.categories;
  const N = setup.dimensions.elementCount;

  // 編號區間
  if (stage.stage_id < rules.idMin || stage.stage_id > rules.idMax) {
    errs.push(`stage_id ${stage.stage_id} 不在難度 ${stage.difficulty} 的區間 [${rules.idMin}, ${rules.idMax}]`);
  }
  // 難度維度
  if (setup.dimensions.categoryCount !== rules.K) errs.push(`類別數 ${setup.dimensions.categoryCount} != ${rules.K}`);
  if (N !== rules.N) errs.push(`元素數 ${N} != ${rules.N}`);
  if (stage.grid_mode !== rules.grid_mode) errs.push(`grid_mode ${stage.grid_mode} != ${rules.grid_mode}`);
  if (cats.length !== setup.dimensions.categoryCount) errs.push('categories 長度與 categoryCount 不符');
  if (cats[0] !== 'persons') errs.push('第一個類別必須是 persons');

  // headers 完整性
  for (const cat of cats) {
    const h = setup.headers[cat];
    if (!h) { errs.push(`headers 缺類別 ${cat}`); continue; }
    if (h.length !== N) errs.push(`headers.${cat} 長度 ${h.length} != ${N}`);
    if (new Set(h).size !== h.length) errs.push(`headers.${cat} 含重複元素`);
  }

  // answers_b64 解碼與結構
  let answers = null;
  try {
    answers = JSON.parse(Buffer.from(stage.answers_b64, 'base64').toString('utf8'));
  } catch {
    errs.push('answers_b64 無法解碼為 JSON');
  }
  if (answers) {
    if (!Array.isArray(answers) || answers.length !== N) {
      errs.push('answers 應為長度 N 的陣列');
    } else {
      for (const cat of cats) {
        const vals = answers.map((row) => row[cat]);
        if (vals.some((v) => typeof v !== 'string' || !v)) { errs.push(`answers 缺 ${cat} 欄位`); continue; }
        const expect = new Set(setup.headers[cat] || []);
        if (vals.length !== new Set(vals).size) errs.push(`answers.${cat} 有重複值（非雙射）`);
        for (const v of vals) if (!expect.has(v)) errs.push(`answers.${cat} 出現 headers 沒有的值：${v}`);
      }
    }
  }

  // solver 重跑
  try {
    const rep = solve({ categories: cats, headers: setup.headers }, stage.clues.map((c) => c.cond));
    if (rep.solutions !== 1) errs.push(`solver 解數 ${rep.solutions} != 1`);
    if (rules.propOnly && !rep.solvedByPropagationOnly) errs.push('難度規則要求僅傳播可解，但 solver 回報需假設法');
    if (rep.solvedByPropagationOnly !== stage.solver_report.solvedByPropagationOnly) {
      errs.push('solver_report.solvedByPropagationOnly 與重跑結果不符');
    }
    // 唯一解須與 answers 吻合：把 answers 當額外 link 線索加入後仍須恰一解。
    if (answers && Array.isArray(answers) && answers.length === N && errs.length === 0) {
      const pin = [];
      for (const row of answers) {
        for (const cat of cats) {
          if (cat === 'persons') continue;
          pin.push({ op: 'link', a: { cat: 'persons', val: row.persons }, b: { cat, val: row[cat] } });
        }
      }
      const rep2 = solve({ categories: cats, headers: setup.headers }, [...stage.clues.map((c) => c.cond), ...pin]);
      if (rep2.solutions !== 1) errs.push('answers 與線索的唯一解不一致');
    }
  } catch (e) {
    errs.push(`solver 執行失敗：${e.message}`);
  }

  // 文字檢查：線索、提示、標題、描述非空且無常見簡體字
  const texts = [
    ['title', stage.title], ['description', stage.description],
    ...stage.clues.map((c, i) => [`clues[${i}].text`, c.text]),
    ...stage.hints.map((h, i) => [`hints[${i}]`, h]),
  ];
  for (const [label, text] of texts) {
    if (!text || !text.trim()) errs.push(`${label} 為空白`);
    const hits = findSimplified(text);
    if (hits.length) errs.push(`${label} 含疑似簡體字：${[...new Set(hits)].join(' ')}`);
  }

  return errs;
}

// --- 主流程 ---
function main() {
  let files;
  try {
    files = readdirSync(DATA_DIR).filter((f) => f.endsWith('.json')).sort();
  } catch {
    console.error(`[X] 找不到題庫目錄：${DATA_DIR}`);
    process.exit(1);
  }
  if (!files.length) {
    console.error('[X] public/data/ 下沒有任何題庫檔');
    process.exit(1);
  }

  let totalStages = 0;
  let totalErrors = 0;
  const seenIds = new Map(); // stage_id -> 檔名
  const rows = [];

  for (const file of files) {
    const path = join(DATA_DIR, file);
    let raw;
    try {
      raw = JSON.parse(readFileSync(path, 'utf8'));
    } catch (e) {
      rows.push({ file, stages: 0, pass: 0, fail: 1 });
      console.error(`[X] ${file}: JSON 解析失敗 —— ${e.message}`);
      totalErrors++;
      continue;
    }

    // index.json 走獨立 schema
    if (file === 'index.json') {
      const r = IndexSchema.safeParse(raw);
      if (!r.success) {
        console.error(`[X] index.json schema 錯誤：${r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('；')}`);
        totalErrors++;
        rows.push({ file, stages: '-', pass: 0, fail: 1 });
      } else {
        // 檢查 file_source 都存在
        const refs = [...raw.categories.map((c) => c.file_source), raw.tutorial.file_source];
        let bad = 0;
        for (const ref of refs) {
          if (!files.includes(ref)) { console.error(`[X] index.json 引用了不存在的檔案：${ref}`); bad++; }
        }
        totalErrors += bad;
        rows.push({ file, stages: '-', pass: bad ? 0 : 1, fail: bad ? 1 : 0 });
      }
      continue;
    }

    const parsed = FileSchema.safeParse(raw);
    if (!parsed.success) {
      const msgs = parsed.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`);
      console.error(`[X] ${file}: schema 錯誤 —— ${msgs.join('；')}`);
      totalErrors++;
      rows.push({ file, stages: Array.isArray(raw.stages) ? raw.stages.length : 0, pass: 0, fail: 1 });
      continue;
    }

    let pass = 0, fail = 0;
    for (const stage of parsed.data.stages) {
      totalStages++;
      const errs = [];
      if (stage.difficulty !== parsed.data.difficulty) errs.push(`關卡難度 ${stage.difficulty} 與檔案難度 ${parsed.data.difficulty} 不符`);
      if (seenIds.has(stage.stage_id)) errs.push(`stage_id ${stage.stage_id} 與 ${seenIds.get(stage.stage_id)} 重複`);
      else seenIds.set(stage.stage_id, file);
      errs.push(...validateStage(stage));
      if (errs.length) {
        fail++;
        totalErrors += errs.length;
        for (const e of errs) console.error(`[X] ${file} #${stage.stage_id}: ${e}`);
      } else {
        pass++;
      }
    }
    rows.push({ file, stages: parsed.data.stages.length, pass, fail });
  }

  // 統計表
  console.log('');
  console.log('檔案                 關卡數   通過   失敗');
  console.log('------------------------------------------');
  for (const r of rows) {
    console.log(`${r.file.padEnd(20)} ${String(r.stages).padStart(4)}   ${String(r.pass).padStart(4)}   ${String(r.fail).padStart(4)}`);
  }
  console.log('------------------------------------------');
  console.log(`合計關卡 ${totalStages}，錯誤 ${totalErrors} 項`);
  if (totalErrors > 0) {
    console.log('[X] 題庫驗證失敗');
    process.exit(1);
  }
  console.log('[O] 題庫驗證全數通過');
}

main();
