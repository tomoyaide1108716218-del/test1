/* ===== 3段階戦略立案：Gemini完全新規生成 ＆ ローカル複数シナリオ（v20多角診断） ===== */
let stratState=null;
let stratGenCount=0;
let lastGeminiQuestion='';

function detectPrimaryBottleneck(){
  const fis=calcFiscal();
  const sm=calcStructuralMetrics();
  const blinds=getBlindSpotIndicators();
  const scores=[
    {id:'cred',    val:(S.cred<50?(58-S.cred)*2.4:0), name:'政策信認の低下・市場不安定化'},
    {id:'fiscal',  val:(fis.net<0?Math.abs(fis.net)*3.8:0)+(sm.rMinusG>0.6?sm.rMinusG*18:0)+(S.debtRatio>=140?(S.debtRatio-130)*0.8:0)+(S.tre<18?28:0), name:'財政赤字・r-g債務雪だるま膨張'},
    {id:'inf',     val:(sm.realRate<=-1.2?Math.abs(sm.realRate)*16:0)+(S.inf>=3.0?(S.inf-2.2)*16:0)+(S.fx>=158?(S.fx-152)*1.4:0), name:'実質金利の緩和過多・インフレ高進'},
    {id:'defl',    val:(S.inf<0.8?(0.9-S.inf)*38:0)+(sm.realRate>=1.8?(sm.realRate-1.0)*18:0), name:'デフレ罠・高実質金利による景気冷却'},
    {id:'supply',  val:(sm.supplyGap>6?(sm.supplyGap-4)*2.6:0), name:'供給能力不足による物価圧・輸入赤字'},
    {id:'ene',     val:(sm.eneResilience<40?(44-sm.eneResilience)*1.6:0)+(sm.carbonIntensity>=20?(sm.carbonIntensity-17)*7:0)+(S.wc>=52?(S.wc-46)*1.8:0), name:'低再エネの資源脆弱性・排出原単位CBAMリスク'},
    {id:'fxhi',    val:(S.fx<135?(138-S.fx)*3.2:0), name:'過度な円高による輸出・法人税収の圧迫'},
    {id:'tech',    val:(S.techGap<0?Math.abs(S.techGap)*3.0:0), name:'技術競争力の遅れ・輸出低下'},
    {id:'happy',   val:(S.happy<=45?(50-S.happy)*2.2:0)+(sm.realWage<=-1.0?Math.abs(sm.realWage)*14:0)+(S.gini>=0.38?(S.gini-0.35)*180:0), name:'実質賃金目減り・格差拡大による幸福低下'}
  ];
  scores.sort((a,b)=>b.val-a.val);
  if(scores[0].val<=4)return {id:'healthy',val:0,name:'大きな構造破綻なし（バランス維持＆先手調整局面）',blinds};
  return {...scores[0],blinds};
}

function getLocalStratFlow(){
  const fis=calcFiscal();
  const sm=calcStructuralMetrics();
  const bn=detectPrimaryBottleneck();
  const blindNote=bn.blinds&&bn.blinds.length?`｜死角:${bn.blinds.map(x=>x.name).join('・')}`:'';
  const baseSummary=`T${S.turn}｜実質金利${sm.realRate>=0?'+':''}${sm.realRate}%｜r-g:${sm.rMinusG>=0?'+':''}${sm.rMinusG}%｜実質賃金${sm.realWage>=0?'+':''}${sm.realWage}%｜原単位${sm.carbonIntensity}｜エネ耐性${sm.eneResilience}${blindNote}`;

  const diagMap={
    cred:{
      q:`先生、信認指数が${Math.round(S.cred)}/100まで落ちちゃってます（45未満で金利・円安・改革反発が悪化）。いま最優先で見抜くべき本質課題はどれだと思いますか？`,
      best:'政策の急反転や高債務下での拡張策により市場の信認が毀損し、金利・為替・国民反発が悪化している構造',
      why:'低信認は金利上昇と国民反発を同時増幅させるため、一貫した方針で信認回復を図ることが最優先です。',
      act:'政策のブレを止めて財政収支と物価安定を一貫推進し、必要時は国債発行（民間引受・上限$30）で急場を凌ぐ'
    },
    fiscal:{
      q:`先生、収支が${fis.net>=0?'+':''}${mnt(fis.net)}で、さらにr-g（金利−名目成長率）が${sm.rMinusG>=0?'+':''}${sm.rMinusG}%なんですよ…！研究・教育にも毎ターン維持費がかかる中、真のボトルネックはどれかな？`,
      best:'歳出（利払い＋施設・研究教育の固定維持費）とr-g>0の複利膨張が重なり、債務対GDP比を押し上げている構造',
      why:'r>gかつ基礎収支赤字だと債務が雪だるま式に膨らむため、固定費増を抑えつつ歳入と名目成長を両立させる必要があります。',
      act:'闇雲な固定費増を抑え、貿易協定・増税で本業収支を改善し、国債発行の乱用を避けつつr-gを押し下げる'
    },
    inf:{
      q:`先生、物価が${S.inf.toFixed(1)}%に対して金利が${S.rate.toFixed(2)}%なので、実質金利が${sm.realRate.toFixed(1)}%（緩和過多）になってますよ！2Tラグも見越すと本質課題はどれでしょうか？`,
      best:'実質金利がマイナスのまま放置され、需要過熱と輸入転嫁で物価上昇・実質賃金目減りが止まらない構造',
      why:'名目金利だけでなく実質金利を適正圏へ戻さないとインフレ期待のアンカーが外れ、後からより重い痛みを背負います。',
      act:'2Tラグを見越して利上げで実質金利を改善しつつ、高金利に強いBNK株や再エネで輸入物価耐性も補う'
    },
    defl:{
      q:`先生、物価が${S.inf.toFixed(1)}%と低すぎて実質金利が+${sm.realRate.toFixed(1)}%（引締過多）になってます！デフレ罠の視点から見た本質課題はどれかな？`,
      best:'低物価と高い実質金利が市場期待と投資を冷やし、名目成長率低下からr-g悪化（債務膨張）を招いている構造',
      why:'デフレ下では名目GDPが伸びず債務比が自動で悪化するため、実質金利を下げて期待と需要を温める必要があります。',
      act:'利下げや適度な財政・供給投資で実質金利と期待を改善し、デフレ罠と債務膨張を同時に断つ'
    },
    supply:{
      q:`先生、GDP(${S.gdp})に対して国内の供給能力(${Math.round(sm.supplyCap)})が足りてない（ギャップ+${Math.round(sm.supplyGap)}）みたいです！いま向き合うべき本質課題はどれだと思いますか？`,
      best:'工場・供給能力の不足が供給制約インフレと輸入急増（貿易赤字）を同時に引き起こしている構造',
      why:'供給不足の局面では金融引き締めだけでなく、実体側の供給力（工場＋生産性）を補わないと物価と貿易が改善しません。',
      act:'工場建設($24)で供給能力と輸出基盤を拡充しつつ、排出原単位が悪化しすぎないよう再エネも組み合わせる'
    },
    ene:{
      q:`先生、再エネ比率${Math.round(S.renRatio)}%（エネ耐性${sm.eneResilience}）・排出原単位${sm.carbonIntensity}Mt/GDP100で、原油高や欧州CBAMにすごく脆い状態です！本質課題はどれかな？`,
      best:'低再エネ構造と高い排出原単位が、資源輸入赤字・円安インフレ増幅・欧州CBAM打撃・温暖化を同時誘発している点',
      why:'再エネは環境対策だけでなくエネルギー安全保障と貿易防衛の要であり、放置すると外部ショックのたびに財政と物価が崩れます。',
      act:'再エネ建設($20)と気候協定で排出原単位20未満とエネ耐性向上を優先し、原油高ヘッジのSOL株も活用する'
    },
    fxhi:{
      q:`先生、為替が1$=¥${S.fx}まで円高に進んじゃってます！過度な円高（135円未満）のリスクを踏まえると、いまの本質課題はどれだと思いますか？`,
      best:'過度な円高により輸出競争力・貿易収支・輸出企業の法人税収が同時に削られ、成長と財政が冷え込んでいる構造',
      why:'円高は物価には優しい反面、135円未満では貿易赤字と税収減を通じて実体経済と財政を痛めます。',
      act:'インフレに余裕がある範囲で利下げや貿易協定を行い、為替の行き過ぎと輸出・税収の落ち込みを是正する'
    },
    tech:{
      q:`先生、日本の技術競争力が世界平均より${Math.abs(S.techGap)}pt遅れてます（日本${myTech()} vs 世界${worldAvgTech()}）。維持費との兼ね合いも見て本質課題はどれかな？`,
      best:'技術競争力の劣後が輸出減と実質賃金の停滞を招いているが、研究・教育の毎ターン維持費も踏まえた選択投資が必要な点',
      why:'技術負けは貿易赤字と格差を固定化させますが、無計画な連打は維持費増で財政を圧迫するため収支と両立させる必要があります。',
      act:'財政余力を確保しつつ研究・教育へ計画投資して3T後の生産性を高め、維持費の効率化と輸出回復を狙う'
    },
    happy:{
      q:`先生、実質賃金目安が${sm.realWage>=0?'+':''}${sm.realWage}%・ジニ係数${S.gini.toFixed(2)}・幸福度${S.happy}%まで落ち込んでます！反乱を防ぐための本質課題はどれだと思いますか？`,
      best:'物価に対して成長・生産性が追いつかず実質賃金が目減りし、格差拡大と生活不満が累積している構造',
      why:'補助金だけの応急処置では実質賃金と格差の根本が直らず、財政悪化を招くだけです。',
      act:'下限を守る最小限の手当てにとどめ、物価安定・供給/生産性向上・教育投資で実質賃金と格差を改善する'
    },
    healthy:{
      q:`先生、いま4つの構造バランスがぜんぶ落ち着いてますねっ！大きな危機がない今こそ、2〜3ターン先の死角を潰す視点はどれだと思いますか？`,
      best:'足元は均衡しているため、未確認の死角指標や連続悪化の兆候を点検し、維持費とラグを見越して先手調整する局面',
      why:'均衡期に「どの制約が次に効いてくるか」を先読みして小刻みに整えることが、終盤の非線形ショック回避につながります。',
      act:'死角指標と4構造バランスを点検し、研究・教育・再エネ・工場の中から最も弱い軸だけを優先補強する'
    }
  };
  const d=diagMap[bn.id]||diagMap.fiscal;

  return {
    focus: bn.name,
    summary: baseSummary,
    steps:[
      {
        level:'Step 1：問題定義・本質診断',
        q:d.q,
        opts:[
          {t:d.best,score:3,tag:'真の構造ボトルネックを特定',why:d.why},
          {t:'単一ターンの株価や為替の上下動による短期的な評価損益の振れ',score:1,tag:'表層・ノイズへの反応',why:'短期ノイズに反応して方針を揺らすと信認低下やタイムラグの誤算を招きます。'},
          {t:'初期状態に関わらず、まずは研究・教育とTEC株だけを最優先で積み上げること',score:1,tag:'固定テンプレ依存',why:'研究・教育には毎ターン維持費があり、TEC株も高金利・高ボラに弱いため、盤面無視の定石は破綻原因になります。'},
          {t:'目先で赤く光っている単一指標だけを対症療法で1つずつ打ち消すこと',score:2,tag:'部分最適・モグラ叩き',why:'応急処置にはなりますが、実質金利・r-g・実質賃金などの構造的な歪みを見落としやすいです。'}
        ]
      },
      {
        level:'Step 2：基本方針（トレードオフ設計）',
        q:'なるほど、そこが急所なんですね！じゃあ先生、短期の副作用と2〜3T先のタイムラグをどう両立させる「基本方針」でいくのがいいと思いますか？',
        opts:[
          {t:'4つの構造バランスとラグ(1〜3T)を逆算して根本原因へ先手を打ちつつ、局面適応の株運用と国債発行・償還で耐久力を補う',score:3,tag:'整合的なポリシーミックス',why:'時間軸の異なる施策と資本市場を役割分担させ、両側リスクと固定費膨張を抑えています。'},
          {t:'まずは増税と投資凍結だけで単年度黒字化を徹底し、他の歪みは黒字化後に先送りする',score:2,tag:'均衡偏重のトレードオフ',why:'財政規律は守れますが、デフレ・供給不足・技術劣後・CBAMなどの別軸が同時悪化する恐れがあります。'},
          {t:'減税・利下げ・補助金を同時投入して景気と幸福度を一気に押し上げる',score:1,tag:'副作用の同時増幅',why:'実質金利低下・インフレ・債務膨張・トラスショックを同時に誘発しやすい危険な組み合わせです。'},
          {t:'高関税と現状維持で外部からの影響を遮断し、環境が落ち着くまで様子見する',score:1,tag:'先送り・孤立リスク',why:'関税インフレと外交悪化（侵攻リスク）を招き、国内の構造歪みも解消されません。'}
        ]
      },
      {
        level:'Step 3：具体的実行策（次の一手）',
        q:'あと少しです、先生！最後にこれから2〜3ターンで優先する「具体的なアクションパッケージ」を決めましょうっ！',
        opts:[
          {t:d.act,score:3,tag:'一貫した実行パッケージ',why:'構造診断→基本方針→具体策が一本の論理で接続され、副作用への目配りも効いています。'},
          {t:'盤面に関係なく研究・教育を連打し、手元の現金はすべてTEC株へ集中投資する',score:1,tag:'定石バイアス',why:'維持費膨張や利上げ・高ボラ時のTEC株急落を受けやすく、現在の真のボトルネック解決になりません。'},
          {t:'工場建設と減税だけで成長率を押し上げ、増えた税収で後からすべてのツケを払う',score:2,tag:'成長偏重・副作用リスク',why:'供給不足局面なら一理ありますが、排出原単位悪化・インフレ・債務リスクの管理を誤ると反動が来ます。'},
          {t:'全方面に関税をかけて国庫を稼ぎ、その資金で補助金を出して幸福度を維持する',score:1,tag:'外交孤立・悪循環',why:'関税インフレと外交悪化（侵攻リスク）を招き、実質賃金も悪化します。'}
        ]
      }
    ],
    essence:'今の盤面の急所は「'+bn.name+'」ですね！単体の数字や定石に頼らず、実質金利・r-g・エネ耐性・実質賃金の4バランスと死角指標から逆算するのが大事なんだなって分かりましたっ！'
  };
}

