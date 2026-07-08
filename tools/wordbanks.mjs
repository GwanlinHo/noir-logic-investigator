// tools/wordbanks.mjs
// 世紀末邏輯偵探 —— 繁體中文主題詞庫與線索文字模板
//
// 四組主題：午夜快車、濱海郵輪、古堡宅邸、歌劇院。
// 每組含 persons/times/locations/items 各至少 6 個候選詞、案件描述模板 2 條，
// 以及每種線索型別（link / neg / before）的偵探小說語氣故事文字模板。
//
// 重要：線索文字一律由 cond 物件 + 模板機械生成（見 renderClue），
// 文字與邏輯永不脫鉤。times 依陣列順序即為時間先後（越前面越早）。

// 依類別把「某個值」轉為描述其擁有者的名詞片語，供交叉線索使用。
// 例：locations/餐車 -> 「待在餐車的那位」。
function ownerPhrase(cat, valName) {
  switch (cat) {
    case 'persons': return valName;
    case 'times': return `在${valName}現身的那位`;
    case 'locations': return `待在${valName}的那位`;
    case 'items': return `持有${valName}的那位`;
    default: return `與${valName}相關的那位`;
  }
}

// person 錨定線索中，把某屬性接到人名之後的連接語。
function anchorPredicate(cat, valName) {
  switch (cat) {
    case 'times': return `於${valName}現身`;
    case 'locations': return `當時待在${valName}`;
    case 'items': return `身上帶著${valName}`;
    default: return `與${valName}有關`;
  }
}

// 依主題與 cond 生成線索文字。ref.val 為元素顯示名稱（cond 以名稱為準）。
// pick 為在多個模板間挑選的函式（種子化，可重現）。
export function renderClue(theme, cond, pick) {
  const t = theme.templates;
  const a = cond.a, b = cond.b;
  const isAnchor = (r) => r.cat === 'persons';

  if (cond.op === 'link') {
    if (isAnchor(a) || isAnchor(b)) {
      const person = isAnchor(a) ? a : b;
      const attr = isAnchor(a) ? b : a;
      const tmpl = pick(t.link_anchor);
      return tmpl
        .replace('{person}', person.val)
        .replace('{pred}', anchorPredicate(attr.cat, attr.val));
    }
    const tmpl = pick(t.link_cross);
    return tmpl
      .replace('{a}', ownerPhrase(a.cat, a.val))
      .replace('{b}', ownerPhrase(b.cat, b.val));
  }

  if (cond.op === 'neg') {
    if (isAnchor(a) || isAnchor(b)) {
      const person = isAnchor(a) ? a : b;
      const attr = isAnchor(a) ? b : a;
      const tmpl = pick(t.neg_anchor);
      return tmpl
        .replace('{person}', person.val)
        .replace('{pred}', anchorPredicate(attr.cat, attr.val));
    }
    const tmpl = pick(t.neg_cross);
    return tmpl
      .replace('{a}', ownerPhrase(a.cat, a.val))
      .replace('{b}', ownerPhrase(b.cat, b.val));
  }

  if (cond.op === 'before') {
    const aP = ownerPhrase(a.cat, a.val);
    const bP = ownerPhrase(b.cat, b.val);
    if (cond.steps == null) {
      return pick(t.before_any).replace('{a}', aP).replace('{b}', bP);
    }
    return pick(t.before_steps)
      .replace('{a}', aP)
      .replace('{b}', bP)
      .replace('{k}', String(cond.steps));
  }

  throw new Error(`未知線索型別：${cond.op}`);
}

