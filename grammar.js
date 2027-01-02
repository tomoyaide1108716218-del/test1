/* ===== 文法トレーニング（忘却曲線 × 段階的虫食い・独立モジュール） ===== */
const GRAM_KEY = 'dw_grammar_v1';
const GRAM_SET_SIZE = 5;

let gramStore = null;
let gramMode = 'mix'; // 'mix' | 'unit'
let gramSelectedUnit = 'all';
let gramSession = null; // {queue:[], idx:0, ok:0, checked:false, lastUser:''}

function gramTodayStr(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 864e5);
  return ymd(d);
}

function loadGramStore() {
  const today = gramTodayStr();
  if (gramStore) {
    if (gramStore.todayDate !== today) {
      gramStore.todayDate = today;
      gramStore.todaySets = 0;
      saveGramStore();
    }
    return gramStore;
  }
  const def = { items: [], prog: {}, todayDate: today, todaySets: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(GRAM_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      gramStore = {
        items: Array.isArray(raw.items) ? raw.items : [],
        prog: raw.prog && typeof raw.prog === 'object' ? raw.prog : {},
        todayDate: typeof raw.todayDate === 'string' ? raw.todayDate : today,
        todaySets: Number.isFinite(raw.todaySets) ? raw.todaySets : 0
      };
      if (gramStore.todayDate !== today) {
        gramStore.todayDate = today;
        gramStore.todaySets = 0;
        saveGramStore();
      }
      return gramStore;
    }
  } catch (e) {}
  gramStore = def;
  return gramStore;
}

function saveGramStore() {
  if (!gramStore) return;
  try {
    localStorage.setItem(GRAM_KEY, JSON.stringify(gramStore));
  } catch (e) {
    toast('文法データの保存に失敗しました');
  }
}

function getGramProg(id) {
  const st = loadGramStore();
  if (!st.prog[id]) {
    st.prog[id] = { lv: 1, interval: 0, nextDue: '', ok: 0, miss: 0 };
  }
  return st.prog[id];
}

/* ===== RFC 4180 準拠 CSV パーサー ===== */
function parseGramCSV(text) {
  const rows = [];
  let row = [], cell = '', inQ = false;
  const s = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], nx = s[i + 1];
    if (inQ) {
      if (ch === '"' && nx === '"') { cell += '"'; i++; }
      else if (ch === '"') { inQ = false; }
      else { cell += ch; }
    } else {
      if (ch === '"') { inQ = true; }
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\r' && nx === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; }
      else if (ch === '\n' || ch === '\r') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else { cell += ch; }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map(h => h.trim());
  const out = [];
  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    if (cols.every(c => !String(c || '').trim())) continue;
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = (cols[idx] || '').trim(); });
    if (!obj.id || !obj.chunks) continue;
    obj.unit = Number(obj.unit) || 0;
    obj.core_idx = Math.max(0, Number(obj.core_idx) || 0);
    out.push(obj);
  }
  return out;
}

function mergeGramItems(newItems) {
  const st = loadGramStore();
  const map = new Map(st.items.map(it => [it.id, it]));
  let added = 0, updated = 0;
  newItems.forEach(it => {
    if (map.has(it.id)) { updated++; } else { added++; }
    map.set(it.id, it);
  });
  st.items = Array.from(map.values()).sort((a, b) => (a.unit - b.unit) || a.id.localeCompare(b.id));
  saveGramStore();
  return { added, updated, total: st.items.length };
}