function renderMioVisual(){
  stopActiveVideo();
  const box=$('vn-visual');box.replaceChildren();
  if(!mioMediaCache.length){
    // ストック0の時は背景グレーのみ
    return;
  }
  let idx=Math.floor(Math.random()*mioMediaCache.length);
  if(mioMediaCache.length>1 && idx===lastMediaIdx){
    idx=(idx+1+Math.floor(Math.random()*(mioMediaCache.length-1)))%mioMediaCache.length;
  }
  lastMediaIdx=idx;
  const item=mioMediaCache[idx];
  const url=item.blob ? URL.createObjectURL(item.blob) : item.data;
  if(item.blob)activeObjUrls.push(url);

  if(item.kind==='video'){
    const v=el('video','vn-portrait','',box);
    v.src=url;
    v.loop=true;
    v.playsInline=true;
    v.muted=true; // 常時消音
    v.autoplay=true;
    activeVideoEl=v;
    const p=v.play();
    if(p&&typeof p.catch==='function')p.catch(()=>{});
  }else{
    const img=el('img','vn-portrait','',box);
    img.src=url;
    img.alt='キャラクター';
  }
}

let mioViewMode='menu';
function renderMioMenu(){
  mioSeq++;
  mioViewMode='menu';
  const b=$('vn-console-body');b.replaceChildren();
  const cfg=getModelCfg();
  const fis=calcFiscal();
  const nr=el('div','vn-name-row','',b);
  el('div','vn-name','バキ 🧭（用途を選択）',nr);
  el('div','vn-speech','先生、おつかれさまです！これから何を行いますか？選んだ用途に合わせて高負荷・低負荷モデルを使い分けますねっ。',b);
  el('div','vn-submeta',`T${S.turn}/24｜収支${fis.net>=0?'+':''}${mnt(fis.net)}｜債務${Math.round(S.debtRatio)}%｜物価${S.inf.toFixed(1)}%｜技術差${S.techGap>=0?'+':''}${S.techGap}pt｜信認${Math.round(S.cred)}｜幸福${S.happy}%`,b);

  const hasCachedAI=!!(stratState && stratState.turn===S.turn && stratState.isAI);
  const hasCachedLocal=!!(stratState && stratState.turn===S.turn && !stratState.isAI);
  const cmds=el('div','vn-cmds','',b);
  const addMenuBtn=(cls, title, sub, fn)=>{
    const bt=el('button','vn-cmd'+(cls?' '+cls:''),'',cmds);
    bt.append(document.createTextNode(title));
    el('span','vn-menu-sub',sub,bt);
    bt.onclick=fn;
    return bt;
  };
  const off=isOfflineMode();
  addMenuBtn('pri',
    '🧭 3段階戦略立案（問題定義→方針→実行）',
    off
      ? '✈️ オフラインモード中：ローカル版を即時実行'
      : (hasCachedAI
          ? ('✅ 今ターン生成済みを表示（API消費0）／ 高負荷: '+cfg.high)
          : (hasCachedLocal && key()
              ? ('📋 ローカル版表示済（待機解除後に高負荷 '+cfg.high+' で生成）')
              : (hasCachedLocal
                  ? '✅ 今ターン作成済みのローカル版を表示'
                  : ('🧠 高負荷モデル（'+cfg.high+'）で現状データから3段階シナリオを作成')))),
    ()=>startMioStrategy(false)
  );
  addMenuBtn('',
    '🧐 4枠反論・論理監査（自由記述テスト）',
    off ? '✈️ オフラインモード中：ローカル一次・最終監査を即時実行' : ('🧠 高負荷モデル（'+cfg.high+'）で仮説の穴とプランBを厳格に監査'),
    ()=>openBakiRebuttal()
  );
  addMenuBtn('',
    '❓ 初学者向け逆質問（ルール・盤面Q&A）',
    off ? '✈️ オフラインモード中：ローカル解説を即時表示' : ('⚡ 低負荷モデル（'+cfg.low+'）で数式・指標・次の一手を気軽に質問'),
    ()=>openBakiAsk()
  );
  addMenuBtn('gem-exec-btn',
    '✨ ワンポイント自由助言（300字アドバイス）',
    off ? '✈️ オフラインモード中（設定からオンライン切替で利用可）' : ('⚡ 低負荷モデル（'+cfg.low+'）で今の盤面の最優先アクションを提案'),
    ()=>runMioAI()
  );
  const cdEl=el('div','small pm-cd-msg','',cmds);
  cdEl.style.marginTop='2px';
  const cfgBtn=el('button','vn-cmd sec','⚙️ モデル設定を変更する（高負荷 / 低負荷）',cmds);
  cfgBtn.onclick=()=>{closeMio();$('md').classList.add('on')};
  updateGeminiCooldownUI();
}
function openMio(){
  $('md').classList.remove('on');
  $('pm').classList.remove('on');
  $('mio-full').classList.add('on');
  renderMioVisual();
  renderMioMenu();
}
function closeMio(){
  mioSeq++;
  stopActiveVideo();
  $('mio-full').classList.remove('on');
}

async function startMioStrategy(isReplan, forceLocal){
  const off=isOfflineMode();
  const k=off?'':key();
  const prevSameTurn=(stratState && stratState.turn===S.turn)?stratState:null;
  const keepLocal=(prevSameTurn && !prevSameTurn.isAI && (forceLocal || !k || geminiCdLeftSec()>0 || busy));
  if(!isReplan && prevSameTurn && ((!off && prevSameTurn.isAI) || keepLocal)){
    mioViewMode='strat';
    mioSeq++;
    renderMioStratStep();
    return;
  }
  if(isReplan && k && (geminiCdLeftSec()>0 || busy)){
    toast(geminiCdLeftSec()>0 ? ('連打防止中：あと'+geminiCdLeftSec()+'秒お待ちください') : '⏳ Gemini処理中です…');
    return;
  }
  mioViewMode='strat';
  const mySeq=++mioSeq;
  const sid=worldSessionId;
  stratGenCount++;
  const b=$('vn-console-body');b.replaceChildren();

  if(isReplan)renderMioVisual();

  if(!forceLocal && k && geminiCdLeftSec()<=0 && !busy){
    const nr=el('div','vn-name-row','',b);
    el('div','vn-name','バキ ✨',nr);
    el('div','vn-speech',isReplan
      ? 'わかりました、先生！別の切り口から、全項目を新しく作り直してみますね。ちょっとだけ待ってて〜…'
      : '先生、おつかれさまです！いま国家データと国際情勢を分析して、3段階の戦略シナリオを考えてますね。少しだけ待ってくださいっ…',b);

    const stateTxt=buildRichStateSnapshot();
    const avoidNote=lastGeminiQuestion?`\n【再立案ルール】前回の問い「${lastGeminiQuestion}」と完全に同じ切り口は避けつつ、実データ上で実際に存在する第2の構造課題や別の因果連鎖に焦点を当てて新規作成すること（ただしデータ上問題ない項目を無理やり問題視してはいけない）。`:'';

    const prompt=`あなたはマクロ経済・財政・国際情勢・戦略論の深い知見を持ちつつ、頼りにしている家庭教師の「先生」にメッセージを送る女子高生の戦略パートナー「バキ」です。
以下の国家データとゲームルール（24ターン任期の5軸KPI評価、実質金利=金利-物価、ドーマー条件r-g=金利-(成長+物価)、実質賃金=成長+(生産性-100)*0.03-物価、研究・教育にも毎T運営維持費あり、工場$24は供給力不足でインフレ・輸入増、再エネ$20はエネ自給耐性＆輸入インフレ抑制、排出原単位20以上で欧州CBAM打撃、過度な円高135円未満で輸出・税収悪化、デフレ0.8%未満で期待冷却・r-g悪化、TEC株は利上げ・高ボラに極弱かつ極低配、株の実体バフなし、信認45未満で金利・円安・反発悪化、2T以内政策反転で信認-12、債務160%超の拡張策で信認-8、債務220%でデフォルト、幸福20%以下で反乱、世界CO2累積95で気候崩壊）を理論的に分析し、いま隠れている「真の最優先ボトルネック」を特定して「問題定義→基本方針→具体的実行策」の3段階シナリオをJSONのみで作成してください。

データ:
${stateTxt}${avoidNote}

【厳守ルール】
1. 問題定義と死角検証：プレイヤーが直近確認していない「死角指標」や、単体指標では気づきにくい関係式の歪み（実質金利・r-g・実質賃金・供給ギャップ・排出原単位・エネ耐性等）を優先的に検証し、実数値と因果関係から真のボトルネックを特定してfocusに明記すること。
2. stepsは必ず3要素（Step 1：問題定義・本質診断 / Step 2：基本方針 / Step 3：具体的実行策）をすべて生成すること。
3. バキの口調：q（70字程度）とessence（90字程度）は、女子高生から家庭教師の「先生」へ送るような基本敬語＋たまに自然なタメ語（「〜かも？」「〜だねっ」等）にすること。根拠となる現状数値も自然に織り込むこと。
4. 各ステップのoptsは必ず4要素にし、すべて一見もっともらしい文章（45字程度）にすること。各step内にscore=3（最適解）を必ず1つ、score=2（次善）を1〜2つ、score=1（表層・矛盾）を1〜2つ含めること。
5. 各whyは初学者にも因果が伝わるよう55字程度で簡潔に書くこと。

出力JSON構造（キー名厳守・stepsは必ず3要素・各optsは必ず4要素）:
{"focus":"ボトルネック(20字以内)","summary":"現状要約(70字以内)","steps":[{"level":"Step 1：問題定義・本質診断","q":"問い","opts":[{"t":"案1","score":3,"tag":"評価","why":"理由"},{"t":"案2","score":2,"tag":"評価","why":"理由"},{"t":"案3","score":2,"tag":"評価","why":"理由"},{"t":"案4","score":1,"tag":"評価","why":"理由"}]},{"level":"Step 2：基本方針","q":"問い","opts":[...4要素...]},{"level":"Step 3：具体的実行策","q":"問い","opts":[...4要素...]}],"essence":"まとめ(90字程度)"}`;

    busy=true;
    startGeminiCooldown();
    try{
      const res=await callGeminiByTier({
        tier:'high',
        bodyObj:{contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.7,responseMimeType:'application/json'}},
        apiKey:k,timeoutMs:45000,isCancelled:()=>mySeq!==mioSeq||sid!==worldSessionId||!$('mio-full').classList.contains('on')
      });
      const d=res.data;
      if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
      const rawTx=(d?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
      const parsed=parseGeminiJson(rawTx);
      if(!parsed||!Array.isArray(parsed.steps)||parsed.steps.length<3)throw new Error('ステップ数不足');
      const cleanSteps=parsed.steps.slice(0,3).map((st,i)=>({
        level:String(st&&st.level ? st.level : `Step ${i+1}`),
        q:String(st&&st.q ? st.q : ''),
        opts:(Array.isArray(st&&st.opts)?st.opts:[]).slice(0,4).map(o=>({
          t:String(o&&o.t ? o.t : '').trim(),
          score:Math.min(3,Math.max(1,Math.round(Number(o&&o.score)||1))),
          tag:String(o&&o.tag ? o.tag : '評価'),
          why:String(o&&o.why ? o.why : '')
        })).filter(o=>o.t)
      }));
      if(cleanSteps.some(st=>!st.q||st.opts.length<2))throw new Error('選択肢形式エラー');
      const cleanData={
        focus:String(parsed.focus||'現状データ理論診断'),
        summary:String(parsed.summary||''),
        steps:cleanSteps,
        essence:String(parsed.essence||'')
      };
      lastGeminiQuestion=cleanData.steps[0].q||'';
      stratState={data:cleanData,idx:0,picks:[],isAI:true,model:res.model,lens:cleanData.focus,turn:S.turn,scored:false};
      if(mySeq===mioSeq && $('mio-full').classList.contains('on'))renderMioStratStep();
      return;
    }catch(e){
      if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
      const reason=e&&e.name==='AbortError'?('タイムアウト('+(e.timeoutSec||45)+'秒)'):(e&&e.status?'HTTP '+e.status:(e&&e.message?e.message:'通信・解析エラー'));
      toast('Gemini生成失敗（'+reason+'）のためローカルへ切替');
    }finally{
      busy=false;
      updateGeminiCooldownUI();
    }
  }else if(!forceLocal && k && (geminiCdLeftSec()>0 || busy)){
    toast('クールダウン中のためローカル戦略シナリオを表示します');
  }
  if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
  if(off)toast('オフラインモードのためローカル戦略シナリオを表示しました');
  const loc=getLocalStratFlow();
  stratState={data:loc,idx:0,picks:[],isAI:false,lens:loc.focus,turn:S.turn,scored:false};
  renderMioStratStep();
}