// 四組主題詞庫。人物走「姓 + 身分」風格，各主題不重複。
export const THEMES = [
  {
    id: 'midnight_express',
    name: '午夜快車',
    descriptions: [
      '午夜快車在暴風雪中停駛，頭等車廂裡一名旅客再也沒有醒來。列車長把所有人的口供交到你手上——真相就藏在這班車的每一節車廂之間。',
      '汽笛長鳴的深夜，一樁竊案驚動了整列快車。乘客各執一詞，唯有交叉比對時間、車廂與隨身之物，才能揪出說謊的那一位。',
    ],
    elements: {
      persons: ['韓上校', '莫伯爵夫人', '費醫生', '麥小姐', '包商人', '葛神父'],
      times: ['21:00', '21:45', '22:30', '23:15', '午夜零時', '01:20'],
      locations: ['頭等臥舖', '餐車', '觀景車廂', '吸菸室', '行李車廂', '司機室'],
      items: ['銀懷錶', '皮質手套', '褪色車票', '鍍金打火機', '絲質圍巾', '旅行日記'],
    },
    templates: {
      link_anchor: [
        '列車長的證詞把{person}釘死了：案發時，{person}{pred}。',
        '翻遍旅客名冊後可以確定，{person}{pred}。',
        '不必再懷疑，{person}{pred}，這一點證據確鑿。',
      ],
      link_cross: [
        '{a}，正是{b}——這兩條線索指向同一個人。',
        '車廂裡的耳語透露：{a}和{b}其實是同一個人。',
      ],
      neg_anchor: [
        '至少有一件事很清楚：{person}並非{pred}的那個人。',
        '{person}矢口否認，而現場也還她清白——她絕不是{pred}的那位。',
        '無論如何，說{person}{pred}是講不通的，這條路可以劃掉。',
      ],
      neg_cross: [
        '{a}與{b}絕非同一人，兩人的行蹤兜不攏。',
        '別被誤導了，{a}和{b}是兩個不同的人。',
      ],
      before_any: [
        '{a}離開視線的時間，明顯早於{b}。',
        '在時刻表上，{a}的身影比{b}更早出現。',
      ],
      before_steps: [
        '{a}比{b}整整早了{k}個時段現身。',
        '對照時刻表，{a}的行蹤比{b}早了{k}格。',
      ],
    },
  },
  {
    id: 'seaside_cruise',
    name: '濱海郵輪',
    descriptions: [
      '豪華郵輪駛離港口的第一夜，一場宴會後有人失蹤，甲板上只留下未竟的線索。船長把調查權交給了你。',
      '海上無處可逃，一件貴重之物在午夜前不翼而飛。乘客的說詞像浪一樣起伏，唯有理清時間與艙房才能靠岸。',
    ],
    elements: {
      persons: ['郝船長', '藍歌手', '佟富商', '蘇畫家', '聶記者', '樂領事'],
      times: ['傍晚六時', '七時半', '晚間九時', '十時整', '十一時半', '深夜一時'],
      locations: ['宴會廳', '上層甲板', '船長室', '鍋爐機艙', '圖書沙龍', '救生艇區'],
      items: ['珍珠項鍊', '航海羅盤', '空酒瓶', '密封信封', '象牙菸嘴', '褪色照片'],
    },
    templates: {
      link_anchor: [
        '侍者的回憶很篤定：{person}{pred}。',
        '船上的登記簿寫得明白，{person}{pred}。',
        '這一點毋庸置疑——{person}{pred}。',
      ],
      link_cross: [
        '{a}，其實就是{b}，同一個人罷了。',
        '順著甲板上的腳印，{a}與{b}指向同一人。',
      ],
      neg_anchor: [
        '{person}有充分的不在場說明，她並非{pred}的那位。',
        '可以放心排除：{person}絕不是{pred}的人。',
        '「{person}{pred}」這個說法與其他證詞相牴觸，不能成立。',
      ],
      neg_cross: [
        '{a}與{b}並非同一人，別把兩人混為一談。',
        '海風吹散了誤會：{a}和{b}是兩個不同的人。',
      ],
      before_any: [
        '{a}回艙的時刻，早於{b}。',
        '按航行日誌，{a}比{b}更早現身。',
      ],
      before_steps: [
        '{a}比{b}早了{k}個時段離席。',
        '日誌顯示，{a}的行蹤比{b}提前了{k}格。',
      ],
    },
  },
  {
    id: 'castle_manor',
    name: '古堡宅邸',
    descriptions: [
      '風雨交加的夜晚，古堡主人被發現倒在書房，賓客受困於這座與世隔絕的宅邸。你必須在黎明前找出真凶。',
      '祖傳的珍寶在守夜時消失於長廊盡頭。宅邸的每個房間都藏著祕密，唯有比對時間與各人手中之物才能水落石出。',
    ],
    elements: {
      persons: ['賀伯爵', '白管家', '柯醫師', '翟女爵', '殷律師', '龐園丁'],
      times: ['黃昏五時', '六時半', '晚餐八時', '九時三刻', '深夜十一時', '凌晨兩時'],
      locations: ['書房', '酒窖', '東廂臥室', '玫瑰花園', '宴會長廳', '鐘樓'],
      items: ['古董毒瓶', '銀燭台', '羊皮遺囑', '獵槍', '翡翠戒指', '褪色情書'],
    },
    templates: {
      link_anchor: [
        '燭光下的證詞清清楚楚：{person}{pred}。',
        '宅邸的訪客簿留了記錄，{person}{pred}。',
        '這一條再確定不過——{person}{pred}。',
      ],
      link_cross: [
        '{a}，恰恰就是{b}，兩者實為一人。',
        '循著長廊的腳步聲，{a}與{b}原是同一個人。',
      ],
      neg_anchor: [
        '{person}當晚另有去處，並非{pred}的那位。',
        '大可劃去這條線：{person}絕不是{pred}的人。',
        '「{person}{pred}」與管家的證詞兜不攏，這條假設不成立。',
      ],
      neg_cross: [
        '{a}與{b}並非同一人，兩條線索各有其主。',
        '別讓陰影騙了你，{a}和{b}是兩個不同的人。',
      ],
      before_any: [
        '{a}離開房間的時刻，早於{b}。',
        '對照座鐘，{a}比{b}更早現身。',
      ],
      before_steps: [
        '{a}比{b}早了{k}個時段離開。',
        '座鐘的記錄顯示，{a}比{b}提前了{k}格。',
      ],
    },
  },
  {
    id: 'opera_house',
    name: '歌劇院',
    descriptions: [
      '首演之夜，帷幕落下時後台傳出驚呼，一位要角倒在化妝間。劇院經理把調查託付給你，觀眾席仍在鼓掌。',
      '一件無價的舞台珍品在幕間消失。樂手、演員與工作人員各有說法，唯有理清每個時段每個人的位置才能揭幕。',
    ],
    elements: {
      persons: ['賈指揮', '羅首席', '金伶人', '駱經理', '譚樂評', '姚舞者'],
      times: ['開演七時', '幕間八時', '九時半', '終場十時', '謝幕十一時', '午夜零時'],
      locations: ['後台化妝間', '二樓包廂', '樂池', '道具倉庫', '頂樓機關房', '正廳前排'],
      items: ['鑲鑽面具', '斷弦小提琴', '匿名信', '紅絲絨手套', '安眠藥瓶', '老懷錶'],
    },
    templates: {
      link_anchor: [
        '後台的簽到本寫得分明：{person}{pred}。',
        '眾人異口同聲，{person}{pred}。',
        '這一點無可辯駁——{person}{pred}。',
      ],
      link_cross: [
        '{a}，正是{b}，帷幕後其實是同一個人。',
        '順著地板上的粉末，{a}與{b}指向同一人。',
      ],
      neg_anchor: [
        '{person}當時正在別處，並非{pred}的那位。',
        '可以安心排除：{person}絕不是{pred}的人。',
        '「{person}{pred}」與提詞員的說法不符，站不住腳。',
      ],
      neg_cross: [
        '{a}與{b}並非同一人，兩人各自登場。',
        '別被燈光晃了眼，{a}和{b}是兩個不同的人。',
      ],
      before_any: [
        '{a}退場的時刻，早於{b}。',
        '按後台時序，{a}比{b}更早現身。',
      ],
      before_steps: [
        '{a}比{b}早了{k}個時段退場。',
        '後台時序顯示，{a}比{b}提前了{k}格。',
      ],
    },
  },
];

export function themeById(id) {
  const t = THEMES.find((x) => x.id === id);
  if (!t) throw new Error(`找不到主題：${id}`);
  return t;
}

export default { THEMES, themeById, renderClue };