/* ===== 表記揺れ吸収・正規化 ===== */
const GRAM_FIXED_REPS = [
  [/\bi'm\b/g, 'i am'], [/\byou're\b/g, 'you are'], [/\bwe're\b/g, 'we are'],
  [/\bthey're\b/g, 'they are'], [/\blet's\b/g, 'let us'],
  [/\bisn't\b/g, 'is not'], [/\baren't\b/g, 'are not'], [/\bwasn't\b/g, 'was not'],
  [/\bweren't\b/g, 'were not'], [/\bdon't\b/g, 'do not'], [/\bdoesn't\b/g, 'does not'],
  [/\bdidn't\b/g, 'did not'], [/\bwon't\b/g, 'will not'], [/\bcan't\b/g, 'cannot'],
  [/\bcan\s+not\b/g, 'cannot'], [/\bcannot\b/g, 'cannot'],
  [/\bcouldn't\b/g, 'could not'], [/\bshouldn't\b/g, 'should not'],
  [/\bwouldn't\b/g, 'would not'], [/\bmustn't\b/g, 'must not'],
  [/\bhaven't\b/g, 'have not'], [/\bhasn't\b/g, 'has not'],
  [/\bhadn't\b/g, 'had not'], [/\bi've\b/g, 'i have'], [/\byou've\b/g, 'you have'],
  [/\bwe've\b/g, 'we have'], [/\bthey've\b/g, 'they have'], [/\bi'll\b/g, 'i will'],
  [/\byou'll\b/g, 'you will'], [/\bhe'll\b/g, 'he will'], [/\bshe'll\b/g, 'she will'],
  [/\bit'll\b/g, 'it will'], [/\bwe'll\b/g, 'we will'], [/\bthey'll\b/g, 'they will'],
  [/\bo'clock\b/g, 'oclock'],
  [/\bone\s+hundred\b/g, '100'],
  [/\bzero\b/g, '0'], [/\bone\b/g, '1'], [/\btwo\b/g, '2'], [/\bthree\b/g, '3'],
  [/\bfour\b/g, '4'], [/\bfive\b/g, '5'], [/\bsix\b/g, '6'], [/\bseven\b/g, '7'],
  [/\beight\b/g, '8'], [/\bnine\b/g, '9'], [/\bten\b/g, '10'],
  [/\beleven\b/g, '11'], [/\btwelve\b/g, '12']
];

function normGramBase(str) {
  let s = String(str || '').normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  s = s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[-‐‑‒–—]/g, ' ');
  GRAM_FIXED_REPS.forEach(([re, to]) => { s = s.replace(re, to); });
  return s;
}

function finalizeGramNorm(str) {
  return String(str || '').replace(/[.,!?;:"()]/g, ' ').replace(/\s+/g, ' ').trim();
}

function normGramVariants(str) {
  let s = normGramBase(str);
  // 現在進行形が直後に続く 's は is として確定
  s = s.replace(/\b(he|she|it|that|there|what|who|where|when|how)'s(?=\s+(?:not\s+|always\s+|still\s+|just\s+)?[a-z]+ing\b)/g, '$1 is');
  let list = [s];
  const ambRe = /\b(he|she|it|that|there|what|who|where|when|how)'s\b|\b(i|you|he|she|it|we|they)'d\b/;
  let guard = 0;
  while (guard < 4) {
    let changed = false;
    const next = [];
    for (const cur of list) {
      const m = ambRe.exec(cur);
      if (!m) {
        next.push(cur);
        continue;
      }
      changed = true;
      const pre = cur.slice(0, m.index);
      const post = cur.slice(m.index + m[0].length);
      if (m[1]) {
        next.push(pre + m[1] + ' is' + post);
        if (next.length < 16) next.push(pre + m[1] + ' has' + post);
      } else {
        next.push(pre + m[2] + ' would' + post);
        if (next.length < 16) next.push(pre + m[2] + ' had' + post);
      }
    }
    list = next;
    if (!changed) break;
    guard++;
  }
  return Array.from(new Set(list.map(x => finalizeGramNorm(
    x.replace(/\b(he|she|it|that|there|what|who|where|when|how)'s\b/g, '$1 is')
      .replace(/\b(i|you|he|she|it|we|they)'d\b/g, '$1 would')
  ))));
}

function normGramText(str) {
  return normGramVariants(str)[0] || '';
}

function isGramExactMatch(userStr, targetStr) {
  const uVars = normGramVariants(userStr);
  const tSet = new Set(normGramVariants(targetStr));
  return uVars.some(v => tSet.has(v));
}

function splitGramChunks(item) {
  return String(item.chunks || '').split('|').map(x => x.trim()).filter(Boolean);
}

function getGramHideSet(item, lv) {
  const chunks = splitGramChunks(item);
  const ci = Math.min(chunks.length - 1, Math.max(0, item.core_idx || 0));
  if (lv <= 1) return new Set([ci]);
  if (lv === 2) {
    const hideSet = new Set([ci]);
    if (chunks.length > 1) {
      hideSet.add(ci + 1 < chunks.length ? ci + 1 : ci - 1);
    }
    return hideSet;
  }
  return new Set(chunks.map((_, idx) => idx));
}

function fullSentenceOf(item) {
  return splitGramChunks(item).join(' ');
}

function targetAnswerOf(item, lv) {
  const chunks = splitGramChunks(item);
  if (lv <= 2) {
    const hideSet = getGramHideSet(item, lv);
    const hidden = chunks.filter((_, idx) => hideSet.has(idx));
    if (hidden.length) return hidden.join(' ');
  }
  return chunks.join(' ');
}

function renderMaskedQuestion(container, item, lv) {
  const chunks = splitGramChunks(item);
  const ci = Math.min(chunks.length - 1, Math.max(0, item.core_idx || 0));
  container.replaceChildren();

  if (lv >= 4) {
    el('span', 'gram-blank', '（状況から英文全体を再現しよう）', container);
    return;
  }
  if (lv === 3) {
    const words = chunks.join(' ').split(/\s+/).filter(Boolean);
    const masked = words.map(w => {
      const m = w.match(/^([^A-Za-z0-9]*)([A-Za-z])([A-Za-z'’\-]*)([^A-Za-z0-9]*)$/);
      if (!m) return w;
      return m[1] + m[2] + (m[3] ? '___' : '') + m[4];
    }).join(' ');
    container.textContent = masked;
    return;
  }
  const hideSet = getGramHideSet(item, lv);
  for (let idx = 0; idx < chunks.length; idx++) {
    if (idx > 0) container.append(document.createTextNode(' '));
    if (hideSet.has(idx)) {
      let endIdx = idx;
      while (endIdx + 1 < chunks.length && hideSet.has(endIdx + 1)) endIdx++;
      const spanCnt = endIdx - idx + 1;
      const label = (lv === 1 && idx === ci && spanCnt === 1 && item.hint)
        ? `( ${item.hint} )`
        : (spanCnt >= 2 ? '( ____________ )' : '( ______ )');
      el('span', 'gram-blank', label, container);
      idx = endIdx;
    } else {
      container.append(document.createTextNode(chunks[idx]));
    }
  }
}

function stopGramSpeech() {
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
}

function speakGramSentence(text) {
  if (!('speechSynthesis' in window)) { toast('音声読み上げ非対応ブラウザです'); return; }
  stopGramSpeech();
  const u = new SpeechSynthesisUtterance(text);
  const v = typeof getSelectedEnVoice === 'function' ? getSelectedEnVoice() : null;
  if (v) { u.voice = v; u.lang = v.lang || 'en-US'; } else { u.lang = 'en-US'; }
  u.rate = typeof ttsRate === 'number' ? ttsRate : 1.0;
  try { window.speechSynthesis.speak(u); } catch (e) {}
}


/* ===== 忘却曲線（SRS）更新 ===== */
function updateGramSRS(item, isCorrect) {
  const p = getGramProg(item.id);
  const prevLv = p.lv || 1;
  if (isCorrect) {
    p.ok = (p.ok || 0) + 1;
    if (prevLv === 1) { p.lv = 2; p.interval = 1; }
    else if (prevLv === 2) { p.lv = 3; p.interval = 3; }
    else if (prevLv === 3) { p.lv = 4; p.interval = 7; }
    else { p.lv = 4; p.interval = Math.min(180, Math.max(14, (p.interval || 7) * 2)); }
    p.nextDue = gramTodayStr(p.interval);
  } else {
    p.miss = (p.miss || 0) + 1;
    if (prevLv <= 1) { p.lv = 1; p.interval = 0; p.nextDue = gramTodayStr(0); }
    else if (prevLv === 2) { p.lv = 1; p.interval = 1; p.nextDue = gramTodayStr(1); }
    else if (prevLv === 3) { p.lv = 2; p.interval = 1; p.nextDue = gramTodayStr(1); }
    else { p.lv = 3; p.interval = 3; p.nextDue = gramTodayStr(3); }
  }
  saveGramStore();
  return p;
}

/* ===== 5問セット編成（忘却曲線ミックス / 単元集中） ===== */
function buildGramQueue() {
  const st = loadGramStore();
  if (!st.items.length) return [];
  const today = gramTodayStr();

  if (gramMode === 'unit' && gramSelectedUnit !== 'all') {
    const uNum = Number(gramSelectedUnit);
    const pool = st.items.filter(it => it.unit === uNum);
    if (!pool.length) return [];
    const due = shuffle(pool.filter(it => { const p = st.prog[it.id]; return p && p.nextDue && p.nextDue <= today; }));
    const fresh = shuffle(pool.filter(it => !st.prog[it.id] || !st.prog[it.id].nextDue));
    const rest = shuffle(pool.filter(it => { const p = st.prog[it.id]; return p && p.nextDue && p.nextDue > today; }));
    return due.concat(fresh, rest).slice(0, Math.min(GRAM_SET_SIZE, pool.length));
  }

  // おまかせ（忘却曲線ミックス）：復習期限到来を全ユニットからシャッフル優先→新規補充→残り補完
  const due = shuffle(st.items.filter(it => { const p = st.prog[it.id]; return p && p.nextDue && p.nextDue <= today; }));
  const fresh = st.items.filter(it => !st.prog[it.id] || !st.prog[it.id].nextDue);
  const rest = shuffle(st.items.filter(it => { const p = st.prog[it.id]; return p && p.nextDue && p.nextDue > today; }));
  return due.concat(fresh, rest).slice(0, Math.min(GRAM_SET_SIZE, st.items.length));
}

function openGrammar() {
  stopGramSpeech();
  gramSession = null;
  renderGrammarHome();
  show('gram');
  tab(1);
}

function renderGrammarHome() {
  stopGramSpeech();
  const box = $('gram');
  if (!box) return;
  box.replaceChildren();
  const st = loadGramStore();
  const today = gramTodayStr();
  const dueCnt = st.items.filter(it => { const p = st.prog[it.id]; return p && p.nextDue && p.nextDue <= today; }).length;
  const masterCnt = st.items.filter(it => (st.prog[it.id]?.lv || 1) >= 4).length;

  const card = el('div', 'card', '', box);
  el('h2', '', '📘 文法トレーニング（忘却曲線 × 段階的虫食い）', card);
  el('div', 'small', '1セット5問（1日何回でも挑戦可）。正解するごとに虫食いが深くなり、忘却曲線に沿って復習タイミングで複数単元が自動ミックスされます。', card);

  const sg = el('div', 'gram-stat-grid', '', card);
  [
    [dueCnt + '問', '今日の復習期限'],
    [st.todaySets + 'セット', '本日の完了数'],
    [masterCnt + '/' + st.items.length, 'Lv.4 定着済']
  ].forEach(([v, l]) => {
    const s = el('div', 'gram-stat', '', sg);
    el('b', '', v, s);
    el('span', '', l, s);
  });

  if (st.items.length > 0) {
    const mr = el('div', 'gram-mode-row', '', card);
    const bMix = el('button', gramMode === 'mix' ? 'on' : '', '🎯 おまかせ（忘却曲線ミックス）', mr);
    bMix.type = 'button';
    bMix.onclick = () => { gramMode = 'mix'; renderGrammarHome(); };
    const bUnit = el('button', gramMode === 'unit' ? 'on' : '', '📚 単元指定で集中', mr);
    bUnit.type = 'button';
    bUnit.onclick = () => { gramMode = 'unit'; renderGrammarHome(); };

    if (gramMode === 'unit') {
      const units = Array.from(new Set(st.items.map(it => it.unit))).sort((a, b) => a - b);
      const sel = el('select', 'model-sel', '', card);
      const optAll = el('option', '', '全ユニット（ミックス）', sel);
      optAll.value = 'all';
      units.forEach(u => {
        const sample = st.items.find(it => it.unit === u);
        const o = el('option', '', `Unit ${u}: ${sample ? sample.topic : ''}`, sel);
        o.value = String(u);
        if (String(u) === String(gramSelectedUnit)) o.selected = true;
      });
      sel.onchange = () => { gramSelectedUnit = sel.value; };
    }

    const startBtn = el('button', 'btn btn-pri', `▶ 5問セットをはじめる（全${st.items.length}問登録済）`, card);
    startBtn.type = 'button';
    startBtn.style.marginTop = '8px';
    startBtn.onclick = startGramSet;
  } else {
    el('div', 'warn-box', 'まだ問題データがありません。下の「CSV読み込み」から作成したCSVファイル（例：grammar_in_use_block01_unit1-6.csv）を読み込んでください。', card);
  }

  // CSVインポート・バックアップカード
  const dCard = el('div', 'card', '', box);
  el('h2', '', '📂 問題データ管理（CSV追加・進捗バックアップ）', dCard);
  el('div', 'small', '新しいブロックのCSVを読み込むと、既存の進捗（レベル・復習日）を消さずに問題だけ追加マージされます。', dCard);

  const fRow = el('div', 'row', '', dCard);
  fRow.style.marginTop = '8px';
  const lbl = el('label', 'btn btn-blu', '📥 CSVファイルを選ぶ', fRow);
  lbl.style.cssText = 'text-align:center;font-size:12.5px;padding:10px';
  const finp = el('input', '', '', lbl);
  finp.type = 'file';
  finp.accept = '.csv,text/csv';
  finp.style.display = 'none';
  finp.onchange = async () => {
    const f = finp.files && finp.files[0];
    if (!f) return;
    const tx = await f.text();
    const parsed = parseGramCSV(tx);
    if (!parsed.length) { toast('有効なCSV行が見つかりませんでした'); finp.value = ''; return; }
    const res = mergeGramItems(parsed);
    finp.value = '';
    toast(`CSV読込完了：新規${res.added}問 / 更新${res.updated}問（計${res.total}問）`);
    renderGrammarHome();
  };

  const expBtn = el('button', 'btn', '💾 進捗バックアップ', fRow);
  expBtn.type = 'button';
  expBtn.style.fontSize = '12.5px';
  expBtn.onclick = () => {
    const blob = new Blob([JSON.stringify(loadGramStore(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'grammar_backup_' + gramTodayStr() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // スマホ向けCSVテキスト貼り付け欄
  const det = el('details', '', '', dCard);
  det.style.marginTop = '10px';
  const sum = el('summary', 'small', '📋 CSVテキストを直接貼り付けて追加する（スマホ用）', det);
  sum.style.cssText = 'font-weight:900;color:#0369a1;cursor:pointer';
  const ta = el('textarea', 'gram-imp-ta', '', det);
  ta.placeholder = 'id,unit,category,topic,situation,chunks,core_idx,hint,note\n...';
  const pasteBtn = el('button', 'btn btn-grn', '貼り付けたCSVを取り込む', det);
  pasteBtn.type = 'button';
  pasteBtn.style.cssText = 'width:100%;font-size:12.5px;padding:9px';
  pasteBtn.onclick = () => {
    const parsed = parseGramCSV(ta.value);
    if (!parsed.length) { toast('有効なCSV形式ではありません'); return; }
    const res = mergeGramItems(parsed);
    ta.value = '';
    toast(`CSV取込完了：新規${res.added}問 / 更新${res.updated}問（計${res.total}問）`);
    renderGrammarHome();
  };

  const backBtn = el('button', 'btn', '← 学習ホームに戻る', box);
  backBtn.type = 'button';
  backBtn.style.width = '100%';
  backBtn.onclick = () => { stopGramSpeech(); show('home'); render(); };
}

function startGramSet() {
  const q = buildGramQueue();
  if (!q.length) { toast('出題できる問題がありません'); return; }
  gramSession = { queue: q, idx: 0, ok: 0, checked: false, lastUser: '' };
  renderGrammarQuiz();
}

function renderGrammarQuiz() {
  stopGramSpeech();
  const box = $('gram');
  if (!box || !gramSession) return;
  box.replaceChildren();
  const { queue, idx } = gramSession;

  if (idx >= queue.length) {
    renderGrammarFinish();
    return;
  }

  const item = queue[idx];
  const prog = getGramProg(item.id);
  const lv = prog.lv || 1;
  const lvNames = { 1: 'Lv.1 コア空欄', 2: 'Lv.2 チャンク虫食い', 3: 'Lv.3 頭文字ヒント', 4: 'Lv.4 完全白紙(英借文)' };

  const card = el('div', 'card', '', box);
  const topRow = el('div', 'rev-hd-row', '', card);
  el('span', 'badge b', `Q ${idx + 1} / ${queue.length}`, topRow);
  el('span', 'badge p', `Unit ${item.unit}`, topRow);
  el('span', 'badge g', lvNames[lv] || ('Lv.' + lv), topRow);

  el('div', 'gram-sit', '💡 状況：' + (item.situation || ''), card);

  const qbox = el('div', 'gram-qbox', '', card);
  renderMaskedQuestion(qbox, item, lv);

  const inpHint = lv <= 2 ? '空欄に入る英語（または英文全体）を入力' : '完成した英文全体を入力';
  const guideTxt = lv <= 2
    ? '※ 空欄に入る部分だけ入力すればOK（英文全体でも正解）'
    : '※ 完成した英文全体を入力してください';
  const gEl = el('div', 'small', guideTxt, card);
  gEl.style.cssText = 'color:#0369a1;font-weight:800;margin:2px 0 4px';
  const iRow = el('div', 'gram-inp-row', '', card);
  const inp = el('input', 'gram-inp', '', iRow);
  inp.id = 'gram-inp';
  inp.type = 'text';
  inp.autocomplete = 'off';
  inp.autocapitalize = 'none';
  inp.spellcheck = false;
  inp.placeholder = inpHint;

  const resWrap = el('div', '', '', card);
  resWrap.id = 'gram-res-wrap';

  const actRow = el('div', 'row', '', card);
  const chkBtn = el('button', 'btn btn-pri', '✅ 答え合わせ', actRow);
  chkBtn.id = 'gram-chk-btn';
  chkBtn.type = 'button';
  chkBtn.onclick = () => checkGramAnswer(item, lv);

  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && !gramSession.checked) {
      e.preventDefault();
      checkGramAnswer(item, lv);
    }
  });

  const quitBtn = el('button', 'btn', '← 文法ホームに戻る', box);
  quitBtn.type = 'button';
  quitBtn.style.width = '100%';
  quitBtn.onclick = () => { renderGrammarHome(); };
}

function buildTokenSequences(words) {
  const groups = [];
  for (let i = 0; i < words.length; i++) {
    const wRaw = words[i];
    const nextRaw = i + 1 < words.length ? words[i + 1] : '';
    const wClean = finalizeGramNorm(normGramBase(wRaw));
    const nClean = finalizeGramNorm(normGramBase(nextRaw));
    if (i + 1 < words.length && ((wClean === '1' && nClean === 'hundred') || (wClean === 'can' && nClean === 'not'))) {
      groups.push({ wordIdxs: [i, i + 1], variants: [[wClean === '1' ? '100' : 'cannot']] });
      i++;
      continue;
    }
    const next2Raw = i + 2 < words.length ? words[i + 2] : '';
    const next2Clean = finalizeGramNorm(normGramBase(next2Raw));
    const nextIsIng = nClean && /^[a-z]+ing$/.test(nClean);
    const next2IsIng = nClean && /^(?:not|always|still|just)$/.test(nClean) && next2Clean && /^[a-z]+ing$/.test(next2Clean);
    let vars;
    if (nextIsIng || next2IsIng) {
      const tail = nextIsIng ? nextRaw : (nextRaw + ' ' + next2Raw);
      const tailLen = finalizeGramNorm(normGramBase(tail)).split(' ').filter(Boolean).length;
      vars = normGramVariants(wRaw + ' ' + tail).map(v => {
        const toks = v.split(' ').filter(Boolean);
        return toks.slice(0, Math.max(0, toks.length - tailLen));
      });
    } else {
      vars = normGramVariants(wRaw).map(v => v.split(' ').filter(Boolean));
    }
    const uniq = [];
    const seen = new Set();
    vars.forEach(arr => {
      const key = arr.join(' ');
      if (!seen.has(key)) { seen.add(key); uniq.push(arr); }
    });
    groups.push({ wordIdxs: [i], variants: uniq });
  }

  let seqs = [[]];
  groups.forEach((grp, gIdx) => {
    const nextSeqs = [];
    for (const seq of seqs) {
      for (const toks of grp.variants) {
        const tagged = toks.map(t => ({ t, gIdx }));
        nextSeqs.push(seq.concat(tagged));
        if (nextSeqs.length >= 16) break;
      }
      if (nextSeqs.length >= 16) break;
    }
    seqs = nextSeqs;
  });
  return { groups, seqs };
}

function alignWordsOrdered(userWords, targetWords) {
  const uBuilt = buildTokenSequences(userWords);
  const tBuilt = buildTokenSequences(targetWords);
  let best = null;

  for (const uSeq of uBuilt.seqs) {
    for (const tSeq of tBuilt.seqs) {
      const m = uSeq.length, n = tSeq.length;
      const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
      for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
          if (uSeq[i].t === tSeq[j].t) dp[i][j] = dp[i + 1][j + 1] + 1;
          else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
        }
      }
      const lcsLen = dp[0][0];
      const extra = (m - lcsLen) + (n - lcsLen);
      if (!best || lcsLen > best.lcsLen || (lcsLen === best.lcsLen && extra < best.extra)) {
        const matchedU = new Set(), matchedT = new Set();
        let i = 0, j = 0;
        while (i < m && j < n) {
          if (uSeq[i].t === tSeq[j].t) {
            matchedU.add(i);
            matchedT.add(j);
            i++; j++;
          } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            i++;
          } else {
            j++;
          }
        }
        best = { lcsLen, extra, uSeq, tSeq, matchedU, matchedT };
      }
    }
  }

  const mapOk = (words, built, seq, matchedSet) => {
    const ok = new Array(words.length).fill(true);
    const grpTokIdxs = built.groups.map(() => []);
    seq.forEach((tok, idx) => { grpTokIdxs[tok.gIdx].push(idx); });
    built.groups.forEach((grp, gIdx) => {
      const idxs = grpTokIdxs[gIdx];
      const allHit = idxs.length === 0 || idxs.every(idx => matchedSet.has(idx));
      if (!allHit) grp.wordIdxs.forEach(wi => { ok[wi] = false; });
    });
    return ok;
  };

  return {
    uOk: mapOk(userWords, uBuilt, best.uSeq, best.matchedU),
    tOk: mapOk(targetWords, tBuilt, best.tSeq, best.matchedT),
    lcsLen: best.lcsLen
  };
}

function appendMarkedWords(words, okFlags, parent) {
  words.forEach((w, i) => {
    el('span', okFlags[i] ? 'gram-w-ok' : 'gram-w-ng', w, parent);
    if (i < words.length - 1) parent.append(document.createTextNode(' '));
  });
}

function buildDiffHtml(userText, targetText, parent, item, lv, matchMode) {
  const userWords = String(userText || '').trim().split(/\s+/).filter(Boolean);
  const fullWords = String(targetText || '').split(/\s+/).filter(Boolean);

  let mode = matchMode; // 'blank' | 'full' | null
  let chunks = null, hideSet = null;
  if (item && lv <= 2) {
    chunks = splitGramChunks(item);
    hideSet = getGramHideSet(item, lv);
    if (!mode) {
      const visWords = chunks
        .filter((_, idx) => !hideSet.has(idx))
        .map(ch => normGramText(ch))
        .join(' ')
        .split(' ')
        .filter(Boolean);
      const uNormWords = normGramText(userText).split(' ').filter(Boolean);
      const uSet = new Set(uNormWords);
      const visHit = visWords.filter(w => uSet.has(w)).length;
      const blankLen = normGramText(targetAnswerOf(item, lv)).split(' ').filter(Boolean).length;
      mode = (visWords.length > 0 && visHit >= Math.ceil(visWords.length * 0.6) && uNormWords.length > blankLen) ? 'full' : 'blank';
    }
  } else {
    mode = 'full';
  }

  let uOk = null;
  if (mode === 'blank' && chunks && hideSet) {
    const hiddenEntries = [];
    chunks.forEach((ch, idx) => {
      if (hideSet.has(idx)) {
        const ws = ch.split(/\s+/).filter(Boolean);
        ws.forEach(w => hiddenEntries.push({ idx, w }));
      }
    });
    const hiddenWords = hiddenEntries.map(e => e.w);
    const aligned = matchMode === 'blank'
      ? { tOk: new Array(hiddenWords.length).fill(true), uOk: new Array(userWords.length).fill(true) }
      : alignWordsOrdered(userWords, hiddenWords);
    uOk = aligned.uOk;

    let hCursor = 0;
    chunks.forEach((ch, idx) => {
      if (idx > 0) parent.append(document.createTextNode(' '));
      if (hideSet.has(idx)) {
        const ws = ch.split(/\s+/).filter(Boolean);
        const flags = aligned.tOk.slice(hCursor, hCursor + ws.length);
        hCursor += ws.length;
        appendMarkedWords(ws, flags, parent);
      } else {
        parent.append(document.createTextNode(ch));
      }
    });
  } else {
    const aligned = matchMode === 'full'
      ? { tOk: new Array(fullWords.length).fill(true), uOk: new Array(userWords.length).fill(true) }
      : alignWordsOrdered(userWords, fullWords);
    uOk = aligned.uOk;
    appendMarkedWords(fullWords, aligned.tOk, parent);
  }

  if (!matchMode && userWords.length > 0) {
    const uRow = el('div', '', '', parent);
    uRow.style.cssText = 'margin-top:6px;padding-top:6px;border-top:1px dashed #cbd5e1';
    el('div', 'small', 'あなたの入力：', uRow).style.fontWeight = '800';
    appendMarkedWords(userWords, uOk, uRow);
  }
}

function checkGramAnswer(item, lv) {
  if (!gramSession || gramSession.checked) return;
  const inp = $('gram-inp');
  const userVal = (inp ? inp.value : '').trim();
  const target = targetAnswerOf(item, lv);
  const full = fullSentenceOf(item);
  const matchBlank = lv <= 2 && isGramExactMatch(userVal, target);
  const matchFull = !matchBlank && isGramExactMatch(userVal, full);
  const isOk = matchBlank || matchFull;
  const matchMode = matchBlank ? 'blank' : (matchFull ? 'full' : null);

  gramSession.checked = true;
  if (isOk) gramSession.ok++;
  const nextProg = updateGramSRS(item, isOk);

  if (inp) inp.disabled = true;

  const rw = $('gram-res-wrap');
  if (rw) {
    rw.replaceChildren();
    const rb = el('div', 'gram-res-box' + (isOk ? '' : ' ng'), '', rw);
    el('div', '', isOk
      ? `⭕ 正解！（次は Lv.${nextProg.lv} ／ ${nextProg.interval}日後に復習）`
      : `❌ もう一回！（次は Lv.${nextProg.lv} ／ ${nextProg.interval === 0 ? '本日中' : nextProg.interval + '日後'}に復習）`, rb).style.fontWeight = '900';

    const df = el('div', 'gram-diff', '', rb);
    el('div', 'small', '正解英文：', df).style.fontWeight = '800';
    buildDiffHtml(userVal, full, df, item, lv, matchMode);

    const spkBtn = el('button', 'btn btn-blu', '🔊 正解の英語音声を聞く', rb);
    spkBtn.type = 'button';
    spkBtn.style.cssText = 'width:100%;margin-top:6px;padding:8px;font-size:12.5px';
    spkBtn.onclick = () => speakGramSentence(full);

    if (item.note) {
      el('div', 'gram-note', '📝 ' + item.note, rb);
    }
  }

  speakGramSentence(full);

  const cb = $('gram-chk-btn');
  if (cb) {
    cb.textContent = (gramSession.idx + 1 < gramSession.queue.length) ? '次の問題へ ▶' : '結果を見る 🎉';
    cb.onclick = () => {
      gramSession.idx++;
      gramSession.checked = false;
      renderGrammarQuiz();
    };
  }
}

function renderGrammarFinish() {
  stopGramSpeech();
  const box = $('gram');
  if (!box || !gramSession) return;
  box.replaceChildren();
  const st = loadGramStore();
  if (st.todayDate !== gramTodayStr()) {
    st.todayDate = gramTodayStr();
    st.todaySets = 0;
  }
  st.todaySets++;
  saveGramStore();

  const res = typeof markDailyTask === 'function' ? markDailyTask('gram') : { dt: { col: false, gram: true }, updated: false };
  if (typeof save === 'function') save();

  const n = gramSession.queue.length;
  const c = gramSession.ok;
  const ban = el('div', 'ban ' + (c === n ? 'g' : c >= Math.ceil(n * 0.6) ? 'm' : 'b'), '', box);
  el('b', '', `📘 文法セット完了！ ${c} / ${n} 正解`, ban);
  el('span', '', res.updated
    ? `🔥 コラム＋文法のW達成！連続記録が ${S.streak}日 に更新されました！`
    : (res.dt.col ? '本日の連続記録は達成済みです！（追加セットお疲れさま）' : '文法クリア！あとはコラムを読むと本日の連続記録が+1されます'), ban);

  const card = el('div', 'card', '', box);
  const bNext = el('button', 'btn btn-pri', '🔁 もう1セット（5問）続ける', card);
  bNext.type = 'button';
  bNext.onclick = startGramSet;

  const r = el('div', 'row', '', card);
  r.style.marginTop = '8px';
  const bG = el('button', 'btn btn-blu', '📘 文法ホーム', r);
  bG.type = 'button';
  bG.onclick = renderGrammarHome;
  const bH = el('button', 'btn', '🏠 学習ホーム', r);
  bH.type = 'button';
  bH.onclick = () => { stopGramSpeech(); show('home'); render(); };
}