function renderMioStratStep(){
  const b=$('vn-console-body');b.replaceChildren();
  const {data,idx,picks,isAI,lens}=stratState;

  const nr=el('div','vn-name-row','',b);
  el('div','vn-name','バキ'+(isAI?(' ✨'+(stratState.model?' '+stratState.model:'')):''),nr);
  const sp=el('div','vn-step-pills','',nr);
  ['1.診断','2.方針','3.実行'].forEach((lb,i)=>{
    el('span',i<idx?'done':i===idx?'cur':'',lb,sp);
  });

  if(idx<data.steps.length){
    const st=data.steps[idx];
    el('div','vn-speech',st.q,b);
    if(data.summary)el('div','vn-submeta',(isAI?'【視点：'+lens+'】\n':'')+data.summary,b);
    const cmds=el('div','vn-cmds','',b);
    shuffle(st.opts).forEach(opt=>{
      const btn=el('button','vn-cmd',opt.t,cmds);
      btn.onclick=()=>{
        picks.push({step:st.level,opt});
        stratState.idx++;
        renderMioStratStep();
        const con=document.querySelector('.vn-console');
        if(con)con.scrollTop=0;
      };
    });
    const bMenu=el('button','vn-cmd sec','← 用途選択メニューへ戻る',cmds);
    bMenu.onclick=renderMioMenu;
  }else{
    const total=picks.reduce((s,p)=>s+(p.opt.score||1),0);
    const max=picks.length*3;
    const isGreat=total>=max-1;
    if(!stratState.scored){
      stratState.scored=true;
      stratState.gotReward=false;
      if(isGreat && S.stratRewardTurn!==S.turn){
        stratState.gotReward=true;
        S.stratRewardTurn=S.turn;
        S.sent=Math.min(95,S.sent+4);S.cred=Math.min(100,S.cred+4);
        toast('⭕ 体系的な戦略立案！信認+4・市場期待+4');
      }else if(isGreat){
        toast('⭕ 体系的な戦略立案！（今ターンの報酬は受取済み）');
      }
      S.stratLog.unshift({
        t:picks[0].opt.t,
        ok:isGreat,
        tag:`3段階評価 ${total}/${max}点（${picks[2].opt.tag}）`,
        why:data.essence||picks[0].opt.why
      });
      S.stratLog=S.stratLog.slice(0,12);
      save();
    }

    el('div','vn-speech',isGreat
      ? '先生、おつかれさまでした！抽象から具体まで一本の論理でつながってて、すごい納得感ありました…！さすが先生だねっ、この調子で国を導いていきましょう！'
      : '先生、おつかれさまでした！いくつかトレードオフとか先送りリスクがありそうだったから、忘れないうちに一緒に振り返っておきましょっか！',b);

    const ban=el('div','vn-score-ban '+(isGreat?'':total>=5?'m':'b'),'',b);
    el('big','',`戦略評価：${total} / ${max} 点`,ban);
    el('span','',isGreat?(stratState.gotReward?'効果：信認指数 +4 / 市場期待指数 +4':'今ターンの戦略報酬は受取済みです（振り返りは可能）'):'各段階の因果とトレードオフを確認しよう',ban);

    picks.forEach(p=>{
      const cls=p.opt.score>=3?'vn-rev-card':p.opt.score===2?'vn-rev-card w':'vn-rev-card x';
      const box=el('div',cls,'',b);
      const mark=p.opt.score>=3?'⭕ 最適解':p.opt.score===2?'▲ 次善・トレードオフ':'💡 要再考';
      el('b','',`${p.step}：${mark}（${p.opt.tag}）`,box);
      el('div','',p.opt.why,box);
    });

    if(data.essence){
      el('div','vn-submeta','🧠 '+data.essence,b);
    }

    // 初学者用の満点答え（Step 1→2→3の最適解と理由を一覧表示）
    const mBox=el('div','vn-model-box','',b);
    const mHd=el('div','vn-model-hd','',mBox);
    el('span','',`🎓 初学者用・満点（${max}/${max}点）の模範解答`,mHd);
    el('span','badge '+(total===max?'g':'b'),total===max?'✨ 全問一致！':'答え合わせガイド',mHd);
    data.steps.forEach((st,i)=>{
      const best=(st.opts||[]).reduce((a,c)=>((c.score||0)>(a.score||0)?c:a), st.opts[0]||{t:'',score:3,tag:'',why:''});
      const picked=picks[i]&&picks[i].opt;
      const isHit=!!(picked && (picked.t===best.t || (picked.score||0)>=3));
      const it=el('div','vn-model-item'+(isHit?' hit':''),'',mBox);
      const stRow=el('div','vn-model-step','',it);
      el('span','',st.level||(`Step ${i+1}`),stRow);
      el('span','',isHit?'✅ 選択と一致':'⭐ 満点ルート',stRow);
      el('div','vn-model-ans','答え：'+best.t,it);
      if(best.why)el('div','vn-model-why','理由：'+best.why,it);
    });
    el('div','vn-model-tip','💡 考え方の順番：①一番危ない根本原因を絞る → ②時間差(2〜3T)と副作用を逆算して方針を決める → ③その方針に一致する具体策だけを選ぶ',mBox);

    const cmds=el('div','vn-cmds','',b);
    const bReb=el('button','vn-cmd','🧐 バキに「反論・穴探し」してもらう（自由記述）',cmds);
    bReb.onclick=()=>openBakiRebuttal();
    const b1=el('button','vn-cmd pri gem-exec-btn','🔄 別の切り口で再立案する',cmds);
    b1.dataset.baseLabel='🔄 別の切り口で再立案する';
    b1.dataset.showCd='1';
    b1.onclick=()=>startMioStrategy(true);
    const bMenu2=el('button','vn-cmd sec','← 用途選択メニューへ戻る',cmds);
    bMenu2.onclick=renderMioMenu;
    const b2=el('button','vn-cmd sec','🌍 世界マップに戻って政策を実行する',cmds);
    b2.onclick=closeMio;
    updateGeminiCooldownUI();
  }
}

async function runMioAI(){
  const b=$('vn-console-body');
  if(isOfflineMode()){
    mioViewMode='ai';
    mioSeq++;
    b.replaceChildren();
    const nr=el('div','vn-name-row','',b);
    el('div','vn-name','バキ ✈️',nr);
    el('div','vn-speech','先生、いまオフラインモード中なのでGeminiの自由助言はお休み中です！⚙️設定からオンラインに切り替えるか、ローカル版の3段階戦略立案を使ってねっ。',b);
    const cmds=el('div','vn-cmds','',b);
    const bt=el('button','vn-cmd pri','← 用途選択メニューへ戻る',cmds);bt.onclick=renderMioMenu;
    toast('オフラインモード中です。設定からオンラインに切り替えてください');
    return;
  }
  const k=key();
  if(!k){
    mioViewMode='ai';
    mioSeq++;
    b.replaceChildren();
    const nr=el('div','vn-name-row','',b);
    el('div','vn-name','バキ ✨',nr);
    el('div','vn-speech','先生、Geminiの自由助言や完全新規の戦略生成を使うには、⚙️設定からAPIキーを登録してほしいです！登録したらまた呼んでねっ。',b);
    const cmds=el('div','vn-cmds','',b);
    const bt=el('button','vn-cmd pri','← 用途選択メニューへ戻る',cmds);bt.onclick=renderMioMenu;
    return;
  }
  if(geminiCdLeftSec()>0){toast('連打防止中：あと'+geminiCdLeftSec()+'秒お待ちください');return}
  if(busy){toast('⏳ Gemini処理中です…');return}
  mioViewMode='ai';
  const mySeq=++mioSeq;
  const sid=worldSessionId;
  busy=true;
  startGeminiCooldown();
  b.replaceChildren();
  const nr=el('div','vn-name-row','',b);
  el('div','vn-name','バキ ✨',nr);
  el('div','vn-speech','わかりました、先生！いまの財政・技術競争力・国際関係・株式データをGeminiで詳しく読み解いてますね。ちょっと待っててね…',b);
  const stateTxt=buildRichStateSnapshot();
  const prompt=`あなたは女子高生の戦略パートナー「バキ」です。頼りにしている家庭教師の「先生」にメッセージを送るように、ちょっと可愛らしく、基本は敬語（「〜ですね」「〜と思います！」「〜でしょうか？」など）を使いつつ、親しみや感情が出たところでたまに自然なタメ語（「〜かも？」「〜だよね！」「ちょっと心配かも」「〜だねっ」など）を少し混ぜた口調で話してください。以下の国家データ・国際関係を踏まえ、ゲームオーバーを回避し持続的に発展するための「最も優先すべき次の一手（内政・教育研究・外交・株式活用含む）と因果の理由」を日本語で300字以内でアドバイスしてください。\nデータ: ${stateTxt}`;
  try{
    const res=await callGeminiByTier({
      tier:'low',
      bodyObj:{contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.85}},
      apiKey:k,timeoutMs:20000,isCancelled:()=>mySeq!==mioSeq||sid!==worldSessionId||!$('mio-full').classList.contains('on')
    });
    const d=res.data;
    if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
    const tx=(d?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('').trim();
    if(!tx)throw 0;
    b.replaceChildren();
    const nr2=el('div','vn-name-row','',b);
    el('div','vn-name','バキ ✨（'+res.model+'）',nr2);
    el('div','vn-speech',tx,b);
    const cmds=el('div','vn-cmds','',b);
    const bt=el('button','vn-cmd pri','🧭 3段階戦略立案へ進む',cmds);bt.onclick=()=>startMioStrategy(false);
    const bm=el('button','vn-cmd sec','← 用途選択メニューへ戻る',cmds);bm.onclick=renderMioMenu;
  }catch(e){
    if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
    toast('通信エラーが発生しました');
    b.replaceChildren();
    const nrErr=el('div','vn-name-row','',b);
    el('div','vn-name','バキ ✨',nrErr);
    el('div','vn-speech','先生、ごめんなさい！通信エラーで自由助言を取得できませんでした…時間をおいてもう一度試すか、メニューからローカル版を使ってくださいね。',b);
    const cmds=el('div','vn-cmds','',b);
    const bt=el('button','vn-cmd pri','🧭 ローカル3段階戦略立案を開く',cmds);bt.onclick=()=>startMioStrategy(false,true);
    const bm=el('button','vn-cmd sec','← 用途選択メニューへ戻る',cmds);bm.onclick=renderMioMenu;
  }finally{
    busy=false;
    updateGeminiCooldownUI();
  }
}


/* ===== バキの反論AI（4枠強制入力→追撃質問→再提出・合格判定→仮説照合・思考の癖蓄積） ===== */
let lastRebuttalDraft={problem:'',cause:'',choice:'',planB:''};
let activeRebuttalRound=null;

function recordHabits(list){
  if(!Array.isArray(list))return;
  if(!S.habitCounts)S.habitCounts=DEF_HABITS();
  list.forEach(k=>{if(HABIT_META[k])S.habitCounts[k]=(S.habitCounts[k]||0)+1});
}

function localAuditRound1(d){
  const allTxt=`${d.problem}\n${d.cause}\n${d.choice}\n${d.planB}`;
  const sm=calcStructuralMetrics();
  const blinds=getBlindSpotIndicators();
  const issues=[], habits=[];
  if(d.cause.length<14){
    issues.push('②原因の分解が浅く、現実の経営会議なら「現象から施策へ飛躍している」と即座に突っ込まれます。需要側・供給側・構造要因に2つ以上分解してください。');
    habits.push('cause_shallow');
  }
  if(!/棄却|ではなく|他|比べ|比較|より|一方|代わり|避け/.test(d.choice)){
    issues.push('③に「他の代替案をなぜ捨てたか」がありません。ステークホルダーから「別の手段ではダメなのか？」と問われた際に説明不能になります。');
    habits.push('no_alt');
  }
  if(d.planB.length<14 || !/[0-9０-９]|切ったら|超えたら|外れたら|難航|遅延|悪化/.test(d.planB)){
    issues.push('④のプランBが精神論寄りです。「どの指標がいくつになったら撤退・修正するか」という数値基準を入れてください。');
    habits.push('no_planb');
  }
  if(blinds.length && !blinds.some(bl=>allTxt.includes(bl.name.slice(0,2)))){
    issues.push(`直近3ターン未確認の死角指標「${blinds.map(x=>x.name+'('+x.val+')').join('・')}」に触れずに施策へ進んでいます。視野狭窄のリスクがあります。`);
    habits.push('blind_spot');
  }
  if(sm.rMinusG>=0.8 && !/債務|金利|名目|r-g|r−g|利払|増税/.test(allTxt)){
    issues.push(`財政持続性(r-g)が+${sm.rMinusG.toFixed(1)}%の雪だるま膨張圏なのに、債務と名目成長の関係に触れていません。`);
    habits.push('blind_spot');
  }
  if((sm.realRate<=-1.2 || sm.realRate>=1.8) && !/実質金利|金利|物価|インフレ|デフレ/.test(allTxt)){
    issues.push(`実質金利が${sm.realRate>=0?'+':''}${sm.realRate.toFixed(1)}%（${sm.finLabel}）へ歪んでいるのに金融バランスへの言及が抜けています。`);
    habits.push('lag_miss');
  }
  if(S.debtRatio>=150 && /減税|補助/.test(d.choice)){
    issues.push('債務対GDP比が'+Math.round(S.debtRatio)+'%の危険域での減税・補助金は、国債売りと信認急落の2次副作用を招きます。');
    habits.push('side_effect');
  }
  if(S.inf>=3.2 && /利下げ/.test(d.choice)){
    issues.push('インフレ'+S.inf.toFixed(1)+'%での利下げは2T後の物価高騰とインフレ期待のアンカー外れを加速させます。');
    habits.push('lag_miss');
  }
  if(!issues.length){
    issues.push('一見整っていますが、この世界の隠れ弾力性（金利効力・円安転嫁率）や外部ショックで2〜3T後に想定が外れた際の撤退ラインと代替案の優位性をもう一段具体化してください。');
    habits.push('lag_miss');
  }
  return {
    critique:'【ローカル一次監査（会議プレゼン視点）】\n'+issues.map(x=>'・'+x).join('\n'),
    focusQuestion:issues[0],
    habits:Array.from(new Set(habits))
  };
}

function openBakiRebuttal(){
  mioSeq++;
  mioViewMode='rebuttal';
  const b=$('vn-console-body');b.replaceChildren();
  const nr=el('div','vn-name-row','',b);
  el('div','vn-name','バキ（4枠論理監査・反論モード 🧐）',nr);
  const fis=calcFiscal();
  const ancTxt=S.infAnchored?'期待安定':'🔥期待アンカー外れ';
  el('div','vn-speech','先生、実務の経営会議を想定した特訓です！下の4つの枠をぜんぶ埋めて提出してくださいね。私が1番痛い論理の穴を突くので、追撃質問に答えきって「論理監査クリア」を勝ち取りましょうっ！',b);
  const smReb=calcStructuralMetrics();
  const blReb=getBlindSpotIndicators();
  el('div','vn-submeta',`現状 T${S.turn}/24｜実質金利${smReb.realRate>=0?'+':''}${smReb.realRate}%｜r-g:${smReb.rMinusG>=0?'+':''}${smReb.rMinusG}%｜実質賃金${smReb.realWage>=0?'+':''}${smReb.realWage}%｜エネ耐性${smReb.eneResilience}｜原単位${smReb.carbonIntensity}\n収支${fis.net>=0?'+':''}${mnt(fis.net)}｜債務${Math.round(S.debtRatio)}%｜信認${Math.round(S.cred)}｜物価${S.inf.toFixed(1)}%(${ancTxt})｜幸福${S.happy}%`+(blReb.length?`\n⚠️ 死角(未確認): ${blReb.map(x=>x.name+'('+x.val+')').join('・')}`:''),b);

  const mkField=(lbl,ph,val)=>{
    const wrap=el('div','vn-field','',b);
    const hd=el('div','vn-field-lbl','',wrap);
    hd.append(document.createTextNode(lbl));
    el('span','','必須',hd);
    const ta=el('textarea','vn-ta-sm','',wrap);
    ta.placeholder=ph;
    ta.value=val||'';
    return ta;
  };

  const taProb=mkField(
    '① 何が問題か（現状データ・事実）',
    '例：物価が3.8%まで上昇し、放置するとインフレ期待のアンカーが外れ実質所得と財政が崩れる。',
    lastRebuttalDraft.problem
  );
  const taCause=mkField(
    '② 原因の分解（なぜ起きているか・構造要因）',
    '例：低金利による円安で輸入物価が上がり、さらに工場過多による需要過熱が重なっている。',
    lastRebuttalDraft.cause
  );
  const taChoice=mkField(
    '③ 他案ではなくこの施策を選ぶ理由（比較と棄却）',
    '例：補助金は債務と物価を悪化させるため棄却。2Tラグを見越して利上げを1回打ち原因を断つ。',
    lastRebuttalDraft.choice
  );
  const taPlanB=mkField(
    '④ 想定が外れた場合のリスクと軌道修正ライン（プランB）',
    '例：金利効力が弱く2T後も物価3.5%超なら追加利上げし、国庫$25未満なら株を売却して国債を上限$30発行する。',
    lastRebuttalDraft.planB
  );

  const cmds=el('div','vn-cmds','',b);
  const go=el('button','vn-cmd pri gem-exec-btn','⚔️ 4枠の論理を一次監査してもらう',cmds);
  go.dataset.baseLabel='⚔️ 4枠の論理を一次監査してもらう';
  go.dataset.unreadyLabel='🔒 4枠すべて埋めると監査を実行できます';
  go.dataset.showCd='1';
  const syncBtn=()=>{
    const ok=taProb.value.trim().length>0 && taCause.value.trim().length>0 && taChoice.value.trim().length>0 && taPlanB.value.trim().length>0;
    go.dataset.formReady=ok?'1':'0';
    updateGeminiCooldownUI();
  };
  [taProb,taCause,taChoice,taPlanB].forEach(ta=>ta.addEventListener('input',()=>{
    lastRebuttalDraft={problem:taProb.value,cause:taCause.value,choice:taChoice.value,planB:taPlanB.value};
    syncBtn();
  }));
  syncBtn();

  go.onclick=()=>{
    const d={problem:taProb.value.trim(),cause:taCause.value.trim(),choice:taChoice.value.trim(),planB:taPlanB.value.trim()};
    if(!d.problem||!d.cause||!d.choice||!d.planB){toast('4枠すべて入力してください');return}
    lastRebuttalDraft=d;
    runBakiRebuttal(d);
  };
  const cdEl=el('div','small pm-cd-msg','',cmds);
  cdEl.style.marginTop='2px';
  const bk=el('button','vn-cmd sec','← 用途選択メニューへ戻る',cmds);
  bk.onclick=renderMioMenu;
  updateGeminiCooldownUI();
}

function renderRebuttalRound2UI(draft, r1){
  activeRebuttalRound={draft, r1};
  const b=$('vn-console-body');b.replaceChildren();
  const nr=el('div','vn-name-row','',b);
  el('div','vn-name','バキ（追撃質疑・再提出テスト ⚔️）',nr);
  const sp=el('div','vn-step-pills','',nr);
  el('span','done','1.一次監査',sp);
  el('span','cur','2.追撃回答',sp);

  el('div','vn-speech',r1.critique,b);
  const habitTags=(r1.habits||[]).map(k=>HABIT_META[k]?HABIT_META[k].n:k).join('・');
  el('div','vn-submeta',`🎯 追撃ポイント：${r1.focusQuestion}`+(habitTags?`\n📌 検出された思考の癖：${habitTags}`:''),b);

  const wrap=el('div','vn-field','',b);
  const hd=el('div','vn-field-lbl','',wrap);
  hd.append(document.createTextNode('✍️ バキの追撃に対する再反論・修正案'));
  el('span','','必須',hd);
  const taRev=el('textarea','vn-ta','',wrap);
  taRev.placeholder='指摘された穴（原因の分解・副作用・他案比較・プランBの数値基準など）を具体的に補強して回答してください。';

  const cmds=el('div','vn-cmds','',b);
  const go=el('button','vn-cmd pri gem-exec-btn','🔒 再反論を入力すると合格判定へ進めます',cmds);
  go.dataset.baseLabel='✅ 再反論を提出して合格判定を受ける';
  go.dataset.unreadyLabel='🔒 8文字以上で再反論を入力してください';
  go.dataset.showCd='1';
  go.dataset.formReady='0';
  go.disabled=true;
  taRev.addEventListener('input',()=>{
    const ok=taRev.value.trim().length>=8;
    go.dataset.formReady=ok?'1':'0';
    updateGeminiCooldownUI();
  });
  go.onclick=()=>submitRebuttalRound2(taRev.value.trim());
  const cdEl=el('div','small pm-cd-msg','',cmds);
  cdEl.style.marginTop='2px';
  updateGeminiCooldownUI();

  const bk=el('button','vn-cmd sec','← 4枠の入力画面に戻る',cmds);
  bk.onclick=openBakiRebuttal;
}

async function runBakiRebuttal(draft){
  const off=isOfflineMode();
  const k=off?'':key();
  if(!k){
    mioSeq++;
    const r1=localAuditRound1(draft);
    recordHabits(r1.habits);
    save();
    if(off)toast('オフラインモードのためローカル一次監査を実行しました');
    renderRebuttalRound2UI(draft,r1);
    return;
  }
  if(geminiCdLeftSec()>0){toast('連打防止中：あと'+geminiCdLeftSec()+'秒お待ちください');return}
  if(busy){toast('⏳ Gemini処理中です…');return}
  const mySeq=++mioSeq;
  const sid=worldSessionId;
  busy=true;
  startGeminiCooldown();
  const b=$('vn-console-body');b.replaceChildren();
  const nr=el('div','vn-name-row','',b);
  el('div','vn-name','バキ（一次論理監査中 🧐）',nr);
  const fis=calcFiscal();
  el('div','vn-speech','4つの枠のつながりと非線形リスク・プランBの甘さを厳しめに監査中です…ちょっと待っててね！',b);
  const stateTxt=buildRichStateSnapshot();
  const prompt=`あなたは厳格な経済・戦略・プレゼン論理の監査パートナー「バキ」です。口調は家庭教師の先生に向けた基本敬語＋少し親しみのある言い回しですが、中身は一切甘やかさず「現実の経営会議・上司やステークホルダーからの厳しいプレゼン質疑」として論理の飛躍を突いてください。
ユーザーの4枠入力と現在の国家データ（特に「プレイヤーの死角指標」と4つの構造バランス：実質金利・r-g・実質賃金・エネ耐性・排出原単位・供給ギャップ）を照合し、死角指標や構造の歪みに言及せず施策へ飛んでいないかを含め、最も致命的な論理の穴を1〜2点鋭く指摘し、再提出で答えさせる追撃質問を作成してください。ゲーム内の正解当てではなく現実の意思決定でも通じる論理の甘さとして言語化すること。
さらに、検出した弱点を次のキー配列から1〜3個選んで habits に入れてください：
["cause_shallow","lag_miss","side_effect","no_alt","no_planb","blind_spot"]

現状データ: ${stateTxt}
①問題: ${draft.problem}
②原因の分解: ${draft.cause}
③他案ではなくこの施策を選ぶ理由: ${draft.choice}
④想定外時のリスクと軌道修正ライン(プランB): ${draft.planB}

出力は純粋なJSONのみ（マークダウン禁止）:
{"critique":"鋭い指摘と反論(220字以内・バキ口調)","focusQuestion":"再反論で必ず答えるべき1点の質問(80字以内)","habits":["cause_shallow"]}`;

  try{
    const res=await callGeminiByTier({
      tier:'high',
      bodyObj:{contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.65,responseMimeType:'application/json'}},
      apiKey:k,timeoutMs:45000,isCancelled:()=>mySeq!==mioSeq||sid!==worldSessionId||!$('mio-full').classList.contains('on')
    });
    const d=res.data;
    if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
    const rawTx=(d?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
    const parsed=parseGeminiJson(rawTx);
    if(!parsed||!parsed.critique)throw new Error('形式エラー');
    const r1={
      critique:String(parsed.critique),
      focusQuestion:String(parsed.focusQuestion||'指摘された論理の穴を具体的な根拠と数値基準で補強してください。'),
      habits:Array.isArray(parsed.habits)?parsed.habits.filter(x=>HABIT_META[x]):[]
    };
    recordHabits(r1.habits);
    save();
    if(mySeq===mioSeq && $('mio-full').classList.contains('on'))renderRebuttalRound2UI(draft,r1);
  }catch(e){
    if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
    const r1=localAuditRound1(draft);
    recordHabits(r1.habits);
    save();
    if(mySeq===mioSeq && $('mio-full').classList.contains('on')){
      toast('Gemini通信失敗のためローカル監査に切り替えます');
      renderRebuttalRound2UI(draft,r1);
    }
  }finally{
    busy=false;
    updateGeminiCooldownUI();
  }
}

async function submitRebuttalRound2(revision){
  if(!activeRebuttalRound)return;
  const off=isOfflineMode();
  if(!off && key() && (geminiCdLeftSec()>0 || busy)){
    toast(geminiCdLeftSec()>0?('連打防止中：あと'+geminiCdLeftSec()+'秒お待ちください'):'⏳ Gemini処理中です…');
    return;
  }
  const {draft, r1}=activeRebuttalRound;
  const mySeq=++mioSeq;
  const sid=worldSessionId;
  const b=$('vn-console-body');b.replaceChildren();
  const nr=el('div','vn-name-row','',b);
  el('div','vn-name','バキ（最終合格判定中 ⚖️）',nr);

  const finalize=(pass, verdict, extraHabits, isOfflineLocal)=>{
    if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
    if(!S.stats)S.stats=DEF_STATS();
    if(!Array.isArray(S.hypoLog))S.hypoLog=[];
    recordHabits(extraHabits||[]);
    S.stats.rebTotal=(S.stats.rebTotal||0)+1;
    let gotRebReward=false;
    const pref=isOfflineLocal?'[オフライン・ローカル判定] ':'';
    if(pass){
      S.stats.rebPass=(S.stats.rebPass||0)+1;
      if(S.rebRewardTurn!==S.turn){
        gotRebReward=true;
        S.rebRewardTurn=S.turn;
        S.cred=Math.min(100,S.cred+3);
        S.sent=Math.min(95,S.sent+3);
        toast(pref+'⭕ 論理監査クリア！信認+3・市場期待+3');
      }else{
        toast(pref+'⭕ 論理監査クリア！（今ターンの報酬は受取済み）');
      }
    }else{
      toast(pref+'△ まだ論理の飛躍が残っています（仮説は照合ログに記録）');
    }
    S.hypoLog.unshift({
      id:'h'+Date.now(),turn:S.turn,due:S.turn+3,
      problem:draft.problem,cause:draft.cause,choice:draft.choice,planB:draft.planB,
      revision,passed:!!pass,checked:false,result:'',
      snap:{inf:S.inf,rate:S.rate,fx:S.fx,debtRatio:S.debtRatio,techGap:S.techGap,happy:S.happy,wc:S.wc,cred:S.cred,gdpGrowth:S.gdpGrowth}
    });
    S.hypoLog=S.hypoLog.slice(0,25);
    save();
    if(mySeq!==mioSeq || !$('mio-full').classList.contains('on'))return;

    b.replaceChildren();
    const nr2=el('div','vn-name-row','',b);
    el('div','vn-name','バキ（監査結果 '+(pass?'⭕':'△')+'）',nr2);
    const sp=el('div','vn-step-pills','',nr2);
    el('span','done','1.一次監査',sp);
    el('span','done','2.判定完了',sp);

    const ban=el('div','vn-score-ban '+(pass?'':'m'),'',b);
    el('big','',pass?'⭕ 論理監査クリア！':'△ 要再考（穴が残存）',ban);
    el('span','',pass?(gotRebReward?'報酬：信認+3・市場期待+3 ／ T'+(S.turn+3)+'に現実の推移と自動照合します':'今ターンの監査報酬は受取済み ／ T'+(S.turn+3)+'に現実の推移と自動照合します'):'今回の仮説は記録されました。T'+(S.turn+3)+'に現実の推移と答え合わせできます。',ban);

    el('div','vn-speech',verdict,b);
    el('div','vn-submeta',`📋 仮説ログに保存済（T${S.turn+3}に自動照合）\n📊「指標データ」タブから過去の仮説と現実のズレ・思考の癖を確認できます。`,b);

    const cmds=el('div','vn-cmds','',b);
    const b1=el('button','vn-cmd pri','🌍 世界マップに戻って施策を実行する',cmds);b1.onclick=closeMio;
    const b2=el('button','vn-cmd sec','✍️ 別の仮説で再度反論テストする',cmds);b2.onclick=openBakiRebuttal;
  };

  const k=off?'':key();
  if(!k){
    const pass=revision.length>=20 && (/[0-9０-９]|ラグ|副作用|棄却|代わり|基準|場合|抑え/.test(revision));
    const verdict=pass
      ? 'なるほど先生、指摘した穴を具体的な条件と因果でしっかり埋められましたね！この筋立てなら経営会議でも通ると思いますっ。3ターン後に現実の数字と答え合わせしましょう！'
      : 'うーん先生、まだ少し抽象的かも…！数値の基準や「なぜそれで原因が断てるのか」の接続をもう一段具体化するとグッと説得力が上がりますよ。';
    finalize(pass, verdict, pass?[]:['cause_shallow'], off);
    return;
  }

  el('div','vn-speech','再反論を受け取りました！さっきの追撃ポイントがちゃんと埋まっているか最終判定しますね…',b);
  const prompt=`あなたは厳格な経済・戦略・プレゼン論理の監査パートナー「バキ」です。
一次監査の追撃質問に対するユーザーの「再反論・修正案」を評価し、論理の穴が実質的に埋まったかどうかを厳正に pass (true/false) で判定してください。甘やかさず、言い換えだけ・根拠不足なら false にしてください。

【元の4枠】①${draft.problem} ②${draft.cause} ③${draft.choice} ④${draft.planB}
【一次監査の追撃】${r1.focusQuestion}
【ユーザーの再反論】${revision}

出力は純粋なJSONのみ（マークダウン禁止）:
{"pass":true,"verdict":"判定理由と次への一言(160字以内・バキ口調：基本敬語＋たまにタメ語)","habits":[]}`;

  busy=true;
  startGeminiCooldown();
  try{
    const res=await callGeminiByTier({
      tier:'high',
      bodyObj:{contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.5,responseMimeType:'application/json'}},
      apiKey:k,timeoutMs:45000,isCancelled:()=>mySeq!==mioSeq||sid!==worldSessionId||!$('mio-full').classList.contains('on')
    });
    const d=res.data;
    if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
    const rawTx=(d?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
    const parsed=extractJSON(rawTx);
    if(!parsed)throw new Error('JSONパース失敗');
    finalize(!!parsed.pass, String(parsed.verdict||'判定を完了しました。'), Array.isArray(parsed.habits)?parsed.habits:[]);
  }catch(e){
    if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
    const pass=revision.length>=22;
    finalize(pass, '通信エラーのため簡易判定に切り替えました。'+(pass?'論理の補強が確認できたため合格とします！':'もう少し具体的な根拠と数値基準を補ってみましょう。'), []);
  }finally{
    busy=false;
    updateGeminiCooldownUI();
  }
}

/* ===== 改修2：終了時「何がダメだったのか」詳細分析機能（v20徹底解剖版） ===== */
function buildPostMortemSummaryText(){
  const kpi=calcTermKPI();
  const endKind=S.over
    ? `ゲームオーバー(${S.overType||'war'}): ${S.over}`
    : `24ターン中期国家計画評価: 総合ランク${kpi.rank}(${kpi.total}/100点) / ${kpi.items.map(x=>x.name+':'+x.sc+'/20').join(' | ')}`;

  const pickTrend=(id,label,unit)=>{
    const arr=(S.series&&Array.isArray(S.series[id]))?S.series[id]:[];
    if(!arr.length)return '';
    const a=arr[0], m=arr[Math.floor((arr.length-1)/2)], z=arr[arr.length-1];
    return `${label}:${a}→${m}→${z}${unit}`;
  };
  const trends=[
    pickTrend('gdpGrowth','成長率','%'),
    pickTrend('inf','物価','%'),
    pickTrend('rate','金利','%'),
    pickTrend('debtRatio','債務比','%'),
    pickTrend('cred','信認',''),
    pickTrend('fx','為替','円'),
    pickTrend('tradeBal','貿易',''),
    pickTrend('sent','期待',''),
    pickTrend('vol','ボラ',''),
    pickTrend('co2Cap','原単位',''),
    pickTrend('renRatio','再エネ','%'),
    pickTrend('techGap','技術差','pt'),
    pickTrend('wc','世界CO2',''),
    pickTrend('happy','幸福','%'),
    pickTrend('gini','ジニ','')
  ].filter(Boolean).join(' / ');

  const h=S.hidden||genHidden();
  const st=S.stats||DEF_STATS();
  const traceTxt=(S.eventTrace||[]).slice(-24).map(e=>`T${e.t}[${e.tag}] ${e.detail}`).join('\n') || '特記イベント記録なし';
  const logTxt=(S.log||[]).slice(0,14).join(' / ') || '行動ログなし';
  const hc=S.habitCounts||DEF_HABITS();
  const habitTxt=Object.entries(hc).filter(([,v])=>v>0).map(([k,v])=>`${(HABIT_META[k]||{}).n||k}:${v}回`).join(', ') || '指摘記録なし';
  const hypoTxt=(S.hypoLog||[]).slice(0,5).map(x=>`T${x.turn}(${x.passed?'合格':'再考'}): 問題=${x.problem.slice(0,30)} / 施策=${x.choice.slice(0,30)} / 照合=${x.checked?(x.result||'済'):'未照合'}${x.diagnosis?' / ズレ診断='+x.diagnosis.category:''}`).join('\n') || '仮説ログなし';
  const predTxt=(S.predLog||[]).slice(0,5).map(x=>`T${x.n}(${x.ok?'的中':'ズレ'}): ${x.txt}`).join('\n') || '予測照合なし';
  const neverSeen=IND_META.filter(m=>!(S.obs&&Number.isFinite(S.obs[m.id]))).map(m=>m.name).slice(0,8).join('・') || 'なし';

  return [
    `【終了種別】${endKind}`,
    `【最終スナップショット】\n${buildRichStateSnapshot()}`,
    `【一度も詳細確認しなかった指標】${neverSeen}`,
    `【序盤→中盤→終盤の推移】${trends}`,
    `【隠れ構造パラメータ】金利効力x${h.rateInfEff.toFixed(2)} / 円安転嫁x${h.fxInfPass.toFixed(2)} / 信認過敏度x${h.credSens.toFixed(2)} / R&D土壌x${h.rdSuccessBias.toFixed(2)}`,
    `【非線形実績】過剰設備:${st.overcap}回 / R&Dブレイクスルー:${st.rdBreak}回 / 研究難航:${st.rdDelay}回 / アンカー外れ:${st.unanchorCnt}回 / 反論合格:${st.rebPass}/${st.rebTotal}`,
    `【重要イベント・主因履歴(直近24件)】\n${traceTxt}`,
    `【直近行動ログ(14件)】${logTxt}`,
    `【思考の癖】${habitTxt}`,
    `【仮説照合(直近5件)】\n${hypoTxt}`,
    `【予測照合(直近5件)】\n${predTxt}`
  ].join('\n');
}

function buildLocalPostMortem(ctxId){
  const fis=calcFiscal();
  const sm=calcStructuralMetrics();
  const kpi=calcTermKPI();
  const h=S.hidden||genHidden();
  const st=S.stats||DEF_STATS();
  const blinds=getBlindSpotIndicators();
  let headline='', directCause='';
  if(S.over){
    if(S.overType==='rebel'){
      headline='実質賃金目減りと格差累積による幸福崩壊';
      directCause=`T${S.turn}で国民幸福度が${S.happy}%（20%以下）に転落。実質賃金目安${sm.realWage.toFixed(1)}%・税率${S.taxRate}%・ジニ係数${S.gini.toFixed(2)}の複合悪化を止められませんでした。`;
    }else if(S.overType==='climate'){
      headline='CO₂ストック放置による気候臨界突破';
      directCause=`T${S.turn}で世界CO₂累積が${Math.round(S.wc)}/100（95以上）へ到達。排出原単位${sm.carbonIntensity}・再エネ比率${S.renRatio}%と脱炭素投資の遅れが致命傷でした。`;
    }else if(S.over.includes('侵攻')){
      headline='外交孤立と資金力劣後による侵攻敗北';
      directCause=`T${S.turn}で対日関係悪化と総資産${mnt(S.cash+S.tre+stockValue())}の弱体化が重なり、他国の侵攻リスクを許しました。`;
    }else if(S.debtRatio>=220){
      headline='r-g膨張と財政赤字によるデフォルト';
      directCause=`T${S.turn}で債務対GDP比が${Math.round(S.debtRatio)}%（220%以上）へ到達。収支${mnt(fis.net)}・r-g(${sm.rMinusG>=0?'+':''}${sm.rMinusG}%)・利払い${mnt(fis.debtInt)}の悪循環が債務を爆発させました。`;
    }else{
      headline='赤字放置による国庫枯渇と機能喪失';
      directCause=`T${S.turn}で国庫が${mnt(S.tre)}へ枯渇。歳出${mnt(fis.totalExp)}（基礎${mnt(fis.baseExp)}+利払${mnt(fis.debtInt)}+運営維持${mnt(fis.maintExp)}）に対し歳入${mnt(fis.totalRev)}が恒常不足でした。`;
    }
  }else{
    const worst=kpi.items.slice().sort((a,b)=>a.sc-b.sc)[0];
    headline=`ランク${kpi.rank}(${kpi.total}点)：${worst.name}が最大失点`;
    directCause=`24ターン完走時の最大失点は「${worst.name}（${worst.sc}/20点：${worst.val}）」。実質金利${sm.realRate.toFixed(1)}%・r-g(${sm.rMinusG.toFixed(1)}%)・実質賃金${sm.realWage.toFixed(1)}%の歪みに改善余地が残りました。`;
  }

  const traces=(S.eventTrace||[]).slice(-10);
  const turningPoints=traces.slice(-4).map(e=>`T${e.t}: ${e.tag}（${e.detail}）`);
  if(!turningPoints.length){
    turningPoints.push(`T${S.turn}時点: 実質金利${sm.realRate.toFixed(1)}%・r-g(${sm.rMinusG.toFixed(1)}%)・エネ耐性${sm.eneResilience}のバランスから、2〜3T先の先手調整の余地がありました。`);
  }

  const blindSpots=blinds.length
    ? `直近3T以上未確認の死角指標は「${blinds.map(x=>x.name+'('+x.val+')').join('・')}」。また4構造バランスでは金融(${sm.finLabel})・財政(${sm.fisLabel})・対外(${sm.extLabel})・生活質(${sm.qualLabel})の歪みに注目すべき局面でした。`
    : `指標確認は丁寧でしたが、単体数値の背後にある関係式（実質金利${sm.realRate.toFixed(1)}%・r-g ${sm.rMinusG.toFixed(1)}%・実質賃金${sm.realWage.toFixed(1)}%）の連動確認をさらに早めると精度が上がります。`;

  const alternativePath=sm.rMinusG>=0.8||fis.net<0
    ? '分岐点で研究・教育の固定費増を一旦抑え、増税・貿易協定で基礎収支を立て直すべきでした（引き受けるべきトレードオフ：短期の幸福度-6%と成長-0.35%を甘受してデフォルト回避を優先）。'
    : (sm.realRate<=-1.2
      ? '物価3%超の初期段階で利上げを1回前倒しして実質金利をプラス圏へ戻すべきでした（引き受けるべきトレードオフ：2T後の成長減速とTEC株下落を受け入れ、BNK株・高配当でヘッジ）。'
      : '排出原単位や供給ギャップが崩れ始めた段階で再エネ($20)や工場($24)へ先に資金を振り向けるべきでした（引き受けるべきトレードオフ：目先の国庫圧縮を受け入れて中盤の外部ショック耐性を確保）。');

  const hiddenAndLag=`今周回は金利効力x${h.rateInfEff.toFixed(2)}・円安転嫁x${h.fxInfPass.toFixed(2)}・信認過敏度x${h.credSens.toFixed(2)}・R&D土壌x${h.rdSuccessBias.toFixed(2)}。過剰設備${st.overcap}回・研究難航${st.rdDelay}回・アンカー外れ${st.unanchorCnt}回がタイムラグと重なりました。`;

  const hc=S.habitCounts||DEF_HABITS();
  const topHabits=Object.entries(hc).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  const habitLink=topHabits.length
    ? `反論モードで最多指摘された「${HABIT_META[topHabits[0][0]].n}（${topHabits[0][1]}回）」が、タイムラグや構造バランスの先読み不足に直結しました。`
    : '反論モードの監査記録がまだ少ないため傾向特定は限定的です。次回は「🧐 反論」で4枠の因果とプランBを事前検証すると弱点が可視化されます。';

  const realWorldTakeaway='現実の業務・経営・投資でも、単一のKPIだけ追う「部分最適」や固定の成功体験の使い回しは、固定費膨張や時間差の副作用で破綻を招きます。「関係式（効率・利回り差・実質値）」と「見ていない死角指標」を定期点検し、事前に撤退基準（プランB）を決める習慣がそのまま実務で活きます。';

  const nextActions=[];
  if(sm.rMinusG>=0.8 || fis.net<0){
    nextActions.push('固定維持費（施設＋研究・教育）を確認し、増税・貿易協定と国債発行・償還管理でr-g膨張を先に止める。');
  }else{
    nextActions.push('指標タブ上部の4構造バランスを確認し、実質金利・r-g・実質賃金の歪みが小さいうちに先手調整する。');
  }
  if(sm.eneResilience<40 || sm.carbonIntensity>=20){
    nextActions.push('排出原単位が20を超える前に再エネ建設($20)と気候協定を打ち、原油ショック耐性と欧州CBAM対策を両立する。');
  }else if(sm.supplyGap>6){
    nextActions.push('供給不足インフレと輸入赤字を抑えるため、期待・ボラを見極めて工場建設($24)で供給能力を補う。');
  }else{
    nextActions.push('金利・為替・ボラの局面に合わせ、BNK/SOL/AUT/TECの4銘柄を入れ替えて配当と売却益を循環させる。');
  }
  nextActions.push('重要施策の前にバキの「🧐 反論」で死角指標と数値基準のプランBを監査し、3T後の仮説ズレ診断で読み違いを矯正する。');

  return {
    source:'local',
    ctx:ctxId||(S.over?'go':'term'),
    turn:S.turn,
    headline,
    directCause,
    turningPoints,
    blindSpots,
    alternativePath,
    hiddenAndLag,
    habitLink,
    realWorldTakeaway,
    nextActions:nextActions.slice(0,3)
  };
}

function renderPostMortemResult(container, data){
  container.replaceChildren();
  if(!data){
    el('div','small','ボタンを押すと、この周回の4構造バランス推移・主因ログ・未確認死角指標・隠れパラメータ・思考の癖から「何がダメだったか／何故か／どうすれば良かったか／現実への持ち帰り」をデータ根拠付きで解剖します（API節約のため自動実行しません）。',container);
    return;
  }
  const srcBadge=el('span','badge '+(data.source==='gemini'?'b':'g'),data.source==='gemini'?'✨ Gemini詳細分析':'📋 ローカル分析',container);
  srcBadge.style.marginBottom='4px';
  el('div','pm-head','📌 '+(data.headline||'振り返り分析'),container);

  const addSec=(title, body)=>{
    if(!body)return;
    const sec=el('div','pm-sec','',container);
    el('b','',title,sec);
    const d=el('div','',null,sec);
    appendWithWindIcon(d, body);
  };
  const addList=(title, arr)=>{
    const sec=el('div','pm-sec','',container);
    el('b','',title,sec);
    const ul=el('ul','pm-list','',sec);
    (Array.isArray(arr)&&arr.length?arr:['特記項目なし']).forEach(item=>{
      const li=el('li','',null,ul);
      appendWithWindIcon(li, String(item));
    });
  };

  addSec('🎯 何がダメだったか（致命傷・最大失点の直接原因）', data.directCause||'—');
  addList('🔀 それは何故か（分岐ターンと主因ログの因果連鎖）', data.turningPoints);
  addSec('👁 どこに死角があったか（未確認指標・見落とした関係式）', data.blindSpots||'（旧データのため記録なし）');
  addSec('🧭 あの分岐点でどうすれば良かったか（代替ルートと引き受けるトレードオフ）', data.alternativePath||'（旧データのため記録なし）');
  addSec('⚙️ 隠れパラメータ・タイムラグ・非線形の影響', data.hiddenAndLag||'—');
  addSec('🧠 思考の癖との接続', data.habitLink||'—');
  addSec('🌍 現実世界への持ち帰り（実務・仕事・投資への教訓）', data.realWorldTakeaway||'—');
  addList('🚀 次回の改善アクション（アプリ実在コマンド）', data.nextActions);
}

function renderPostMortemBlock(parent, ctxId){
  const box=el('div','pm-box','',parent);
  const hd=el('h3','',null,box);
  el('span','','🔍 何がダメだったのか詳細分析',hd);

  const btn=el('button','btn btn-blu gem-exec-btn pm-run-btn','🔍 何がダメだったのか詳細分析（Gemini）',box);
  btn.id='pm-run-'+ctxId;
  btn.dataset.baseLabel='🔍 何がダメだったのか詳細分析（Gemini）';
  btn.dataset.showCd='1';
  btn.style.cssText='width:100%;font-size:12.5px;padding:10px 12px;margin-bottom:6px';

  const cdMsg=el('div','small pm-cd-msg','',box);
  cdMsg.style.marginBottom='6px';

  const resBox=el('div','pm-result','',box);
  resBox.id='pm-res-'+ctxId;
  const validPm=(S.postMortem && S.postMortem.turn===S.turn && (!S.postMortem.ctx || S.postMortem.ctx===ctxId))?S.postMortem:null;
  renderPostMortemResult(resBox, validPm);

  btn.onclick=()=>runPostMortemAnalysis(ctxId);
  updateGeminiCooldownUI();
}

async function runPostMortemAnalysis(ctxId){
  const resBox=$('pm-res-'+ctxId);
  const off=isOfflineMode();
  const k=off?'':key();
  if(!k){
    const loc=buildLocalPostMortem(ctxId);
    S.postMortem=loc;
    save();
    if($('pm-res-'+ctxId))renderPostMortemResult($('pm-res-'+ctxId), loc);
    toast(off?'オフラインモードのためローカル分析を表示しました':'APIキー未設定のためローカル分析を表示しました');
    return;
  }
  if(geminiCdLeftSec()>0){toast('連打防止中：あと'+geminiCdLeftSec()+'秒お待ちください');return}
  if(busy){toast('⏳ Gemini処理中です…');return}
  const sid=worldSessionId;
  const reqTurn=S.turn;
  busy=true;
  startGeminiCooldown();
  if(resBox){
    resBox.replaceChildren();
    el('div','small','⏳ Geminiで4構造バランス・主因ログ・死角指標・隠れパラメータ・思考の癖を解剖中…',resBox).style.fontWeight='800';
  }
  const summaryText=buildPostMortemSummaryText();
  const prompt='あなたはマクロ経済・財政・意思決定の振り返りコーチです。シミュレーション終了時のログ・4構造バランス・主因履歴・未確認死角指標・隠れパラメータ・思考の癖から、『何がダメだったか／何故か／どこに死角があったか／どうすれば良かったか／現実社会へどう活かすか』をデータ根拠付きで解剖してください。\n'
    +'【厳守ルール】\n'
    +'1) 抽象論・精神論は禁止。必ず提供データの数値・ターン番号・主因ログ・隠れパラメータを根拠にすること。\n'
    +'2) 結果だけでなく、何ターン目にどの関係式（実質金利・r-g・実質賃金・供給ギャップ・排出原単位CBAM・エネ耐性・円高/デフレ罠）やタイムラグを見落としたかの因果連鎖を特定すること。\n'
    +'3) alternativePathでは、特定の分岐点での具体的な代替一手と「その代わりに引き受けるべきだったトレードオフ」を必ずセットで述べること。\n'
    +'4) realWorldTakeawayでは、今回の失敗・課題を現実の企業経営・仕事・資産運用の意思決定に置き換えた教訓を具体的に言語化すること。\n'
    +'5) nextActionsはこのアプリに実在するコマンド・機能だけを使って3点提示すること（再エネ$20・工場$24・研究・教育・利上げ/利下げ・増税/減税・補助金・貿易/気候/関税・株・国債発行/償還・4構造バランス・反論・仮説ズレ診断）。\n'
    +'【終了データ】\n'
    +summaryText+'\n'
    +'マークダウン記号なしで純粋なJSONのみを返してください：\n'
    +'{"headline":"一言総括(30字以内)","directCause":"致命傷または最大失点の直接原因(120字以内)","turningPoints":["T◯: 分岐ターンと因果連鎖(85字以内)"],"blindSpots":"未確認だった死角指標や見落とした関係式(120字以内)","alternativePath":"分岐点でどうすれば良かったか＋引き受けるべきトレードオフ(140字以内)","hiddenAndLag":"隠れパラメータ・タイムラグ・非線形の影響(130字以内)","habitLink":"思考の癖との接続(110字以内)","realWorldTakeaway":"現実世界の仕事・経営・投資への持ち帰り教訓(130字以内)","nextActions":["次回の具体策1(60字以内)","次回の具体策2(60字以内)","次回の具体策3(60字以内)"]}';

  try{
    const res=await callGeminiByTier({
      tier:'high',
      bodyObj:{contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.55,responseMimeType:'application/json'}},
      apiKey:k,timeoutMs:45000,isCancelled:()=>sid!==worldSessionId||S.turn!==reqTurn
    });
    const d=res.data;
    if(sid!==worldSessionId || S.turn!==reqTurn)return;
    const rawTx=(d?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
    const parsed=extractJSON(rawTx);
    if(!parsed || typeof parsed.headline!=='string' || typeof parsed.directCause!=='string'){
      throw new Error('JSON形式エラー');
    }
    const clean={
      source:'gemini',
      ctx:ctxId,
      turn:reqTurn,
      headline:String(parsed.headline).slice(0,80),
      directCause:String(parsed.directCause).slice(0,260),
      turningPoints:Array.isArray(parsed.turningPoints)?parsed.turningPoints.map(x=>String(x).slice(0,180)).slice(0,5):[],
      blindSpots:String(parsed.blindSpots||'').slice(0,240),
      alternativePath:String(parsed.alternativePath||'').slice(0,280),
      hiddenAndLag:String(parsed.hiddenAndLag||'').slice(0,260),
      habitLink:String(parsed.habitLink||'').slice(0,220),
      realWorldTakeaway:String(parsed.realWorldTakeaway||'').slice(0,260),
      nextActions:Array.isArray(parsed.nextActions)?parsed.nextActions.map(x=>String(x).slice(0,140)).slice(0,3):[]
    };
    S.postMortem=clean;
    save();
    if($('pm-res-'+ctxId))renderPostMortemResult($('pm-res-'+ctxId), clean);
    toast('Gemini詳細分析が完了しました！');
  }catch(e){
    if(sid!==worldSessionId || S.turn!==reqTurn)return;
    if(isOfflineMode()){
      if($('pm-res-'+ctxId)){
        const validPm=(S.postMortem && S.postMortem.turn===S.turn && (!S.postMortem.ctx || S.postMortem.ctx===ctxId))?S.postMortem:null;
        renderPostMortemResult($('pm-res-'+ctxId), validPm);
      }
      return;
    }
    const loc=buildLocalPostMortem(ctxId);
    S.postMortem=loc;
    save();
    if($('pm-res-'+ctxId))renderPostMortemResult($('pm-res-'+ctxId), loc);
    toast('通信・解析エラーのためローカル分析を表示しました');
  }finally{
    busy=false;
    updateGeminiCooldownUI();
  }
}

/* ===== 改修3：初学者向け「Gemini逆質問」機能（v20現実転用・数式同期版） ===== */
let bakiAskHistory=[];
let bakiAskDraft='';

function openMioAsk(){
  $('md').classList.remove('on');
  $('pm').classList.remove('on');
  $('mio-full').classList.add('on');
  renderMioVisual();
  openBakiAsk();
}

function buildStateAndFiscalText(){
  const sVal=stockValue(), div=calcDividend();
  return buildRichStateSnapshot() + `\n株保有(AUT:${S.st.AUT.q}@$${S.st.AUT.p}, SOL:${S.st.SOL.q}@$${S.st.SOL.p}, BNK:${S.st.BNK.q}@$${S.st.BNK.p}, TEC:${S.st.TEC.q}@$${S.st.TEC.p}) / 今期国債操作:${S.injTurn===S.turn?'済':'未(発行上限$30・償還可)'} / 保有国債:${mnt(S.privateBondHoldings||0)}(利息見込+${mnt(calcBondInterest())}) / 利上げ織込度:${Math.round((S.pricedInRate||0)*100)}% / 保有株時価:${mnt(sVal)}(配当+${mnt(div)})`;
}

function buildLocalAskAnswer(q){
  const fis=calcFiscal();
  const sm=calcStructuralMetrics();
  const div=calcDividend();
  const low=String(q||'').toLowerCase();

  if(/歳出|赤字|債務|財政|借金|税|予算|r-g|r−g|ドーマー/.test(low)){
    const maxPart = fis.baseExp>=fis.debtInt && fis.baseExp>=fis.maintExp ? `基礎行政費(${mnt(fis.baseExp)})`
      : (fis.debtInt>=fis.maintExp ? `国債利払い費(${mnt(fis.debtInt)})` : `運営維持費(${mnt(fis.maintExp)})`);
    return `①結論：歳出合計は${mnt(fis.totalExp)}（最大は${maxPart}）、r-gは${sm.rMinusG>=0?'+':''}${sm.rMinusG.toFixed(1)}%です。研究・教育にも毎ターン維持費がかかるので、闇雲な投資を抑えつつ「物価安定・生産性向上・増税/貿易協定」で収支とr-gを改善しましょう！\n`
      +`②ゲームの仕組み：運営維持費は(工場×1.7＋再エネ×1.1＋研究Lv×1.4＋教育Lv×1.2)×100/生産性。さらに金利が名目成長率(成長+物価)を上回る(r-g>0)と債務が複利膨張します。\n`
      +`③現実社会・実務との対比：企業経営の「固定費（人件費・R&D）と資本コスト vs 売上成長率」と同じ構造です。なお現実は国債の満期分散（借換ラグ）があるため利上げ直後に全債務の利息が一気に跳ねるわけではなく、ゲームはその痛みを分かりやすく簡略化しています。\n`
      +`④注意点：高債務(${Math.round(S.debtRatio)}%)下での減税・補助金は信認急落を招き、増税は幸福-6%と1T後成長-0.35%の副作用があります。`;
  }
  if(/円安|円高|為替|ドル|fx/.test(low)){
    const fxState=S.fx>=156?'円安圏':S.fx<135?'過度な円高圏':'中立圏';
    return `①結論：現在は1$=¥${S.fx}（${fxState}）・実質金利${sm.realRate>=0?'+':''}${sm.realRate.toFixed(1)}%です。過度な円安は利上げ・再エネで輸入物価を抑え、過度な円高(<135円)は利下げ・貿易協定で輸出と税収を守りましょう！\n`
      +`②ゲームの仕組み：為替は実質金利差・信認・緩やかな貿易収支フィードバックで動きます。円安は低再エネほど輸入インフレが増幅され、円高(135円未満)は輸出・法人税収・AUT/TEC株を削ります。\n`
      +`③現実社会・実務との対比：輸出入企業の採算管理や外貨ヘッジと同じ構造です。現実は中央銀行が政府から独立して金利を動かすため、財政と金融の足並みがズレる点も意識するとニュースが読みやすくなります。\n`
      +`④注意点：2T以内に利上げと利下げを反転させると信認が大きく落ちます。`;
  }
  if(/インフレ|物価|利上げ|利下げ|金利|デフレ|アンカー|実質金利/.test(low)){
    return `①結論：物価${S.inf.toFixed(1)}%・金利${S.rate.toFixed(2)}%で、実質金利は${sm.realRate>=0?'+':''}${sm.realRate.toFixed(1)}%（${sm.finLabel}）です。${sm.realRate<=-1.2?'実質緩和が強すぎるので早めの利上げで物価とアンカーを守りましょう！':S.inf<0.8||sm.realRate>=1.8?'デフレ・引締過多寄りなので利下げや供給・需要下支えが有効ですよ。':'おおむね適正圏なので急な金利変更は不要です。'}\n`
      +`②ゲームの仕組み：名目金利単体ではなく「実質金利(金利−物価)」が2T遅れて物価と成長に効きます。さらに工場不足による供給ギャップ(${sm.supplyGap>=0?'+':''}${Math.round(sm.supplyGap)})が大きいと供給制約インフレも起きます。\n`
      +`③現実社会・実務との対比：企業投資の採算や住宅ローン判断も「実質金利」で決まります。現実は中銀の独立性や人口動態も絡みますが、時間差と実質値で見る原則は共通です。\n`
      +`④注意点：利上げは利払い費(${mnt(fis.debtInt)})増とTEC株下落を伴い、デフレ放置(0.8%未満)は期待冷却とr-g悪化を招きます。`;
  }
  if(/技術|研究|教育|生産性|工場|供給/.test(low)){
    return `①結論：対世界技術差${S.techGap>=0?'+':''}${S.techGap}pt、供給ギャップ${sm.supplyGap>=0?'+':''}${Math.round(sm.supplyGap)}です。${sm.supplyGap>6?'供給力不足なので工場($24)を優先して供給制約インフレと輸入増を止めましょう！':S.techGap<0?'財政余力を見ながら研究('+mnt(resCost())+')・教育('+mnt(eduCost())+')で3T後の生産性を立て直しましょう！':'固定維持費と相談しながら必要な軸だけ補強しましょう。'}\n`
      +`②ゲームの仕組み：工場($24)は供給能力を拡充し、研究・教育は3T遅れて生産性・技術力を上げますが、すべて毎ターンの運営維持費が発生します。高ボラ(35+)時は過剰設備・研究難航リスクが上がります。\n`
      +`③現実社会・実務との対比：設備投資（CAPEX）と人材・R&D投資（固定費増）の配分判断そのものです。現実は高齢化・労働力制約も加わるため、生産性向上がさらに重要になります。\n`
      +`④注意点：序盤から研究・教育を無思考に連打すると維持費で財政赤字になりやすい点に注意してくださいね。`;
  }
  if(/co2|二酸化炭素|環境|cbam|再エネ|温暖化|気候|原油|原単位/.test(low)){
    return `①結論：排出原単位は${sm.carbonIntensity}Mt/GDP100（CBAM警戒20+）、再エネ比率${Math.round(S.renRatio)}%（エネ耐性${sm.eneResilience}）、世界CO₂は${Math.round(S.wc)}/100です。${sm.carbonIntensity>=20||sm.eneResilience<40?'再エネ($20)と気候協定($10)の優先度が高いですよ！':'今は標準域ですが、工場増設時は原単位20超えに注意しましょう。'}\n`
      +`②ゲームの仕組み：再エネ比率が低いと毎ターンの資源輸入赤字・円安インフレ転嫁・中東原油高ダメージが増幅します。欧州CBAMはGDPあたり排出原単位(20以上)で判定されます。\n`
      +`③現実社会・実務との対比：脱炭素は環境配慮だけでなく、企業のエネルギー調達リスク低減と輸出規制（CBAM）対応という経営防衛そのものです。\n`
      +`④注意点：世界CO₂累積が70超で気候ショック、95以上で崩壊するため、ストック管理も忘れずに。`;
  }
  if(/株|配当|国債|償還|注入|現金|投資|aut|sol|bnk|tec/.test(low)){
    const hold=Math.max(0,Math.floor(S.privateBondHoldings||0));
    const injRec=(S.tre<20 && S.cash>=15 && S.injTurn!==S.turn)
      ? `国庫${mnt(S.tre)}が心細いので、民間現金(${mnt(S.cash)})で国債発行（民間引受・上限$30）も視野ですよ（ただし債務比・利払い増に注意）！`
      : (hold>0 && S.tre>=40 && S.injTurn!==S.turn
        ? `保有国債${mnt(hold)}があり国庫(${mnt(S.tre)})にも余力があるので、国債償還で債務と利払いを減らす手も有効です！`
        : `現金(${mnt(S.cash)})は局面が追い風の銘柄へ配分し、配当(現在見込+${mnt(div)})や保有国債利息(+${mnt(calcBondInterest())})を活かしましょう！`);
    const bestStock=S.rate>=2.5||sm.realRate>=0.8?'高金利・高配当のBNK（銀行）'
      : (S.oilShock>0||sm.carbonIntensity>=20||S.wc>=50?'資源高・脱炭素ヘッジのSOL（再エネ）'
      : (S.fx>=155&&S.fac>=2?'円安・供給力追い風のAUT（自動車）':'低実質金利・低ボラ下でのTEC（テック）'));
    return `①結論：${injRec} 今の盤面なら「${bestStock}」が相対的に噛み合いやすいです。\n`
      +`②ゲームの仕組み：v20では株の実体バフはなく純粋な資本市場です。TECは利上げ・高実質金利・高ボラ(35+)に極弱かつ極低配。全銘柄とも理論株価より+35%超割高になると利確売り調整が入ります。\n`
      +`③現実社会・実務との対比：金利上昇期にグロース株（TEC）が売られバリュー・銀行株（BNK）や資源ヘッジ（SOL）へ資金が移る「セクターローテーション」と同じです。\n`
      +`④注意点：1銘柄ホールド放置ではなく、金利・為替・ボラの転換点で入れ替えるのがコツですよ。`;
  }
  const bn=detectPrimaryBottleneck();
  return `①結論：4つの構造バランスから見た現在の最優先課題は「${bn.name}」です！実質金利(${sm.realRate.toFixed(1)}%)・r-g(${sm.rMinusG.toFixed(1)}%)・エネ耐性(${sm.eneResilience})・実質賃金(${sm.realWage.toFixed(1)}%)を基準に打ち手を選びましょう。\n`
    +`②ゲームの仕組み：現在T${S.turn}は収支${fis.net>=0?'+':''}${mnt(fis.net)}・債務${Math.round(S.debtRatio)}%・信認${Math.round(S.cred)}・排出原単位${sm.carbonIntensity}・幸福${S.happy}%です。金融2T・研究教育3Tのラグを逆算し、定石に頼らず盤面ごとに施策を切り替える設計です。\n`
    +`③現実社会・実務との対比：実務の経営判断でも、単一指標ではなく収益性・資本コスト・サプライチェーン・人材の複数バランスからボトルネックを特定します（なおゲームは検証しやすさ優先で国債借換ラグ・中銀独立性・人口動態は簡略化しています）。\n`
    +`④注意点：未確認の死角指標（📊指標データタブ）と反対側の副作用（円高・デフレ・固定維持費増）も必ず確認してから実行してくださいね。`;
}

function renderBakiAskHistory(box){
  box.replaceChildren();
  if(!bakiAskHistory.length){
    el('div','small','上のワンタップ質問チップを押すか、気になることを自由に入力してバキに聞いてみましょう！（直近5件までここに残ります）',box);
    return;
  }
  bakiAskHistory.forEach(item=>{
    const card=el('div','ask-card','',box);
    const qRow=el('div','ask-q','',card);
    qRow.textContent='先生：'+item.q;
    const tag=el('span','badge '+(item.source==='gemini'?'b':'g'),item.source==='gemini'?'✨ バキ(Gemini)':'📋 バキ(ローカル解説)',card);
    tag.style.marginBottom='4px';
    const aRow=el('div','ask-a','',card);
    aRow.textContent=item.a;
  });
}

function openBakiAsk(){
  mioSeq++;
  mioViewMode='ask';
  const b=$('vn-console-body');b.replaceChildren();
  const nr=el('div','vn-name-row','',b);
  el('div','vn-name','バキ（初学者向け 逆質問モード ❓）',nr);
  const fis=calcFiscal();
  const sm=calcStructuralMetrics();
  el('div','vn-speech','先生、わからないルールや今の盤面・現実社会とのつながりで気になることがあれば何でも聞いてくださいね！実際の数式と4つの構造バランスをもとに分かりやすくお答えしますよっ。',b);
  el('div','vn-submeta',
    `T${S.turn}/24｜実質金利${sm.realRate>=0?'+':''}${sm.realRate}%｜r-g:${sm.rMinusG>=0?'+':''}${sm.rMinusG}%｜実質賃金${sm.realWage>=0?'+':''}${sm.realWage}%｜原単位${sm.carbonIntensity}｜エネ耐性${sm.eneResilience}\n`
    +`収支${fis.net>=0?'+':''}${mnt(fis.net)}｜歳出${mnt(fis.totalExp)}[基礎${mnt(fis.baseExp)}/利払${mnt(fis.debtInt)}/維持${mnt(fis.maintExp)}]｜債務${Math.round(S.debtRatio)}%｜信認${Math.round(S.cred)}｜幸福${S.happy}%`,
    b
  );

  const chipWrap=el('div','ask-chips','',b);
  const presets=[
    '歳出とr-gを改善するには？',
    '今一番危ない構造の歪みは？',
    '実質金利と為替の見方は？',
    '工場と再エネの使い分けは？',
    '今の局面でどの株が有利？',
    '現実社会とゲームの違いは？'
  ];

  const taWrap=el('div','vn-field','',b);
  const ta=el('textarea','vn-ta','',taWrap);
  ta.id='ask-input';
  ta.placeholder='例：実質金利がマイナスだと何が起きる？／研究や工場はいつ建てるべき？';
  ta.value=bakiAskDraft;
  ta.addEventListener('input',()=>{bakiAskDraft=ta.value});

  presets.forEach(qTxt=>{
    const cp=el('button','ask-chip gem-exec-btn',qTxt,chipWrap);
    cp.onclick=()=>{
      ta.value=qTxt;
      bakiAskDraft=qTxt;
      submitBakiAsk(qTxt);
    };
  });

  const cmds=el('div','vn-cmds','',b);
  const sendBtn=el('button','vn-cmd pri gem-exec-btn','✨ バキに質問する',cmds);
  sendBtn.id='ask-send-btn';
  sendBtn.dataset.baseLabel='✨ バキに質問する';
  sendBtn.dataset.showCd='1';
  sendBtn.onclick=()=>submitBakiAsk(ta.value);

  const cdEl=el('div','small','',b);
  cdEl.id='ask-cd-msg';

  const histBox=el('div','',null,b);
  histBox.id='ask-history';
  renderBakiAskHistory(histBox);

  const navCmds=el('div','vn-cmds','',b);
  navCmds.style.marginTop='8px';
  const bk1=el('button','vn-cmd sec','← 用途選択メニューへ戻る',navCmds);
  bk1.onclick=renderMioMenu;
  const bk2=el('button','vn-cmd sec','📖 ルールブックを開く',navCmds);
  bk2.onclick=()=>{closeMio();openRulebook('basics')};

  updateGeminiCooldownUI();
}

async function submitBakiAsk(rawQ){
  const userQuestion=String(rawQ||'').trim().slice(0,220);
  if(!userQuestion){toast('質問を入力してください');return}
  const histBox=$('ask-history');
  const off=isOfflineMode();
  const k=off?'':key();
  if(!k){
    const ans=buildLocalAskAnswer(userQuestion);
    bakiAskHistory.unshift({q:userQuestion, a:ans, source:'local'});
    bakiAskHistory=bakiAskHistory.slice(0,5);
    bakiAskDraft='';
    if($('ask-input'))$('ask-input').value='';
    if(histBox)renderBakiAskHistory(histBox);
    toast(off?'オフラインモードのためローカル解説を表示しました':'APIキー未設定のためローカル解説を表示しました');
    return;
  }
  if(geminiCdLeftSec()>0){toast('連打防止中：あと'+geminiCdLeftSec()+'秒お待ちください');return}
  if(busy){toast('⏳ Gemini処理中です…');return}
  const mySeq=++mioSeq;
  const sid=worldSessionId;
  busy=true;
  startGeminiCooldown();
  bakiAskDraft='';
  if($('ask-input'))$('ask-input').value='';

  if(histBox){
    const loadCard=el('div','ask-card','',null);
    loadCard.id='ask-loading-card';
    el('div','ask-q','先生：'+userQuestion,loadCard);
    el('div','ask-a','⏳ バキが今の盤面と4つの構造バランスを確認して回答を作成中です…',loadCard);
    histBox.prepend(loadCard);
  }

  const stateAndFiscalText=buildStateAndFiscalText();
  const prompt='あなたは女子高生の戦略パートナー『バキ』として、初学者である『先生』からの質問に分かりやすく答えます。基本は丁寧な敬語（『〜ですよ』『〜なんです』）で親しみやすく説明しつつ、中身は現在の数値とゲーム内ルールに厳密に基づくこと。\n'
    +'【ゲーム内の厳密ルール（v20仕様・架空の施策を提案しないための制約）】\n'
    +'・歳入：税収 = GDP × (税率/100) × 景気係数 × 過度な円高補正(fx<135で減少) + 貿易収支の一部\n'
    +'・歳出：基礎行政費(8.5 + turn×0.38 + max(0, インフレ-2.0)×1.6) + 国債利払い費(債務比/100 × max(0.4, 金利)×2.4) + 運営維持費((工場×1.7 + 再エネ×1.1 + 研究Lv×1.4 + 教育Lv×1.2) × 100/max(60, 生産性))\n'
    +'・構造関係式：実質金利(金利-物価)、ドーマー条件r-g(金利-(成長+物価))、実質賃金(成長+(生産性-100)*0.03-物価)、排出原単位(CO2/(GDP/100)、20以上でCBAM打撃)、供給能力(工場・生産性不足で供給制約インフレ/輸入増)、再エネ比率(低いほど輸入赤字・円安インフレ・原油高打撃が増幅)\n'
    +'・自国コマンド(AP1消費)：再エネ($20), 工場($24), 研究(変動+維持費増), 利上げ($0), 利下げ($0), 補助金($15), 教育(変動+維持費増), 増税($0), 減税($0)\n'
    +'・外交コマンド(AP1消費)：貿易協定($0, 国庫+8), 気候協定($10), 関税($0, 国庫+6・物価↑・関係悪化)\n'
    +'・株式(AP0・実体バフなし・理論株価過熱調整あり)：AUT(中配/円高弱), SOL(安定配/原油高強), BNK(最高配/利上げ強), TEC(極低配/利上げ・高ボラ極弱)\n'
    +'・その他(AP0)：国債発行（民間引受・上限$30・債務比増・民間受取利息あり）／国債償還（国庫→民間返済・債務比対称減）（発行・償還あわせて1T1回）\n'
    +'・重要制約：年金削減・公務員リストラ・施設売却など『ゲームに存在しない操作』は絶対に提案しないこと。\n'
    +'【現在の国家データ・4構造バランス・死角指標】\n'
    +stateAndFiscalText+'\n'
    +'【先生からの質問】\n'
    +userQuestion+'\n'
    +'【回答ルール】\n'
    +'・マークダウン記号なしのプレーンテキスト（改行で読みやすく整理）で、380字以内にまとめること。\n'
    +'・次の4点を順に簡潔に書く：①結論（今の盤面での見立て）②ゲーム内の仕組み（どの数式・関係式に効くか・ラグ）③現実世界・実務での応用（企業経営や政策判断に置き換えると何に当たるか＋ゲーム上の簡略化との差：国債借換ラグ・中銀独立性・人口動態等）④副作用・注意点。';

  try{
    const res=await callGeminiByTier({
      tier:'low',
      bodyObj:{contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.55}},
      apiKey:k,timeoutMs:20000,isCancelled:()=>mySeq!==mioSeq||sid!==worldSessionId||!$('mio-full').classList.contains('on')
    });
    const d=res.data;
    if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
    const rawTx=(d?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('').trim();
    const cleanTx=rawTx.replace(/```[a-zA-Z0-9_-]*\r?\n?/g,'').replace(/```/g,'').replace(/\*\*|__|`/g,'').trim();
    if(!cleanTx)throw new Error('空の応答');
    bakiAskHistory.unshift({q:userQuestion, a:cleanTx, source:'gemini'});
    bakiAskHistory=bakiAskHistory.slice(0,5);
    if($('ask-history'))renderBakiAskHistory($('ask-history'));
  }catch(e){
    if(mySeq!==mioSeq || sid!==worldSessionId || !$('mio-full').classList.contains('on'))return;
    const ans=buildLocalAskAnswer(userQuestion);
    bakiAskHistory.unshift({q:userQuestion, a:ans, source:'local'});
    bakiAskHistory=bakiAskHistory.slice(0,5);
    if($('ask-history')){
      renderBakiAskHistory($('ask-history'));
      toast('通信エラーのためローカル解説を表示しました');
    }
  }finally{
    busy=false;
    updateGeminiCooldownUI();
  }
}

/* ===== 外部Gemini相談用 一括情報モーダル（裏パラメータ非公開） ===== */
function buildConsultSnapshotText(){
  const fis=calcFiscal();
  const sm=calcStructuralMetrics();
  const sVal=stockValue();
  const div=calcDividend();
  const bondHold=Math.max(0,Math.floor(S.privateBondHoldings||0));
  const bondInt=calcBondInterest();
  const off=isOfflineMode();
  const cfCur=ensureCF();
  const curCfTot=cfCur.op+cfCur.inv+cfCur.fin;
  const fixRatio=fis.totalRev>0?Math.round((fis.opExp/fis.totalRev)*100)+'%':'—';
  const fmtBE=gap=>{
    if(gap<=0)return '達成済（余力 +'+mnt(-gap)+'）';
    const pct=fis.totalRev>0?'（現在比 +'+Math.round((gap/fis.totalRev)*100)+'%）':'';
    return 'あと歳入 +'+mnt(gap)+pct;
  };
  const totalAssets=S.cash+S.tre+sVal;
  const lines=[];

  lines.push('【Daily Wisdom: World Atlas v20 現状一括レポート】');
  lines.push('');
  lines.push('■ 1. 基本情報');
  lines.push(`- ターン: T${S.turn}${S.turn<=24?'/24':'(延長)'}（${gdate(S.turn)}）`);
  lines.push(`- 通信モード: ${off?'オフライン（AP無限）':'オンライン'}`);
  lines.push(`- 残りAP: ${off?('∞（オンライン保持AP: '+S.ap+'）'):S.ap}`);
  lines.push(`- 総資産合計: ${mnt(totalAssets)}（国庫 ${mnt(S.tre)} / 民間現金 ${mnt(S.cash)} / 保有株時価 ${mnt(sVal)}｜※保有国債 ${mnt(bondHold)} は民間→政府の国内貸付のため相殺）`);

  lines.push('');
  lines.push('■ 2. 財政3段構成 ＋ 民間資産・国債');
  lines.push('[① 簡易P/L（毎ターン見込収支）]');
  lines.push(`- 歳入合計: ${mnt(fis.totalRev)}（税収 ${mnt(fis.taxRev)} ＋ 貿易 ${mnt(fis.tradeRev)}）`);
  lines.push(`- 本業コスト（固定費）: ${mnt(-fis.opExp)}（基礎行政 ${mnt(fis.baseExp)} ＋ 運営維持 ${mnt(fis.maintExp)}）`);
  lines.push(`- 本業収支（PB／営業利益相当）: ${signedMnt(fis.primaryNet)}`);
  lines.push(`- 国債利払い（金融費用）: ${mnt(-fis.debtInt)}`);
  lines.push(`- 最終収支（経常利益相当）: ${signedMnt(fis.net)}`);
  lines.push('[② 簡易C/F（国庫キャッシュフロー）]');
  lines.push(`- 今ターン(T${S.turn})実行分: 営業CF ${signedMnt(cfCur.op)} / 投資CF ${signedMnt(cfCur.inv)} / 財務CF ${signedMnt(cfCur.fin)} / 合計増減 ${signedMnt(curCfTot)}（期首 ${mnt(cfCur.startTre)} → 現在 ${mnt(S.tre)}）`);
  if(S.cfPrev){
    const pTot=S.cfPrev.op+S.cfPrev.inv+S.cfPrev.fin;
    lines.push(`- 前ターン(T${S.cfPrev.turn})実績: 営業CF ${signedMnt(S.cfPrev.op)} / 投資CF ${signedMnt(S.cfPrev.inv)} / 財務CF ${signedMnt(S.cfPrev.fin)} / 合計増減 ${signedMnt(pTot)}（期首 ${mnt(S.cfPrev.startTre)} → 期末 ${mnt(S.cfPrev.endTre)}）`);
  }else{
    lines.push('- 前ターン実績: なし（初ターン）');
  }
  lines.push('[③ 管理会計指標（採算ライン）]');
  lines.push(`- 本業の固定費率: ${fixRatio}`);
  lines.push(`- 本業黒字（営業利益$0）まで: ${fmtBE(-fis.primaryNet)}`);
  lines.push(`- 最終黒字（経常利益$0）まで: ${fmtBE(-fis.net)}`);
  lines.push('[④ 民間資産・株式・国債]');
  lines.push(`- 民間現金: ${mnt(S.cash)} / 保有株時価: ${mnt(sVal)}（次ターン配当見込 +${mnt(div)}）`);
  const stLines=Object.keys(S.st).map(k=>`${k}(${S.st[k].n}): 株価${mnt(S.st[k].p)} × ${S.st[k].q}株`).join(' / ');
  lines.push(`- 株式内訳: ${stLines}`);
  lines.push(`- 保有国債残高: ${mnt(bondHold)}（次ターン受取利息見込 +${mnt(bondInt)}） / 今期国債操作(発行・償還): ${S.injTurn===S.turn?'実行済':'未実行（上限$30）'}`);

  lines.push('');
  lines.push('■ 3. 4つの構造バランス');
  lines.push(`- ① 金融バランス（実質金利）: ${sm.realRate>=0?'+':''}${sm.realRate.toFixed(2)}%（${sm.finLabel}｜金利${S.rate.toFixed(2)}% − 物価${S.inf.toFixed(1)}%｜インフレ期待:${S.infAnchored?'安定':'アンカー外れ'}）`);
  lines.push(`- ② 財政持続性（r−g）: ${sm.rMinusG>=0?'+':''}${sm.rMinusG.toFixed(2)}%（${sm.fisLabel}｜金利${S.rate.toFixed(2)}% vs 名目成長${sm.nomGrowth.toFixed(2)}%）`);
  lines.push(`- ③ 対外・エネ耐性: エネ自給耐性${sm.eneResilience} / 為替1$=¥${S.fx}(${sm.fxRisk}) / 貿易収支${S.tradeBal>=0?'+':''}${S.tradeBal} / 再エネ比率${Math.round(S.renRatio)}%（${sm.extLabel}）`);
  lines.push(`- ④ 成長の質・生活実感: 実質賃金目安${sm.realWage>=0?'+':''}${sm.realWage.toFixed(2)}% / ジニ係数${S.gini.toFixed(3)} / 排出原単位${sm.carbonIntensity}Mt/GDP100 / 供給ギャップ${sm.supplyGap>=0?'+':''}${sm.supplyGap.toFixed(1)}(GDP${S.gdp} vs 供給力${sm.supplyCap})（${sm.qualLabel}）`);

  lines.push('');
  lines.push('■ 4. 全18指標（現在値・前ターン比・直近推移）');
  IND_META.forEach(m=>{
    const v=Number.isFinite(S[m.id])?S[m.id]:0;
    const arr=(S.series&&Array.isArray(S.series[m.id])&&S.series[m.id].length)?S.series[m.id]:[v];
    const prev=arr.length>=2?arr[arr.length-2]:v;
    const diff=+(v-prev).toFixed(2);
    const arrow=diff>0?('▲+'+diff):diff<0?('▼'+diff):'→0';
    const hist=arr.slice(-4).join('→');
    const warn=isWorseningTrend(m.id)?' [⚠️3T連続悪化中]':'';
    lines.push(`- ${m.name}: ${m.fmt(v)}${m.unit}（前T比 ${arrow}｜推移: ${hist}）${warn}`);
  });

  lines.push('');
  lines.push('■ 5. 自国の設備・税制・投資コスト・技術力');
  lines.push(`- GDP規模: ${S.gdp} / 工場: ${S.fac} / 再エネ: ${S.wind}`);
  lines.push(`- 研究Lv: ${S.resLv}（次回投資コスト ${mnt(resCost())}） / 教育Lv: ${S.eduLv.toFixed(1)}（次回投資コスト ${mnt(eduCost())}）`);
  lines.push(`- 税率: ${S.taxRate}% / 関税率: ${S.tariff}%`);
  lines.push(`- 技術力: 日本 ${myTech()} vs 世界平均 ${worldAvgTech()}（対世界差 ${S.techGap>=0?'+':''}${S.techGap}pt）`);

  lines.push('');
  lines.push('■ 6. 5か国間の外交関係と他国状況');
  const pairs=[];
  for(let i=0;i<5;i++){
    for(let j=i+1;j<5;j++){
      const rv=(S.relM&&S.relM[i])?(S.relM[i][j]||0):0;
      pairs.push(`${REG[i].n}-${REG[j].n}:${rv>=0?'+':''}${rv}`);
    }
  }
  lines.push(`- 外交関係(-9〜+9): ${pairs.join(' / ')}`);
  S.ai.forEach((a,idx)=>{
    const r=REG[idx+1];
    lines.push(`- ${r.n}（${r.k}）: 資金${mnt(a.money)} / GDP${a.gdp} / 技術${Math.round(a.tech)} / 工場${a.fac} / 再エネ${a.wind} / 対日${relLabel(S.relM[0][idx+1])} / 直近: ${a.lastAct}`);
  });

  lines.push('');
  lines.push('■ 7. 直近の報道・自国行動ログ');
  lines.push('[直近の世界報道（上位6件）]');
  if(S.news&&S.news.length){
    S.news.slice(0,6).forEach(n=>lines.push(`- T${n.n} ${n.t}: ${n.b}`));
  }else{
    lines.push('- なし');
  }
  lines.push('[直近の自国行動ログ（上位8件）]');
  if(S.log&&S.log.length){
    S.log.slice(0,8).forEach(x=>lines.push(`- ${x.replace(/\{WM\}/g,'')}`));
  }else{
    lines.push('- なし');
  }
  if(S.predLog&&S.predLog.length){
    lines.push('[直近の予測照合（上位3件）]');
    S.predLog.slice(0,3).forEach(pl=>lines.push(`- T${pl.n}(${pl.ok?'的中':'ズレ'}) ${pl.txt}`));
  }
  if(S.hypoLog&&S.hypoLog.length){
    lines.push('[直近の仮説照合（上位3件）]');
    S.hypoLog.slice(0,3).forEach(hp=>lines.push(`- T${hp.turn}(${hp.passed?'合格':'再考'}・${hp.checked?'照合済':'未照合'}) 問題:${hp.problem} / 施策:${hp.choice}${hp.checked&&hp.result?' / 3T後:'+hp.result:''}`));
  }
  return lines.join('\n');
}

function copyTextFallback(text){
  const ta=document.createElement('textarea');
  ta.value=text;
  ta.setAttribute('readonly','');
  ta.style.cssText='position:fixed;left:-9999px;top:0;opacity:0;font-size:16px';
  document.body.appendChild(ta);
  try{ta.focus({preventScroll:true});}catch(e){ta.focus();}
  ta.select();
  ta.setSelectionRange(0,text.length);
  let ok=false;
  try{ok=document.execCommand('copy');}catch(e){ok=false;}
  document.body.removeChild(ta);
  return ok;
}

function openBulkSnapshot(){
  popK='snapshot';
  $('pm').classList.remove('memo-full');
  $('pt').textContent='📋 現在ターンの一括情報（Gemini相談用）';
  const b=$('pb');b.replaceChildren();
  const sh=$('pm').querySelector('.sheet');
  if(sh)sh.scrollTop=0;

  const txt=buildConsultSnapshotText();

  const cpBtn=el('button','btn btn-pri','📋 一括コピー',b);
  cpBtn.type='button';
  cpBtn.style.marginBottom='8px';
  cpBtn.onclick=async()=>{
    let ok=false;
    if(navigator.clipboard&&navigator.clipboard.writeText){
      try{await navigator.clipboard.writeText(txt);ok=true;}catch(e){ok=false;}
    }
    if(!ok)ok=copyTextFallback(txt);
    toast(ok?'一括情報をコピーしました！そのままGeminiへ貼り付けできます':'コピーに失敗しました。下の枠内を選択してコピーしてください');
  };

  el('div','small','現在ターン（T'+S.turn+'）の全数値・財政・構造バランス・外交・直近ログをまとめています（ネタバレ防止のため裏パラメータは除外）。',b).style.marginBottom='8px';

  const pre=el('pre','',txt,b);
  pre.style.cssText='margin:0;padding:10px;border-radius:12px;border:2px solid #cbd5e1;background:#f8fafc;color:var(--ink);max-height:52vh;overflow:auto;-webkit-overflow-scrolling:touch;font-size:12px;line-height:1.55;white-space:pre-wrap;word-break:break-word;user-select:text;-webkit-user-select:text;font-family:ui-monospace,SFMono-Regular,Menlo,monospace';

  $('pm').classList.add('on');
}
