/* ===== 設定定数 ===== */
const INITIAL_AP = 5; // 初期行動力
const QUIZ_REWARD_AP = 5; // 英語クイズ完了時の獲得行動力

const $=id=>document.getElementById(id);
const el=(t,c,x,p)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(p)p.append(e);return e};

/* ===== 地図記号「風車」SVG生成ヘルパー ===== */
const NS='http://www.w3.org/2000/svg';
function createWindmillIcon(){
  const s=document.createElementNS(NS,'svg');
  s.setAttribute('viewBox','0 0 24 24');
  s.setAttribute('width','12');
  s.setAttribute('height','12');
  s.classList.add('wm-ic');
  // 国土地理院 地図記号「風車」：中心ハブ＋3枚羽根＋支柱＋台座
  const add=(t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);s.append(e)};
  add('line',{x1:12,y1:10,x2:12,y2:21});
  add('line',{x1:8,y1:21,x2:16,y2:21});
  add('line',{x1:12,y1:10,x2:12,y2:2.5});
  add('line',{x1:12,y1:10,x2:5.5,y2:14});
  add('line',{x1:12,y1:10,x2:18.5,y2:14});
  add('circle',{cx:12,cy:10,r:1.7,fill:'currentColor'});
  return s;
}
function appendWithWindIcon(parent,text){
  const parts=String(text).split('{WM}');
  parts.forEach((pt,idx)=>{
    if(pt)parent.append(document.createTextNode(pt));
    if(idx<parts.length-1)parent.append(createWindmillIcon());
  });
}

/* ===== 構造化青枠ボックス生成ヘルパー（HTMLタグ生表示を完全防止） ===== */
function makeFwBox(parent,title,lines){
  const box=el('div','fw-box','',parent);
  if(title){
    const hd=el('div','fw-title','',box);
    appendWithWindIcon(hd,title);
  }
  lines.forEach(ln=>{
    const d=el('div','fw-line','',box);
    appendWithWindIcon(d,ln);
  });
  return box;
}

const G={
  sci:'科学・技術',his:'歴史',eco:'経済・金融',env:'環境・地球',
  pol:'政治・国際',psy:'心理学',cul:'文化・芸術',geo:'地理',
  med:'医学・人体',spc:'宇宙',soc:'社会・生活',bio:'自然・生物'
};
const LV={a:'初級',b:'中級',c:'上級'};
const REG=[
  {n:'日本',k:'自国',stance:'自由貿易・技術立国'},
  {n:'中国',k:'工業大国',stance:'製造覇権・対欧米摩擦'},
  {n:'欧州',k:'環境先進国',stance:'脱炭素規制(CBAM)・同盟重視'},
  {n:'中東',k:'資源国',stance:'原油供給・価格主導・実利外交'},
  {n:'インド',k:'新興国',stance:'急成長IT・多極中立・対中警戒'}
];

/* ===== 5か国間 初期外交マトリクス（対称行列：-9〜+9） ===== */
const INIT_REL=()=>[
  [ 0, -1,  3,  1,  2], // 0: 日本
  [-1,  0, -2,  2, -3], // 1: 中国（欧州・インドと緊張、中東とは資源実利）
  [ 3, -2,  0,  0,  2], // 2: 欧州（日本・インドと協調、中国と摩擦）
  [ 1,  2,  0,  0,  1], // 3: 中東（各国へ資源供給）
  [ 2, -3,  2,  1,  0]  // 4: インド（中国と対立、日欧と協調）
];

/* ===== 経済レジーム（v20：整合的ランダム初期生成へ一本化） ===== */
const REGIMES={
  rand:{id:'rand',n:'整合的ランダム初期生成',desc:'毎回インフレ・為替・債務・設備・技術・外交の2〜3構造課題を整合合成。',init:null}
};

/* ===== 隠れ構造パラメータ（周回ごとに弾力性が変化・符号は常に現実準拠） ===== */
function genHidden(){
  return {
    rateInfEff: +(0.65 + Math.random()*0.70).toFixed(2),    // 金利の物価抑制効力 (0.65〜1.35)
    fxInfPass: +(0.70 + Math.random()*0.70).toFixed(2),     // 円安の輸入インフレ転嫁率 (0.70〜1.40)
    credSens: +(0.75 + Math.random()*0.60).toFixed(2),      // 市場の信認・債務過敏度 (0.75〜1.35)
    rdSuccessBias: +(0.85 + Math.random()*0.30).toFixed(2)  // 研究開発の成功土壌 (0.85〜1.15)
  };
}
const HABIT_META={
  cause_shallow:{n:'原因の分解不足',tip:'「物価高」「赤字」などの現象から直接施策へ飛ばず、需要側・供給側・構造要因に2つ以上分解しよう。'},
  lag_miss:{n:'タイムラグ・非線形リスク見落とし',tip:'金融2T・研究教育3Tの遅れと、実質金利・r-g・債務145%超の2次悪化・インフレ期待定着を先読みしよう。'},
  side_effect:{n:'2次副作用・トレードオフ軽視',tip:'主効果だけでなく「利払い増」「幸福減」「信認低下」「円高・デフレ罠」など反対側のツケを必ず明記しよう。'},
  no_alt:{n:'他案の比較・棄却理由不足',tip:'「なぜ他の手段（増税・利上げ・再エネ・工場・貿易など）ではなくこれか」の棄却根拠を具体的に書こう。'},
  no_planb:{n:'想定外時の備え（プランB）不足',tip:'投資難航や構造ズレが起きたときの「撤退・軌道修正ライン（数値基準）」を事前に決めよう。'},
  blind_spot:{n:'重要指標・構造バランスの盲点',tip:'未確認の死角指標や4つの構造バランス（実質金利・r-g・エネ耐性・実質賃金・排出原単位CBAM）も必ず点検しよう。'}
};
const DEF_HABITS=()=>({cause_shallow:0,lag_miss:0,side_effect:0,no_alt:0,no_planb:0,blind_spot:0});
const DEF_STATS=()=>({overcap:0,rdBreak:0,rdDelay:0,unanchorCnt:0,rebPass:0,rebTotal:0});

function pickRand(arr){return arr[Math.floor(Math.random()*arr.length)]}
function randRange(min,max){return min + Math.random()*(max-min)}

function calcCo2Total(st=S){
  return Math.max(2,+(st.fac*6.8 - st.wind*1.0 + 15 + (st.co2LagBonus||0)).toFixed(1));
}
function calcRenRatio(st=S){
  return Math.max(5,Math.min(98,Math.round((st.wind*22)/(st.wind*22+st.fac*28+66)*100)));
}
function applyRegime(st){
  st.regime='rand';
  st.hidden=genHidden();
  st.infStreak=0;st.infCalmStreak=0;st.infAnchored=true;st.pricedInRate=0;st.oilShock=0;
  st.stats=DEF_STATS();
  st.relM=INIT_REL();

  const issuePool=['inflate','deflate','weak_yen','strong_yen','heavy_debt','fossil_heavy','tech_lag','geo_tension'];
  const picked=new Set();
  const targetIssues=2+Math.floor(Math.random()*2);
  const shuf=shuffle(issuePool);
  for(const tag of shuf){
    if(picked.size>=targetIssues)break;
    if(tag==='deflate'&&picked.has('inflate'))continue;
    if(tag==='inflate'&&picked.has('deflate'))continue;
    if(tag==='strong_yen'&&picked.has('weak_yen'))continue;
    if(tag==='weak_yen'&&picked.has('strong_yen'))continue;
    picked.add(tag);
  }

  if(picked.has('fossil_heavy')){
    st.fac=pickRand([2,3]);
    st.wind=pickRand([0,1]);
    st.wc=Math.round(randRange(38,52));
  }else{
    st.fac=pickRand([0,1,2,3]);
    st.wind=pickRand([0,1,2,3]);
    if(st.fac===0 && st.wind===0)st.wind=1;
    st.wc=Math.round(randRange(24,42)+(st.fac*2.5)-(st.wind*2));
  }
  if(picked.has('tech_lag')){
    st.resLv=pickRand([0.5,1.0]);
    st.eduLv=pickRand([0.5,1.0]);
    st.prod=Math.round(randRange(92,97));
  }else{
    st.resLv=pickRand([0.5,1.0,1.5,2.0]);
    st.eduLv=pickRand([0.5,1.0,1.5,2.0]);
    st.prod=Math.round(randRange(97,108));
  }

  if(picked.has('inflate')){
    st.inf=+randRange(3.1,4.2).toFixed(1);
    st.rate=+(Math.round(randRange(1.25,2.75)*4)/4).toFixed(2);
    st.gdpGrowth=+randRange(0.5,2.3).toFixed(1);
  }else if(picked.has('deflate')){
    st.inf=+randRange(0.2,0.8).toFixed(1);
    st.rate=+(Math.round(randRange(0.25,1.0)*4)/4).toFixed(2);
    st.gdpGrowth=+randRange(-0.2,0.9).toFixed(1);
  }else{
    st.inf=+randRange(1.4,2.7).toFixed(1);
    st.rate=+(Math.round(randRange(1.0,2.5)*4)/4).toFixed(2);
    st.gdpGrowth=+randRange(0.9,2.4).toFixed(1);
  }

  if(picked.has('weak_yen')) st.fx=Math.round(randRange(156,168));
  else if(picked.has('strong_yen')) st.fx=Math.round(randRange(126,138));
  else st.fx=Math.round(randRange(141,155)+(st.rate<1.2?5:st.rate>2.5?-5:0));

  if(picked.has('heavy_debt')){
    st.debtRatio=Math.round(randRange(138,165));
    st.tre=Math.round(randRange(30,44));
    st.taxRate=Math.round(randRange(10,13));
    st.cred=Math.round(randRange(48,64));
  }else{
    st.debtRatio=Math.round(randRange(85,138));
    st.tre=Math.round(randRange(38,60));
    st.taxRate=Math.round(randRange(11,16));
    st.cred=Math.round(randRange(60,80));
  }

  for(let i=0;i<5;i++){
    for(let j=i+1;j<5;j++){
      const d=Math.floor(Math.random()*3)-1;
      const v=Math.max(-4,Math.min(5,(st.relM[i][j]||0)+d));
      st.relM[i][j]=v;st.relM[j][i]=v;
    }
  }
  if(picked.has('geo_tension')){
    shuffle([1,2,3,4]).slice(0,2).forEach(t=>{
      const v=Math.max(-4,Math.min(-1,(st.relM[0][t]||0)-2));
      st.relM[0][t]=v;st.relM[t][0]=v;
    });
  }

  // 詰み防止ガードレール
  st.tre=Math.max(30,Math.min(60,Math.round(st.tre)));
  st.debtRatio=Math.max(85,Math.min(165,Math.round(st.debtRatio)));
  st.wc=Math.max(24,Math.min(52,Math.round(st.wc)));
  st.cred=Math.max(48,Math.min(80,Math.round(st.cred)));
  st.taxRate=Math.max(10,Math.min(16,Math.round(st.taxRate)));
  st.rate=Math.max(0.25,Math.min(3.5,+st.rate.toFixed(2)));
  st.inf=Math.max(0.2,Math.min(4.2,+st.inf.toFixed(1)));
  st.fx=Math.max(126,Math.min(168,Math.round(st.fx)));

  st.gdp=Math.max(84,Math.min(118,Math.round(92 + st.fac*5 + (st.prod-100)*0.7)));
  st.co2LagBonus=-Math.max(0,st.wind);
  st.co2Total=calcCo2Total(st);
  st.co2Cap=+(st.co2Total/Math.max(0.4,st.gdp/100)).toFixed(1);
  st.renRatio=calcRenRatio(st);
  st.techGap=myTech(st)-worldAvgTech(st);
  st.tradeBal=Math.round((st.fx-148)*0.22 + st.fac*1.2 + st.techGap*0.28 - (45-st.renRatio)*0.08);
  st.sent=Math.max(32,Math.min(72,Math.round(52 + st.gdpGrowth*4 - Math.abs(st.inf-2)*3 - (st.debtRatio>145?6:0))));
  st.vol=Math.max(12,Math.min(45,Math.round(16 + Math.abs(st.inf-2)*4 + Math.abs(st.fx-150)*0.22 + (st.cred<55?6:0))));
  st.gini=Math.max(0.28,Math.min(0.41,+(0.35 + (st.inf>=3.2?0.02:0) - (st.eduLv-1)*0.02 + (st.techGap<-5?0.02:0)).toFixed(3)));
  const initRealWage=st.gdpGrowth+(st.prod-100)*0.03-st.inf;
  st.happy=Math.max(48,Math.min(75,Math.round(64 + initRealWage*2.8 - Math.max(0,st.taxRate-12)*1.5 - Math.max(0,st.gini-0.35)*80)));

  const fair=calcStockFairPrices(st);
  for(const s in st.st){
    st.st[s].p=Math.max(18,Math.round(fair[s]*randRange(0.92,1.08)));
    st.st[s].q=0;
  }
  st.privateBondHoldings=0;
  st.cfCur={op:0,inv:0,fin:0,startTre:st.tre};
  st.cfPrev=null;

  const fxTag=st.fx>=156?'円安圏':st.fx<=135?'円高圏':'中立圏';
  const relBrief=`中:${st.relM[0][1]>=0?'+':''}${st.relM[0][1]} 欧:${st.relM[0][2]>=0?'+':''}${st.relM[0][2]} 中東:${st.relM[0][3]>=0?'+':''}${st.relM[0][3]} 印:${st.relM[0][4]>=0?'+':''}${st.relM[0][4]}`;
  st.news=[{
    n:1,geo:false,
    t:'🗺 初期国情ブリーフィング（2027年1月）',
    b:`設備[工場${st.fac}・再エネ${st.wind}・研究Lv${st.resLv}・教育Lv${st.eduLv.toFixed(1)}]／マクロ[成長${st.gdpGrowth.toFixed(1)}%・物価${st.inf.toFixed(1)}%・金利${st.rate.toFixed(2)}%・為替¥${st.fx}(${fxTag})]／財政[国庫${mnt(st.tre)}・債務${Math.round(st.debtRatio)}%・信認${Math.round(st.cred)}]／対外・環境[貿易${st.tradeBal>=0?'+':''}${st.tradeBal}・排出原単位${st.co2Cap}・再エネ比${st.renRatio}%・技術差${st.techGap>=0?'+':''}${st.techGap}pt・外交(${relBrief})]。`
  }];
}

/* ===== v20 共通構造バランス・傾き異常・死角指標・理論株価ヘルパー ===== */
function calcStructuralMetrics(st=S){
  const realRate=+(st.rate - st.inf).toFixed(2);
  const nomGrowth=+(st.gdpGrowth + st.inf).toFixed(2);
  const rMinusG=+(st.rate - nomGrowth).toFixed(2);
  const realWage=+(st.gdpGrowth + (st.prod - 100)*0.03 - st.inf).toFixed(2);
  const carbonIntensity=+(st.co2Total / Math.max(0.4, st.gdp/100)).toFixed(1);
  const supplyCap=+(st.fac*30*(st.prod/100) + 52).toFixed(1);
  const supplyGap=+(st.gdp - supplyCap).toFixed(1);
  const meRel=(st.relM&&st.relM[0])?(st.relM[0][3]||0):0;
  const eneResilience=Math.max(10,Math.min(95,Math.round(st.renRatio*0.85 + Math.max(-3,Math.min(4,meRel))*4 + 12)));

  const finState=realRate<=-1.2?'hi':realRate>=1.8?'hi':(realRate>=-0.5&&realRate<=1.0)?'ok':'mid';
  const finLabel=realRate<=-1.2?'緩和過多(物価圧)':realRate>=1.8?'引締過多(景気冷)':(realRate>=-0.5&&realRate<=1.0)?'適正バランス':'やや偏り';
  const fisState=rMinusG>=0.8?'hi':rMinusG<=-0.5?'ok':'mid';
  const fisLabel=rMinusG>=0.8?'雪だるま膨張圏':rMinusG<=-0.5?'自然縮小圏':'均衡圏';

  const fxRisk=st.fx>=160?'円安圧':st.fx<135?'円高圧':'中立';
  const extHi=(st.fx>=160&&st.renRatio<35)||st.fx<135||st.tradeBal<=-5||eneResilience<38;
  const extOk=!extHi&&st.tradeBal>=2&&st.fx>=138&&st.fx<=158&&eneResilience>=50;
  const extState=extHi?'hi':extOk?'ok':'mid';
  const extLabel=extHi?(st.fx<135?'過度な円高警戒':eneResilience<38?'資源ショック脆弱':'対外収支警戒'):extOk?'対外・エネ安定':'標準域';

  const qualHi=realWage<=-1.0||st.gini>=0.38||carbonIntensity>=20;
  const qualOk=!qualHi&&realWage>=0.4&&st.gini<=0.34&&carbonIntensity<16;
  const qualState=qualHi?'hi':qualOk?'ok':'mid';
  const qualLabel=qualHi?(realWage<=-1.0?'実質賃金目減り':carbonIntensity>=20?'高炭素(CBAM警戒)':'格差拡大警戒'):qualOk?'質・生活とも良好':'均衡域';

  return {
    realRate,nomGrowth,rMinusG,realWage,carbonIntensity,supplyCap,supplyGap,eneResilience,fxRisk,
    finState,finLabel,fisState,fisLabel,extState,extLabel,qualState,qualLabel
  };
}

function isWorseningTrend(id, st=S){
  const arr=st.series&&Array.isArray(st.series[id])?st.series[id]:null;
  if(!arr||arr.length<4)return false;
  const w=arr.slice(-4);
  const higherBad=new Set(['debtRatio','vol','co2Total','co2Cap','wc','gini']);
  const lowerBad=new Set(['gdpGrowth','cred','tradeBal','sent','renRatio','techGap','prod','eduLv','happy']);
  if(higherBad.has(id))return w[1]>w[0]&&w[2]>w[1]&&w[3]>w[2];
  if(lowerBad.has(id))return w[1]<w[0]&&w[2]<w[1]&&w[3]<w[2];
  if(id==='inf'){
    const d=w.map(v=>Math.abs(v-2.0));
    return d[1]>d[0]&&d[2]>d[1]&&d[3]>d[2]&&d[3]>=0.8;
  }
  if(id==='fx'){
    const d=w.map(v=>Math.abs(v-148));
    return d[1]>d[0]&&d[2]>d[1]&&d[3]>d[2]&&d[3]>=8;
  }
  if(id==='rate'){
    const d=w.map(v=>v<1.0?1.0-v:v>3.0?v-3.0:0);
    return d[1]>d[0]&&d[2]>d[1]&&d[3]>d[2]&&d[3]>0;
  }
  return false;
}

function getBlindSpotIndicators(st=S){
  const obs=st.obs||{};
  const out=[];
  IND_META.forEach(m=>{
    const hasSeen=Number.isFinite(obs[m.id]);
    if(!hasSeen && st.turn < 3)return;
    const lastSeen=hasSeen?obs[m.id]:0;
    if(st.turn - lastSeen < 3)return;
    const v=Number.isFinite(st[m.id])?st[m.id]:0;
    const hi=!!(m.hi&&m.hi(v));
    const trend=isWorseningTrend(m.id, st);
    if(hi||trend){
      out.push({id:m.id,name:m.name,val:m.fmt(v)+m.unit,hi,trend,score:(hi?2:0)+(trend?1:0)});
    }
  });
  out.sort((a,b)=>b.score-a.score);
  return out.slice(0,3);
}

function calcStockFairPrices(st=S){
  const realRate=st.rate - st.inf;
  const oil=Number.isFinite(st.oilShock)?st.oilShock:0;
  return {
    AUT: Math.max(15, Math.round(46 + st.fac*4.5 + (st.fx-148)*0.45 + st.gdpGrowth*4.0 + st.tradeBal*0.5 + st.techGap*0.4 - Math.max(0,st.rate-2.2)*3.5 - (st.fx<135?(135-st.fx)*0.9:0))),
    SOL: Math.max(15, Math.round(36 + st.wind*5.2 + st.renRatio*0.32 + (st.wc-30)*0.35 + (oil>0?11:oil<0?-7:0) - Math.max(0,st.rate-2.5)*2.5 - (st.inf<0.8?5:0))),
    BNK: Math.max(15, Math.round(48 + st.rate*9.2 + st.gdpGrowth*2.6 - Math.max(0,st.debtRatio-150)*0.48 - (st.inf<0.8?8:0))),
    TEC: Math.max(18, Math.round(62 + st.resLv*5.5 + st.techGap*0.85 + (st.sent-50)*0.55 + (st.prod-100)*0.45 - Math.max(0,realRate+0.4)*9.5 - Math.max(0,st.vol-30)*0.95 - (st.fx<135?5:0)))
  };
}

function buildRichStateSnapshot(st=S){
  const fis=calcFiscal(st);
  const sm=calcStructuralMetrics(st);
  const sVal=stockValue(st);
  const div=calcDividend(st);
  const relSummary=`対中:${st.relM[0][1]}, 対欧:${st.relM[0][2]}, 対中東:${st.relM[0][3]}, 対印:${st.relM[0][4]} / 中欧:${st.relM[1][2]}, 中印:${st.relM[1][4]}`;
  const trendOf=(id,lbl,u)=>{
    const arr=(st.series&&Array.isArray(st.series[id]))?st.series[id]:[];
    if(arr.length<2)return '';
    const sub=arr.slice(-3);
    return `${lbl}:${sub.join('→')}${u}`;
  };
  const recent3=[
    trendOf('inf','物価','%'),
    trendOf('gdpGrowth','成長','%'),
    trendOf('debtRatio','債務','%'),
    trendOf('fx','為替','円'),
    trendOf('tradeBal','貿易',''),
    trendOf('cred','信認',''),
    trendOf('happy','幸福','%'),
    trendOf('co2Cap','原単位','')
  ].filter(Boolean).join(' / ');
  const blinds=getBlindSpotIndicators(st);
  const blindTxt=blinds.length?blinds.map(x=>`${x.name}(${x.val}${x.trend?'・3T連続悪化':''})`).join('、'):'特段の未観測危険指標なし';
  const traceTxt=(st.eventTrace||[]).slice(-6).map(e=>`T${e.t}[${e.tag}]${e.detail}`).join(' / ') || '特記なし';
  return [
    `ターン:T${st.turn}/24(残${Math.max(0,24-st.turn)}T) / 残りAP:${st.ap} / 国庫:${mnt(st.tre)} / 現金:${mnt(st.cash)} / 株時価:${mnt(sVal)}(配当見込+${mnt(div)}) / 保有国債:${mnt(st.privateBondHoldings||0)}(利息見込+${mnt(calcBondInterest(st))})`,
    `財政収支:本業収支(PB)${signedMnt(fis.primaryNet)}・最終収支${signedMnt(fis.net)}(歳入${mnt(fis.totalRev)}=税${mnt(fis.taxRev)}+貿${mnt(fis.tradeRev)} / 本業コスト${mnt(fis.opExp)}=基礎${mnt(fis.baseExp)}+維持${mnt(fis.maintExp)} / 利払${mnt(fis.debtInt)})`,
    `4構造バランス: 実質金利${sm.realRate>=0?'+':''}${sm.realRate}%(${sm.finLabel}) / r-g:${sm.rMinusG>=0?'+':''}${sm.rMinusG}%(${sm.fisLabel}) / 実質賃金目安:${sm.realWage>=0?'+':''}${sm.realWage}%(${sm.qualLabel}) / 供給ギャップ:${sm.supplyGap>=0?'+':''}${sm.supplyGap}(供給力${sm.supplyCap} vs GDP${st.gdp}) / エネ自給耐性:${sm.eneResilience}(再エネ${st.renRatio}%) / 排出原単位:${sm.carbonIntensity}(CBAM警戒20+)`,
    `主要数値: 成長${st.gdpGrowth.toFixed(1)}% / 物価${st.inf.toFixed(1)}%(${st.infAnchored?'期待安定':'アンカー外れ'}) / 金利${st.rate.toFixed(2)}% / 為替¥${st.fx}(${sm.fxRisk}) / 債務${Math.round(st.debtRatio)}% / 信認${Math.round(st.cred)} / 貿易${st.tradeBal} / 期待${Math.round(st.sent)} / ボラ${Math.round(st.vol)} / 技術差${st.techGap}pt(自国${myTech(st)}/世界${worldAvgTech(st)}) / 生産性${Math.round(st.prod)} / ジニ${st.gini.toFixed(2)} / 世界CO2:${Math.round(st.wc)}/100 / 幸福${st.happy}%`,
    `設備・投資: 工場${st.fac}・再エネ${st.wind}・研究Lv${st.resLv}(次${mnt(resCost(st))})・教育Lv${st.eduLv.toFixed(1)}(次${mnt(eduCost(st))}) / 税率${st.taxRate}% / 外交(${relSummary})`,
    `直近3T推移: ${recent3||'データ蓄積中'}`,
    `プレイヤーの死角(3T以上未確認の危険/悪化指標): ${blindTxt}`,
    `直近主因ログ: ${traceTxt}`
  ].join('\n');
}

/* ===== 予測照合（事前登録→遅効ターンで答え合わせ） ===== */
function openPredPrompt(type,label,targetKey,targetName,lag){
  if(S.over)return;
  popK='pred';
  $('pm').classList.remove('memo-full');
  $('pt').textContent='🎯 予測の事前登録：'+label;
  const b=$('pb');b.replaceChildren();
  el('div','small',`${label}を実行しました。「${lag}ターン後の${targetName}」が今よりどう動くか予測しましょう。正解すると信認+1、ズレた場合は要因を照合できます。`,b).style.cssText='font-weight:800;color:#0f172a;margin-bottom:8px';
  const curVal=Number.isFinite(S[targetKey])?S[targetKey]:0;
  const row=el('div','pred-row','',b);
  [['up','▲ 上昇する'],['flat','→ ほぼ横ばい'],['down','▼ 低下する']].forEach(([dir,txt])=>{
    const bt=el('button','pred-btn',txt,row);
    bt.onclick=()=>{
      S.predQueue.push({due:S.turn+lag,label,key:targetKey,name:targetName,base:+curVal.toFixed(2),dir});
      $('pm').classList.remove('on');
      toast('予測を登録しました（'+lag+'T後に照合）');
      save();
    };
  });
  const skip=el('button','btn','スキップして続ける',b);
  skip.style.cssText='width:100%;margin-top:10px;font-size:12px;padding:8px';
  skip.onclick=()=>{$('pm').classList.remove('on')};
  $('pm').classList.add('on');
}

/* ===== ジャンル×システムタグ連動 ===== */
const GENRE_TAGS={
  eco:['金利','インフレ','為替','市場期待'],
  env:['CO₂','再エネ','ティッピングポイント','気候協定'],
  pol:['関税','貿易収支','外部ショック','外交関係'],
  sci:['生産性','研究投資','技術競争力'],
  his:['産業構造','副作用管理','規制'],
  psy:['市場センチメント','バイアス','幸福度'],
  soc:['格差','教育','雇用','税制'],
  geo:['資源','サプライチェーン','為替'],
  med:['労働生産性','社会保障','幸福度'],
  bio:['環境負荷','生態系','再エネ'],
  cul:['ソフトパワー','幸福度','観光輸出'],
  spc:['先端技術','衛星データ','研究投資']
};

/* ===== 因果関係マトリクス ===== */
const CAUSAL_MATRIX=[
  {from:'rate',to:'inf',w:82,lag:2,kind:'flow',note:'名目金利単体ではなく実質金利(金利−物価)で需要と物価の抑制力が決まる（2T遅効）'},
  {from:'rate',to:'fx',w:72,lag:0,kind:'flow',note:'内外金利差は即座に為替レートへ波及（過度な円高は輸出・税収を圧迫）'},
  {from:'rate',to:'gdpGrowth',w:62,lag:2,kind:'flow',note:'高い実質金利は借入・投資を抑え成長率を減速、TEC株にも強い逆風'},
  {from:'rate',to:'debtRatio',w:70,lag:1,kind:'stock',note:'金利が名目成長率(成長+物価)を上回る(r-g>0)と既存債務が複利で膨張'},
  {from:'inf',to:'happy',w:84,lag:1,kind:'flow',note:'実質賃金(成長+生産性補正−物価)がマイナスになると幸福度と格差が悪化'},
  {from:'inf',to:'sent',w:58,lag:0,kind:'flow',note:'高物価だけでなくデフレ(0.8%未満)も消費・投資家心理を冷やし停滞を招く'},
  {from:'fx',to:'tradeBal',w:68,lag:1,kind:'flow',note:'円安は輸出追い風だが、過度な円高(135円未満)は輸出と法人税収を大きく削る'},
  {from:'fx',to:'inf',w:62,lag:1,kind:'flow',note:'円安の輸入インフレ転嫁は再エネ比率が低いほど増幅される（エネルギー安保）'},
  {from:'tradeBal',to:'fx',w:45,lag:1,kind:'flow',note:'貿易赤字の定着は緩やかな構造的円安圧力となり、成長率も直接下押しする'},
  {from:'tradeBal',to:'gdpGrowth',w:55,lag:1,kind:'flow',note:'純輸出（貿易収支）の増減はGDP成長率と税収基盤へ直接フィードバックする'},
  {from:'sent',to:'gdpGrowth',w:64,lag:1,kind:'flow',note:'民間投資・消費の乗数。期待40未満では減税・利下げの成長押し上げ効率が減衰'},
  {from:'vol',to:'gdpGrowth',w:56,lag:1,kind:'flow',note:'高ボラティリティ(35以上)は過剰設備確率増・研究成功率低下・成長ブレーキを生む'},
  {from:'debtRatio',to:'rate',w:64,lag:2,kind:'stock',note:'債務膨張(145%超の2次悪化・160%超)は財政信認リスクから金利上昇圧力を生む'},
  {from:'techGap',to:'tradeBal',w:84,lag:1,kind:'stock',note:'他国より技術力が劣ると輸出競争力を失い貿易赤字が定着（企業競争）'},
  {from:'techGap',to:'gdpGrowth',w:76,lag:1,kind:'stock',note:'技術優位は高付加価値産業を生み成長率と実質賃金を押し上げる'},
  {from:'fac',to:'gdpGrowth',w:75,lag:1,kind:'stock',note:'供給能力の柱。工場不足下では供給制約インフレ・輸入増が起き、需要不足下では過剰設備化'},
  {from:'fac',to:'co2Total',w:85,lag:0,kind:'flow',note:'工場稼働は即座にCO₂排出と排出原単位を押し上げる'},
  {from:'wind',to:'renRatio',w:88,lag:1,kind:'stock',note:'再エネ設備の累積はエネルギー自給率を高め、原油高・円安インフレ耐性を強化'},
  {from:'renRatio',to:'tradeBal',w:66,lag:1,kind:'stock',note:'再エネ比率が低いほど毎ターンの資源輸入赤字と中東原油ショックの打撃が大きい'},
  {from:'co2Cap',to:'tradeBal',w:72,lag:1,kind:'flow',note:'GDPあたりCO₂排出原単位(20以上)は欧州CBAM規制で輸出ペナルティを招く'},
  {from:'co2Total',to:'wc',w:80,lag:3,kind:'stock',note:'累積CO₂は遅れて地球温暖化（ストック）を悪化させ臨界点70へ接近'},
  {from:'wc',to:'happy',w:62,lag:1,kind:'stock',note:'異常気象・環境悪化は生活基盤と幸福度を毀損'},
  {from:'resLv',to:'prod',w:84,lag:3,kind:'stock',note:'研究開発の蓄積は3T遅効で生産性・技術力を向上（ただし毎ターン運営維持費が発生）'},
  {from:'eduLv',to:'prod',w:74,lag:3,kind:'stock',note:'教育投資は3T遅効で生産性・技術力向上と格差是正に効く（毎ターン運営維持費が発生）'},
  {from:'eduLv',to:'gini',w:66,lag:3,kind:'stock',note:'教育機会の拡充は所得格差（ジニ係数）を緩和'},
  {from:'gini',to:'happy',w:70,lag:1,kind:'stock',note:'格差拡大(0.38超)は社会の分断と不満を招き幸福度を低下'},
  {from:'taxRate',to:'debtRatio',w:65,lag:1,kind:'flow',note:'増税は毎ターンの税収を増やし財政赤字・債務膨張を抑える'},
  {from:'taxRate',to:'happy',w:62,lag:0,kind:'flow',note:'増税は可処分所得を減らし幸福度を下げ、減税は幸福度を高める'},
  {from:'taxRate',to:'gdpGrowth',w:52,lag:1,kind:'flow',note:'減税は消費・投資を刺激するが、市場期待が冷えている(40未満)と効果が減衰'},
  {from:'tariff',to:'inf',w:52,lag:1,kind:'flow',note:'関税は輸入コスト増で物価を押し上げ、外交悪化と報復リスクを伴う'},
  {from:'cred',to:'rate',w:74,lag:0,kind:'stock',note:'信認低下(45未満)は国債リスクプレミアムと円安圧力を生み、改革反発も増幅'},
  {from:'debtRatio',to:'cred',w:70,lag:0,kind:'stock',note:'高債務(160%超)下での補助金・減税は財政規律喪失(トラス・ショック)として信認を毀損'}
];

/* ===== 指標メタデータ ===== */
const IND_META=[
  {id:'gdpGrowth',cat:'macro',name:'GDP成長率',unit:'%',g:'eco',desc:'実質成長ペース。名目成長(成長+物価)が金利を下回ると債務が膨張し、実質賃金も悪化。',fmt:v=>v.toFixed(1),hi:v=>v<0.5,ok:v=>v>=2.0},
  {id:'inf',cat:'macro',name:'インフレ率',unit:'%',g:'eco',desc:'物価上昇率。適正1.5〜2.6%。3.5%超×3Tでアンカー外れ、0.8%未満はデフレ罠(期待冷却・債務悪化)。',fmt:v=>v.toFixed(1),hi:v=>v>=3.5||v<0.8,ok:v=>v>=1.5&&v<=2.6},
  {id:'rate',cat:'macro',name:'政策金利',unit:'%',g:'eco',desc:'基準金利。単体ではなく実質金利(金利−物価)とr-g(金利−名目成長)で効き目と財政負荷が決まる。',fmt:v=>v.toFixed(2)},
  {id:'debtRatio',cat:'macro',name:'債務対GDP比',unit:'%',g:'pol',desc:'公的債務÷GDP。r>gで複利膨張、145%超で2次悪化、160%超で信認危機、220%以上でデフォルト。',fmt:v=>Math.round(v),hi:v=>v>=160,ok:v=>v<=110},
  {id:'cred',cat:'macro',name:'信認指数',unit:'/100',g:'pol',desc:'政策信頼度。2T以内の政策反転や高債務下拡張で急落。45未満で金利上昇・円安・改革反発増。',fmt:v=>Math.round(v),hi:v=>v<45,ok:v=>v>=75},
  {id:'fx',cat:'trade',name:'為替レート(¥/$)',unit:'円',g:'eco',desc:'1ドルの円価格。円安(160超)は輸入インフレ加速、過度な円高(135未満)は輸出・法人税収・AUT/TEC株を圧迫。',fmt:v=>Math.round(v),hi:v=>v>=165||v<135},
  {id:'tradeBal',cat:'trade',name:'貿易収支',unit:'$',g:'pol',desc:'輸出−輸入。GDP成長と為替へ直接フィードバック。供給不足・低再エネ・技術遅れ・CBAMで悪化。',fmt:v=>(v>=0?'+':'')+Math.round(v),hi:v=>v<-5,ok:v=>v>=5},
  {id:'vol',cat:'trade',name:'市場ボラティリティ',unit:'',g:'eco',desc:'市場の不確実性。35以上で工場の過剰設備確率増・研究成功率低下・成長ブレーキ・TEC株下落。',fmt:v=>Math.round(v),hi:v=>v>=35},
  {id:'sent',cat:'trade',name:'市場期待指数',unit:'',g:'psy',desc:'民間投資・消費の乗数。40未満では心理が冷え込み、減税・利下げの効果減衰と成長下押しが発生。',fmt:v=>Math.round(v),hi:v=>v<40,ok:v=>v>=60},
  {id:'co2Total',cat:'env',name:'CO₂総量',unit:'Mt',g:'env',desc:'毎ターンの国内排出量（フロー）。世界CO₂累積ストックの増加源。',fmt:v=>Math.round(v),hi:v=>v>=24},
  {id:'co2Cap',cat:'env',name:'CO₂排出原単位',unit:'Mt/GDP100',g:'env',desc:'GDP100あたりの炭素効率。20以上で欧州CBAM輸出ペナルティ対象。経済縮小で逃げず効率化が必要。',fmt:v=>v.toFixed(1),hi:v=>v>=20,ok:v=>v<=15},
  {id:'renRatio',cat:'env',name:'再エネ比率',unit:'%',g:'env',desc:'エネルギー自給・安保指標。低いほどエネ輸入赤字・円安インフレ転嫁・中東原油高ダメージが増幅。',fmt:v=>Math.round(v),hi:v=>v<25,ok:v=>v>=55},
  {id:'wc',cat:'env',name:'世界CO₂累積',unit:'/100',g:'env',desc:'地球全体の累積ストック。70超で気候ショック、95以上で気候崩壊ゲームオーバー。',fmt:v=>Math.round(v),hi:v=>v>=65},
  {id:'techGap',cat:'soc',name:'技術競争力(対世界差)',unit:'pt',g:'sci',desc:'自国技術力 − 世界平均。マイナスだと輸出・成長・雇用が悪化（研究・教育には毎ターン維持費あり）。',fmt:v=>(v>=0?'+':'')+Math.round(v),hi:v=>v<=-8,ok:v=>v>=8},
  {id:'prod',cat:'soc',name:'生産性指数',unit:'',g:'sci',desc:'産出効率。高いほど供給力・実質賃金・成長率↑＆施設・研究教育の維持費を圧縮。',fmt:v=>Math.round(v),ok:v=>v>=115},
  {id:'gini',cat:'soc',name:'格差(ジニ係数)',unit:'',g:'soc',desc:'0〜1の所得格差。実質賃金マイナスや技術劣後で拡大し、0.38超で幸福度を強く毀損。',fmt:v=>v.toFixed(2),hi:v=>v>=0.38,ok:v=>v<=0.32},
  {id:'eduLv',cat:'soc',name:'教育・人的資本',unit:'Lv',g:'soc',desc:'3T遅効で生産性・R&D成功率↑＆格差↓。ただし毎ターン運営維持費が発生するため財政余力と両立が必要。',fmt:v=>v.toFixed(1)},
  {id:'happy',cat:'soc',name:'国民幸福度',unit:'%',g:'psy',desc:'実質賃金・税負担・格差・環境の総合結果。20%以下で大規模反乱により崩壊。',fmt:v=>Math.round(v),hi:v=>v<=38,ok:v=>v>=72}
];

/* ===== 記事データ ===== */
const SEED=[];

const STOCK_INFO={
  AUT:{n:'自動車',hint:'円安・工場・黒字で上昇 / 円高(<135)・関税・高金利で下落 / 中配当'},
  SOL:{n:'再エネ',hint:'再エネ・原油高・CBAMで上昇 / 原油安・デフレ・高金利で下落 / 安定配当'},
  BNK:{n:'銀行',hint:'利上げ・高金利・拡大で上昇 / 利下げ・デフレ・高債務で下落 / 最高配当'},
  TEC:{n:'テック',hint:'低実質金利・高期待・技術優位で上昇 / 利上げ・高ボラ(35+)に極弱 / 極低配'}
};

const DEF=()=>({
  cash:80,k:{sci:0,his:0,eco:0,env:0,pol:0,psy:0,cul:0,geo:0,med:0,spc:0,soc:0,bio:0},
  done:0,streak:0,last:'',turn:1,tre:50,gdp:100,happy:70,
  wind:2,fac:1,wc:32,ap:INITIAL_AP,over:'',overType:'',lv:'b',
  resLv:1, eduLv:1, fx:150, inf:2.2, rate:1.5, taxRate:12, tariff:5,
  gdpGrowth:1.4, debtRatio:115, tradeBal:2, vol:18, sent:54,
  co2Total:20, co2LagBonus:0, co2Cap:20.0, renRatio:32, prod:100, gini:0.35, techGap:0, cred:70,
  polHist:{rateDir:'',rateTurn:-9,taxDir:'',taxTurn:-9}, injTurn:0, privateBondHoldings:0,
  cfCur:{op:0,inv:0,fin:0,startTre:50}, cfPrev:null,
  stratRewardTurn:0, rebRewardTurn:0, termDone:false,
  regime:'rand', predQueue:[], predLog:[], obs:{}, growthTempAdj:0, oilShock:0,
  hidden:genHidden(), infStreak:0, infCalmStreak:0, infAnchored:true, pricedInRate:0,
  stats:DEF_STATS(), hypoLog:[], habitCounts:DEF_HABITS(),
  eventTrace:[], postMortem:null,
  seen:[],arts:[],fail:0,hist:[],review:{artId:'',doneDate:'',extended:false},
  pendingTags:[],lagQueue:[],series:{},stratLog:[],
  st:{AUT:{n:'自動車',p:50,q:0},SOL:{n:'再エネ',p:40,q:0},BNK:{n:'銀行',p:60,q:0},TEC:{n:'テック',p:80,q:0}},
  relM:INIT_REL(),
  ai:[
    {money:140,gdp:95,co2:32,res:1,wind:1,fac:4,tech:102,techProg:40,lastAct:'製造業への補助金拡大と輸出攻勢を継続'},
    {money:125,gdp:75,co2:14,res:3,wind:4,fac:1,tech:106,techProg:55,lastAct:'炭素国境調整措置(CBAM)の厳格化を検討中'},
    {money:160,gdp:80,co2:20,res:1,wind:1,fac:3,tech:96,techProg:25,lastAct:'原油生産枠の調整で資源価格を主導'},
    {money:95,gdp:60,co2:16,res:2,wind:2,fac:2,tech:98,techProg:45,lastAct:'IT人材育成と多極的な貿易協定を推進'}
  ],
  geoLog:[],log:[],news:[],sel:0
});

let S,cur=null,pick=[],shufQs=[],popK='news',polTab=1,indCat='all',rbCat='boss';
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const num=(v,d,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
const gdate=t=>{const d=new Date(2027,t-1,1);return d.getFullYear()+'年'+(d.getMonth()+1)+'月'};
const mnt=n=>(n<0?'-$':'$')+Math.floor(Math.abs(n)).toLocaleString('en-US');
const lvl=g=>1+Math.floor((S.k[g]||0)/3);
const hasLens=g=>(S.k[g]||0)>=0.5;
const key=()=>{try{return(localStorage.getItem('dw_key')||'').trim()}catch(e){return''}};
let offlineModeMem=null;
function isOfflineMode(){
  if(offlineModeMem!==null)return offlineModeMem;
  try{offlineModeMem=localStorage.getItem('dw_offline_mode')==='1';}catch(e){offlineModeMem=false;}
  return offlineModeMem;
}
function syncQuizResultModeUI(){
  const cb=$('claim-btn');
  const off=isOfflineMode();
  if(cb){
    cb.textContent=off
      ?'報酬を受け取る（現金・知識レンズ／オフライン中AP無限）'
      :'報酬を受け取る（行動力+'+QUIZ_REWARD_AP+'・現金・知識レンズ）';
  }
  if(cur&&$('rs')&&$('rs').style.display!=='none'){
    const bn=$('bn');
    if(bn&&bn.lastElementChild&&bn.lastElementChild.tagName==='SPAN'){
      const n=shufQs.length,c=cur.c||0;
      bn.lastElementChild.textContent=off
        ?(c===n?'現金・知識レンズを獲得できます！（オフライン中AP無限）':'解説を読んで報酬を受け取ろう（オフライン中AP無限）')
        :(c===n?'行動力+'+QUIZ_REWARD_AP+'・現金・知識レンズを獲得できます！':'解説を読んで報酬を受け取ろう（行動力+'+QUIZ_REWARD_AP+'）');
    }
    renderFullPassageAndTrans();
  }
}
function setOfflineMode(flag){
  const v=!!flag;
  offlineModeMem=v;
  try{localStorage.setItem('dw_offline_mode',v?'1':'0');}catch(e){}
  if(v)mioSeq++;
  render();
  refill();
  syncQuizResultModeUI();
  if($('mio-full')&&$('mio-full').classList.contains('on')&&mioViewMode==='menu')renderMioMenu();
  toast(v?'✈️ オフラインモードに切替（AP無限・通信OFF）':'🌐 オンラインモードに切替（AP:'+S.ap+'・通信ON）');
}

/* ===== 技術競争力計算（自国 vs 世界平均：企業競争モデル） ===== */
function myTech(st=S){
  return Math.round(st.prod*0.65 + st.eduLv*14 + st.resLv*12 + 9);
}
function worldAvgTech(st=S){
  return Math.round(st.ai.reduce((s,a)=>s+(a.tech||100),0)/st.ai.length);
}
function relLabel(v){
  if(v>=4)return '同盟・緊密(+'+v+')';
  if(v>=1)return '友好(+'+v+')';
  if(v===0)return '中立(0)';
  if(v>=-2)return '摩擦('+v+')';
  return '対立・敵対('+v+')';
}
function setRel(a,b,delta){
  if(a===b)return;
  const nv=Math.max(-9,Math.min(9,(S.relM[a][b]||0)+delta));
  S.relM[a][b]=nv;S.relM[b][a]=nv;
}

/* ===== 保有株時価総額＆毎ターン配当計算 ===== */
function stockValue(st=S){
  return Object.values(st.st).reduce((sum,x)=>sum+x.p*x.q,0);
}
function calcDividend(st=S){
  let div=0;
  div+=st.st.AUT.q * Math.max(1, Math.round(st.st.AUT.p*(0.035 + Math.max(0,st.gdpGrowth)*0.008)));
  div+=st.st.SOL.q * Math.max(1, Math.round(st.st.SOL.p*(0.045 + st.renRatio*0.0005)));
  div+=st.st.BNK.q * Math.max(2, Math.round(st.st.BNK.p*(0.065 + st.rate*0.014)));
  div+=st.st.TEC.q * Math.max(0, Math.round(st.st.TEC.p*0.01));
  return div;
}

/* ===== 国債・キャッシュフロー共通ヘルパー ===== */
const signedMnt=n=>(n>0?'+':'')+mnt(n);
const bondDebtDelta=amt=>+(amt*0.5).toFixed(1);
function calcBondInterest(st=S){
  const hold=Math.max(0,Number.isFinite(st.privateBondHoldings)?st.privateBondHoldings:0);
  return Math.floor(hold*Math.max(0.4,st.rate)*0.012);
}
function ensureCF(st=S){
  if(!st.cfCur||typeof st.cfCur!=='object'){
    st.cfCur={op:0,inv:0,fin:0,startTre:Number.isFinite(st.tre)?st.tre:0};
  }
  for(const k of ['op','inv','fin']){
    if(!Number.isFinite(st.cfCur[k]))st.cfCur[k]=0;
  }
  if(!Number.isFinite(st.cfCur.startTre)){
    st.cfCur.startTre=(Number.isFinite(st.tre)?st.tre:0)-(st.cfCur.op+st.cfCur.inv+st.cfCur.fin);
  }
  return st.cfCur;
}
function addCF(kind,delta,st=S){
  if(!Number.isFinite(delta)||delta===0)return;
  const cf=ensureCF(st);
  if(kind==='op'||kind==='inv'||kind==='fin')cf[kind]=Math.round(cf[kind]+delta);
}

/* ===== 財政収支計算（2段P/L対応：本業収支＋国債利払い＝最終収支） ===== */
function calcFiscal(st=S){
  const strongYenTaxMod = st.fx < 135 ? Math.max(0.80, 1 - (135 - st.fx)*0.012) : 1;
  const taxRev=Math.round(st.gdp*(st.taxRate/100)*(1+Math.max(-0.35,st.gdpGrowth/22))*strongYenTaxMod);
  const tradeRev=Math.round(Math.max(-5,Math.min(7,st.tradeBal*0.28)));
  const totalRev=Math.max(1,taxRev+tradeRev);

  const baseExp=Math.round(8.5 + st.turn*0.38 + Math.max(0,st.inf-2.0)*1.6);
  const debtInt=Math.round((st.debtRatio/100)*Math.max(0.4,st.rate)*2.4);
  const maintExp=Math.round((st.fac*1.7 + st.wind*1.1 + st.resLv*1.4 + st.eduLv*1.2)*(100/Math.max(60,st.prod)));
  const opExp=baseExp+maintExp;
  const primaryNet=totalRev-opExp;
  const totalExp=opExp+debtInt;
  const net=primaryNet-debtInt;

  return {taxRev,tradeRev,totalRev,baseExp,debtInt,maintExp,opExp,primaryNet,totalExp,net};
}

function pushSeries(){
  if(!S.series)S.series={};
  IND_META.forEach(m=>{
    if(!Array.isArray(S.series[m.id]))S.series[m.id]=[];
    const v=Number.isFinite(S[m.id])?S[m.id]:0;
    S.series[m.id].push(+v.toFixed(2));
    if(S.series[m.id].length>30)S.series[m.id].shift();
  });
}
function recordTrace(tag, detail){
  if(!S)return;
  if(!Array.isArray(S.eventTrace))S.eventTrace=[];
  S.eventTrace.push({t:S.turn, tag:String(tag||'').slice(0,48), detail:String(detail||'').slice(0,150)});
  if(S.eventTrace.length>40)S.eventTrace.shift();
}
function snapCritical(){
  return {tre:S.tre, debtRatio:S.debtRatio, cred:S.cred, techGap:S.techGap, wc:S.wc, happy:S.happy};
}
function checkThresholdTraces(prev, netVal){
  if(!prev)return;
  if(S.tre<0 && (prev.tre>=0 || S.tre<=prev.tre-15)){
    recordTrace('国庫マイナス転落', '国庫 '+mnt(prev.tre)+'→'+mnt(S.tre)+(Number.isFinite(netVal)?'（収支'+(netVal>=0?'+':'')+mnt(netVal)+'）':''));
  }
  if(S.debtRatio>160 && (prev.debtRatio<=160 || S.debtRatio>=prev.debtRatio+15)){
    recordTrace('債務160%突破', '債務対GDP比 '+Math.round(prev.debtRatio)+'%→'+Math.round(S.debtRatio)+'%');
  }
  if(S.cred<45 && (prev.cred>=45 || S.cred<=prev.cred-10)){
    recordTrace('信認45未満転落', '信認指数 '+Math.round(prev.cred)+'→'+Math.round(S.cred));
  }
  if(S.techGap<=-10 && (prev.techGap>-10 || S.techGap<=prev.techGap-6)){
    recordTrace('技術差-10pt以下', '対世界技術差 '+prev.techGap+'pt→'+S.techGap+'pt');
  }
  if(S.wc>=70 && (prev.wc<70 || S.wc>=prev.wc+8)){
    recordTrace('世界CO₂ 70突破', '世界CO₂累積 '+Math.round(prev.wc)+'→'+Math.round(S.wc)+'/100');
  }
  if(S.happy<=35 && (prev.happy>35 || S.happy<=prev.happy-8)){
    recordTrace('幸福35%以下', '国民幸福度 '+prev.happy+'%→'+S.happy+'%');
  }
}

function load(){
  let r;try{r=JSON.parse(localStorage.getItem('dw11'))}catch(e){}
  const d=DEF();
  if(!r||typeof r!=='object'){
    applyRegime(d);
    return d;
  }
  for(const k of ['cash','done','streak','turn','tre','gdp','happy','wind','fac','wc','ap','fail','resLv','eduLv','fx','inf','rate','taxRate','tariff','gdpGrowth','debtRatio','tradeBal','vol','sent','co2Total','co2LagBonus','co2Cap','renRatio','prod','gini','techGap','cred','injTurn','stratRewardTurn','rebRewardTurn','growthTempAdj','oilShock']){
    d[k]=num(r[k],d[k],-1e6,1e9);
  }
  d.co2LagBonus=Number.isFinite(r.co2LagBonus)?num(r.co2LagBonus,0,-100,0):Math.max(-100,-Math.max(0,d.wind-2));
  d.co2Cap=+(d.co2Total/Math.max(0.4,d.gdp/100)).toFixed(1);
  for(const g in G)d.k[g]=num(r.k&&r.k[g],0,0,1e5);
  for(const s in d.st){const x=r.st&&r.st[s];if(x){d.st[s].p=num(x.p,d.st[s].p,5,1e6);d.st[s].q=num(x.q,0,0,1e6)}}
  if(Array.isArray(r.relM)&&r.relM.length===5&&r.relM.every(row=>Array.isArray(row)&&row.length===5)){
    d.relM=r.relM.map((row,i)=>row.map((v,j)=>i===j?0:num(v,d.relM[i][j],-9,9)));
  }
  d.ai.forEach((a,i)=>{const x=r.ai&&r.ai[i];if(x){
    a.money=num(x.money,a.money,-1e5,1e7);a.gdp=num(x.gdp,a.gdp,0,1e6);a.co2=num(x.co2,a.co2,0,1e6);
    a.res=num(x.res,a.res,0,10);a.wind=num(x.wind,a.wind,0,20);a.fac=num(x.fac,a.fac,0,20);
    a.tech=num(x.tech,a.tech,60,400);
    a.techProg=num(x.techProg,a.techProg,0,100);
    if(typeof x.lastAct==='string')a.lastAct=x.lastAct.slice(0,120);
  }});
  d.last=/^\d{4}-\d\d-\d\d$/.test(r.last)?r.last:'';
  d.over=typeof r.over==='string'?r.over.slice(0,140):'';
  d.overType=typeof r.overType==='string'?r.overType:'';
  d.lv=LV[r.lv]?r.lv:'b';d.sel=num(r.sel,0,0,4);
  d.seen=Array.isArray(r.seen)?r.seen.filter(x=>typeof x==='string').slice(-200):[];
  d.arts=(Array.isArray(r.arts)?r.arts:[]).map(valid).filter(Boolean).slice(-30);
  d.log=Array.isArray(r.log)?r.log.filter(x=>typeof x==='string').slice(0,25):[];
  d.geoLog=Array.isArray(r.geoLog)?r.geoLog.slice(0,30):[];
  d.news=Array.isArray(r.news)?r.news.filter(x=>x&&typeof x.t==='string'&&typeof x.b==='string').slice(0,40):[];
  d.hist=Array.isArray(r.hist)?r.hist.slice(0,20):[];
  if(r.review&&typeof r.review==='object'){
    d.review={
      artId:typeof r.review.artId==='string'?r.review.artId.slice(0,60):'',
      doneDate:/^\d{4}-\d\d-\d\d$/.test(r.review.doneDate)?r.review.doneDate:'',
      extended:!!r.review.extended
    };
  }
  d.pendingTags=Array.isArray(r.pendingTags)?r.pendingTags.slice(-10):[];
  d.lagQueue=Array.isArray(r.lagQueue)?r.lagQueue.slice(0,40):[];
  d.series=r.series&&typeof r.series==='object'?r.series:{};
  d.stratLog=Array.isArray(r.stratLog)?r.stratLog.slice(0,12):[];
  if(r.polHist&&typeof r.polHist==='object')d.polHist={
    rateDir:r.polHist.rateDir||'',rateTurn:num(r.polHist.rateTurn,-9,-99,1e6),
    taxDir:r.polHist.taxDir||'',taxTurn:num(r.polHist.taxTurn,-9,-99,1e6)
  };
  d.termDone=!!r.termDone;
  d.regime='rand';
  d.predQueue=Array.isArray(r.predQueue)?r.predQueue.slice(0,20):[];
  d.predLog=Array.isArray(r.predLog)?r.predLog.slice(0,25):[];
  d.obs=r.obs&&typeof r.obs==='object'?r.obs:{};
  if(r.hidden&&typeof r.hidden==='object'){
    d.hidden={
      rateInfEff:num(r.hidden.rateInfEff,d.hidden.rateInfEff,0.5,1.6),
      fxInfPass:num(r.hidden.fxInfPass,d.hidden.fxInfPass,0.5,1.6),
      credSens:num(r.hidden.credSens,d.hidden.credSens,0.5,1.6),
      rdSuccessBias:num(r.hidden.rdSuccessBias,d.hidden.rdSuccessBias,0.6,1.4)
    };
  }
  d.infStreak=num(r.infStreak,0,0,100);
  d.infCalmStreak=num(r.infCalmStreak,0,0,100);
  d.infAnchored=(typeof r.infAnchored==='boolean')?r.infAnchored:true;
  d.pricedInRate=num(r.pricedInRate,0,0,1);
  if(r.stats&&typeof r.stats==='object'){
    for(const k in d.stats)d.stats[k]=num(r.stats[k],0,0,1e5);
  }
  d.hypoLog=Array.isArray(r.hypoLog)?r.hypoLog.slice(0,25):[];
  if(r.habitCounts&&typeof r.habitCounts==='object'){
    for(const k in d.habitCounts)d.habitCounts[k]=num(r.habitCounts[k],0,0,1e5);
  }
  d.eventTrace=Array.isArray(r.eventTrace)?r.eventTrace.filter(x=>x&&typeof x.tag==='string'&&typeof x.detail==='string').slice(-40):[];
  d.postMortem=(r.postMortem&&typeof r.postMortem==='object'&&typeof r.postMortem.headline==='string')?r.postMortem:null;
  d.privateBondHoldings=num(r.privateBondHoldings,0,0,1e9);
  if(r.cfCur&&typeof r.cfCur==='object'){
    const op=num(r.cfCur.op,0,-1e9,1e9);
    const inv=num(r.cfCur.inv,0,-1e9,1e9);
    const fin=num(r.cfCur.fin,0,-1e9,1e9);
    const startTre=Number.isFinite(r.cfCur.startTre)?num(r.cfCur.startTre,d.tre-(op+inv+fin),-1e9,1e9):(d.tre-(op+inv+fin));
    d.cfCur={op,inv,fin,startTre};
  }else{
    d.cfCur={op:0,inv:0,fin:0,startTre:d.tre};
  }
  if(r.cfPrev&&typeof r.cfPrev==='object'){
    const op=num(r.cfPrev.op,0,-1e9,1e9);
    const inv=num(r.cfPrev.inv,0,-1e9,1e9);
    const fin=num(r.cfPrev.fin,0,-1e9,1e9);
    const startTre=num(r.cfPrev.startTre,0,-1e9,1e9);
    const endTre=num(r.cfPrev.endTre,startTre+op+inv+fin,-1e9,1e9);
    const turn=num(r.cfPrev.turn,Math.max(1,d.turn-1),1,1e6);
    d.cfPrev={turn,op,inv,fin,startTre,endTre};
  }else{
    d.cfPrev=null;
  }
  return d;
}
function save(){try{localStorage.setItem('dw11',JSON.stringify(S))}catch(e){}render()}
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',3000)}
const log=m=>{S.log.unshift('T'+S.turn+' '+m);S.log=S.log.slice(0,25)};
const news=(t,b,isGeo)=>{S.news.unshift({n:S.turn,t,b,geo:!!isGeo});S.news=S.news.slice(0,40)};
function tab(n){if(n!==1){ttsStop(false);closeDictPop();}[1,2,3].forEach(i=>{$('p'+i).classList.toggle('on',i===n);$('n'+i).classList.toggle('on',i===n)});if(n===2)drawMap();if(n===3)renderInd()}
function shuffle(arr){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/* ===== 画像・動画ストック管理（IndexedDB・Blob保存） ===== */
let mioMediaCache=[];
let lastMediaIdx=-1;
let activeVideoEl=null;
let activeObjUrls=[];
let thumbObjUrls=[];

function revokeActiveUrls(){
  activeObjUrls.forEach(u=>{try{URL.revokeObjectURL(u)}catch(e){}});
  activeObjUrls=[];
}
function stopActiveVideo(){
  if(activeVideoEl){
    try{activeVideoEl.pause();activeVideoEl.removeAttribute('src');activeVideoEl.load()}catch(e){}
    activeVideoEl=null;
  }
  revokeActiveUrls();
}

function openMediaDB(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('dw_media_db_v2',1);
    req.onupgradeneeded=e=>{
      const db=e.target.result;
      if(!db.objectStoreNames.contains('media'))db.createObjectStore('media',{keyPath:'id',autoIncrement:true});
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}

async function loadMioMediaFromDB(){
  try{
    const db=await openMediaDB();
    const tx=db.transaction('media','readonly');
    const store=tx.objectStore('media');
    mioMediaCache=await new Promise((res,rej)=>{
      const r=store.getAll();
      r.onsuccess=()=>res(r.result||[]);
      r.onerror=()=>rej(r.error);
    });
  }catch(e){
    mioMediaCache=[];
  }
  updateMioImgStatus();
}

function updateMioImgStatus(){
  const st=$('mio-img-st');
  const th=$('mio-thumbs');
  const imgCnt=mioMediaCache.filter(x=>x.kind==='image').length;
  const vidCnt=mioMediaCache.filter(x=>x.kind==='video').length;
  if(st)st.textContent=mioMediaCache.length
    ? `✅ ストック済み：計${mioMediaCache.length}件（画像${imgCnt} / 動画${vidCnt}）`
    : 'ストック 0件（バキ画面の上部はグレー背景になります）';
  if(th){
    thumbObjUrls.forEach(u=>{try{URL.revokeObjectURL(u)}catch(e){}});
    thumbObjUrls=[];
    th.replaceChildren();
    mioMediaCache.forEach(item=>{
      const wrap=el('div','stock-thumb','',th);
      if(item.kind==='video'){
        const url=URL.createObjectURL(item.blob);
        thumbObjUrls.push(url);
        const v=el('video','','',wrap);
        v.src=url;v.muted=true;v.playsInline=true;v.preload='metadata';
        el('span','vtag','動画',wrap);
      }else{
        const im=el('img','','',wrap);
        if(item.blob){
          const url=URL.createObjectURL(item.blob);
          thumbObjUrls.push(url);
          im.src=url;
        }else if(item.data){
          im.src=item.data;
        }
      }
    });
  }
}

function compressImageToBlob(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=e=>{
      const img=new Image();
      img.onload=()=>{
        const maxSide=1200;
        const sc=Math.max(img.width,img.height)>maxSide ? maxSide/Math.max(img.width,img.height) : 1;
        const cv=document.createElement('canvas');
        cv.width=Math.round(img.width*sc);
        cv.height=Math.round(img.height*sc);
        cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
        cv.toBlob(b=>b?resolve(b):reject(new Error('blob fail')),'image/jpeg',0.86);
      };
      img.onerror=reject;
      img.src=e.target.result;
    };
    reader.onerror=reject;
    reader.readAsDataURL(file);
  });
}

async function addMioMedia(input){
  const files=Array.from(input.files||[]);
  if(!files.length)return;
  let added=0;
  try{
    const db=await openMediaDB();
    for(const f of files){
      const isVid=(f.type||'').startsWith('video/');
      const blob=isVid ? f : await compressImageToBlob(f);
      await new Promise((res,rej)=>{
        const tx=db.transaction('media','readwrite');
        tx.objectStore('media').add({kind:isVid?'video':'image',mime:f.type||'application/octet-stream',blob,at:Date.now()});
        tx.oncomplete=res;
        tx.onerror=()=>rej(tx.error);
      });
      added++;
    }
    input.value='';
    await loadMioMediaFromDB();
    toast(added+'件の画像・動画をストックに追加しました！');
  }catch(e){
    input.value='';
    if(added>0){
      await loadMioMediaFromDB();
      toast('一部保存に失敗しました（'+added+'件保存済・形式と空き容量を確認してください）');
    }else{
      toast('保存に失敗しました（ファイル形式・空き容量を確認してください）');
    }
  }
}

async function clearMioMedia(){
  if(!mioMediaCache.length){toast('ストックは0件です');return}
  if(!confirm('ストックしている画像・動画（'+mioMediaCache.length+'件）をすべてクリアしますか？'))return;
  try{
    stopActiveVideo();
    const db=await openMediaDB();
    await new Promise((res,rej)=>{
      const tx=db.transaction('media','readwrite');
      tx.objectStore('media').clear();
      tx.oncomplete=res;
      tx.onerror=()=>rej(tx.error);
    });
    mioMediaCache=[];
    lastMediaIdx=-1;
    updateMioImgStatus();
    toast('ストックをすべてクリアしました');
  }catch(e){
    toast('クリアに失敗しました');
  }
}

/* ===== 継続投資コスト（Lv5以降も投資可・限界効用逓減） ===== */
function resCost(st=S){return Math.round(25 + Math.max(0, Math.floor(st.resLv - 3)) * 5)}
function eduCost(st=S){return Math.round(20 + Math.max(0, Math.floor(st.eduLv - 2.5)) * 4)}

/* ===== 国内向け国債の発行・償還（1ターン1回・発行上限$30・AP0） ===== */
function issueBond(amount){
  if(S.over)return;
  if(S.injTurn===S.turn){toast('国債操作（発行・償還）は1ターン1回までです');return}
  const cap=30;
  const req=amount==='max'?cap:Math.min(cap,Math.max(0,Math.floor(amount)));
  const amt=Math.min(Math.max(0,Math.floor(S.cash)),req);
  if(amt<=0){toast('国債を引き受ける民間現金がありません');return}
  const prevCrit=snapCritical();
  S.cash-=amt;
  S.tre+=amt;
  S.privateBondHoldings=Math.max(0,Math.floor(S.privateBondHoldings||0))+amt;
  S.injTurn=S.turn;
  addCF('fin',amt);
  const debtAdd=bondDebtDelta(amt);
  S.debtRatio=Math.min(260,+(S.debtRatio+debtAdd).toFixed(1));
  const credHit=S.debtRatio>=160?2:0;
  if(credHit>0)S.cred=Math.max(0,S.cred-credHit);
  recordTrace('国債発行(民間引受)','民間現金'+mnt(amt)+'で国債発行（債務比+'+debtAdd+'%・保有残高'+mnt(S.privateBondHoldings)+(credHit?'・高債務警戒で信認-'+credHit:'')+'）');
  log('📜国債発行（民間引受）：'+mnt(amt)+'（債務比+'+debtAdd+'%・保有国債'+mnt(S.privateBondHoldings)+(credHit?'・信認-'+credHit:'')+'）');
  toast('国債を '+mnt(amt)+' 発行（債務比+'+debtAdd+'%'+(credHit?'・高債務で信認-'+credHit:'')+'）');
  checkThresholdTraces(prevCrit);
  save();
}

function redeemBond(amount){
  if(S.over)return;
  if(S.injTurn===S.turn){toast('国債操作（発行・償還）は1ターン1回までです');return}
  const hold=Math.max(0,Math.floor(S.privateBondHoldings||0));
  if(hold<=0){toast('償還できる民間保有国債がありません');return}
  const availTre=Math.max(0,Math.floor(S.tre));
  if(availTre<=0){toast('国庫に償還余力がありません');return}
  const req=amount==='all'?hold:Math.min(hold,Math.max(0,Math.floor(amount)));
  const amt=Math.min(hold,availTre,req);
  if(amt<=0){toast('償還可能な金額がありません');return}
  S.tre-=amt;
  S.cash+=amt;
  S.privateBondHoldings=hold-amt;
  S.injTurn=S.turn;
  addCF('fin',-amt);
  const debtSub=bondDebtDelta(amt);
  S.debtRatio=Math.max(35,+(S.debtRatio-debtSub).toFixed(1));
  recordTrace('国債償還(返済)','国庫から'+mnt(amt)+'償還（債務比-'+debtSub+'%・残高'+mnt(S.privateBondHoldings)+'）');
  log('💵国債償還（返済）：'+mnt(amt)+'（債務比-'+debtSub+'%・保有国債'+mnt(S.privateBondHoldings)+'）');
  toast('国債を '+mnt(amt)+' 償還（債務比-'+debtSub+'%）');
  save();
}

function renderBondControls(parent){
  const bondDone=S.injTurn===S.turn;
  const hold=Math.max(0,Math.floor(S.privateBondHoldings||0));
  const availTre=Math.max(0,Math.floor(S.tre));
  const noCash=Math.floor(S.cash)<=0;
  const canRedeem=!bondDone && !S.over && hold>0 && availTre>0;

  const r1=el('div','row','',parent);r1.style.marginBottom='6px';
  const b1=el('button','btn btn-blu',bondDone?'✅ 今期操作済（1T1回）':'📜 国債$15発行',r1);
  b1.style.fontSize='12px';b1.disabled=bondDone||noCash||!!S.over;b1.onclick=()=>issueBond(15);
  const b2=el('button','btn btn-pur',bondDone?'✅ 今期操作済（1T1回）':'📜 国債$30発行',r1);
  b2.style.fontSize='12px';b2.disabled=bondDone||noCash||!!S.over;b2.onclick=()=>issueBond('max');

  const r2=el('div','row','',parent);r2.style.marginBottom='10px';
  const red15Amt=Math.min(15,hold,availTre);
  const redAllAmt=Math.min(hold,availTre);
  const rLbl1=bondDone?'✅ 今期操作済':(hold<=0?'💵 $15償還（残高なし）':(availTre<=0?'💵 $15償還（国庫不足）':'💵 $'+red15Amt+'償還'));
  const rLbl2=bondDone?'✅ 今期操作済':(hold<=0?'💵 全額償還（残高なし）':(availTre<=0?'💵 全額償還（国庫不足）':'💵 全額償還('+mnt(redAllAmt)+')'));
  const b3=el('button','btn btn-grn',rLbl1,r2);
  b3.style.fontSize='12px';b3.disabled=!canRedeem;b3.onclick=()=>redeemBond(15);
  const b4=el('button','btn btn-amb',rLbl2,r2);
  b4.style.fontSize='12px';b4.disabled=!canRedeem;b4.onclick=()=>redeemBond('all');
}

/* ===== ユーザーメモ帳（世界リセット非対象・独立保存 dw_memos） ===== */
let memoMemCache=null;
let memoSearchQ='';
function loadMemos(){
  try{
    const raw=localStorage.getItem('dw_memos');
    if(!raw)return Array.isArray(memoMemCache)?memoMemCache.slice():[];
    const arr=JSON.parse(raw);
    if(!Array.isArray(arr))return [];
    const clean=arr.filter(m=>m&&typeof m==='object').map(m=>({
      id:String(m.id||('m'+Date.now())),
      title:String(m.title||''),
      body:String(m.body||''),
      updatedAt:Number.isFinite(m.updatedAt)?m.updatedAt:0
    }));
    clean.sort((a,b)=>b.updatedAt-a.updatedAt);
    memoMemCache=clean;
    return clean;
  }catch(e){
    return Array.isArray(memoMemCache)?memoMemCache.slice():[];
  }
}
function saveMemos(list){
  const sorted=list.slice().sort((a,b)=>b.updatedAt-a.updatedAt);
  memoMemCache=sorted;
  try{
    localStorage.setItem('dw_memos',JSON.stringify(sorted));
    return true;
  }catch(e){
    toast('ブラウザ保存不可のため一時保存しました');
    return false;
  }
}
function fmtMemoTime(ts){
  if(!ts)return '';
  const d=new Date(ts);
  const p=n=>String(n).padStart(2,'0');
  return `${d.getFullYear()}/${p(d.getMonth()+1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function openMemos(keepSearch){
  if(!keepSearch)memoSearchQ='';
  popK='memo';
  $('pm').classList.remove('memo-full');
  $('pt').textContent='📝 メモ帳';
  const b=$('pb');b.replaceChildren();
  const sh=$('pm').querySelector('.sheet');
  if(sh)sh.scrollTop=0;

  const pad=el('div','memo-pad','',b);

  // 1番上：新規作成ボタン
  const newBtn=el('button','btn memo-new-btn','＋ 新規作成',pad);
  newBtn.type='button';
  newBtn.onclick=()=>openMemoEditor(null);

  // 2段目：検索バー＋検索ボタン（常時表示・ルールブック同様の正規化検索）
  const sWrap=el('div','memo-search-wrap','',pad);
  const sRow=el('div','memo-search-row','',sWrap);
  const sInp=el('input','memo-search-inp','',sRow);
  sInp.type='search';
  sInp.autocomplete='off';
  sInp.placeholder='メモを検索（タイトル・本文）';
  sInp.value=memoSearchQ;
  const sBtn=el('button','btn btn-amb rb-search-btn','🔍 検索',sRow);
  sBtn.type='button';
  const sClr=el('button','btn rb-search-btn','✕',sRow);
  sClr.type='button';
  sClr.style.display=memoSearchQ?'inline-block':'none';
  const sMeta=el('div','memo-search-meta','',sWrap);
  sMeta.style.display='none';

  // 3段目以降：メモのタイトル一覧（更新が新しい順）
  const listWrap=el('div','memo-list','',pad);

  const renderMemoList=()=>{
    listWrap.replaceChildren();
    const all=loadMemos();
    const q=String(memoSearchQ||'').trim();
    const terms=normRbQuery(q).split(/[\s　]+/).filter(Boolean);
    const items=terms.length
      ? all.filter(m=>{
          const hay=normRbQuery((m.title||'')+'\n'+(m.body||''));
          return terms.every(t=>hay.includes(t));
        })
      : all;

    if(terms.length){
      sMeta.style.display='block';
      sMeta.textContent=`「${q}」：${items.length}件ヒット（タイトル・本文対象）`;
    }else{
      sMeta.style.display='none';
    }

    if(!all.length){
      el('div','memo-empty','まだメモがありません。\n「＋ 新規作成」から自由に書き留めましょう。',listWrap);
      return;
    }
    if(!items.length){
      el('div','memo-empty',`「${q}」に一致するメモは見つかりませんでした。`,listWrap);
      return;
    }
    items.forEach(m=>{
      const row=el('button','memo-item','',listWrap);
      row.type='button';
      el('span','memo-item-title',(m.title||'').trim()||'（無題のメモ）',row);
      el('span','memo-item-arr','›',row);
      row.onclick=()=>openMemoEditor(m.id);
    });
  };

  const execSearch=()=>{
    memoSearchQ=sInp.value.trim();
    sClr.style.display=memoSearchQ?'inline-block':'none';
    renderMemoList();
  };
  sBtn.onclick=()=>{sInp.blur();execSearch()};
  sClr.onclick=()=>{sInp.value='';memoSearchQ='';sClr.style.display='none';renderMemoList()};
  sInp.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();sInp.blur();execSearch()}
  });
  sInp.addEventListener('search',()=>{
    if(!sInp.value.trim()){memoSearchQ='';sClr.style.display='none';renderMemoList();}
  });
  sInp.addEventListener('input',()=>{
    sClr.style.display=sInp.value?'inline-block':'none';
    if(!sInp.value.trim()){memoSearchQ='';renderMemoList();}
  });

  renderMemoList();
  $('pm').classList.add('on');
}
function openMemoEditor(memoId){
  popK='memo';
  $('pm').classList.add('memo-full');
  const all=loadMemos();
  const target=memoId?all.find(m=>m.id===memoId):null;
  const isNew=!target;
  const origTitle=target?target.title:'';
  const origBody=target?target.body:'';

  $('pt').textContent=isNew?'📝 新規メモ作成':'📝 メモ閲覧・編集';
  const b=$('pb');b.replaceChildren();
  const sh=$('pm').querySelector('.sheet');
  if(sh)sh.scrollTop=0;

  const pad=el('div','memo-pad','',b);
  if(!isNew&&target.updatedAt){
    const meta=el('div','memo-ed-meta','',pad);
    el('span','','最終更新：'+fmtMemoTime(target.updatedAt),meta);
  }

  el('label','memo-ed-lbl','タイトル',pad);
  const tInp=el('input','memo-ed-title','',pad);
  tInp.type='text';
  tInp.autocomplete='off';
  tInp.placeholder='タイトルを入力';
  tInp.value=origTitle;

  el('label','memo-ed-lbl','内容',pad);
  const bTa=el('textarea','memo-ed-body','',pad);
  bTa.placeholder='内容を自由に記入...';
  bTa.value=origBody;

  const r1=el('div','row','',pad);
  r1.style.marginTop='10px';
  const saveBtn=el('button','btn btn-grn','💾 保存する',r1);
  saveBtn.type='button';
  saveBtn.onclick=()=>{
    const tVal=tInp.value.trim();
    const bVal=bTa.value;
    if(!tVal&&!bVal.trim()){
      toast('タイトルまたは内容を入力してください');
      return;
    }
    const list=loadMemos();
    const now=Date.now();
    const finalTitle=tVal||'（無題のメモ）';
    if(isNew){
      list.unshift({
        id:'m'+now+'_'+Math.random().toString(36).slice(2,6),
        title:finalTitle,
        body:bVal,
        updatedAt:now
      });
    }else{
      const idx=list.findIndex(m=>m.id===target.id);
      if(idx>=0){
        list[idx]={...list[idx],title:finalTitle,body:bVal,updatedAt:now};
      }else{
        list.unshift({id:target.id,title:finalTitle,body:bVal,updatedAt:now});
      }
    }
    saveMemos(list);
    toast(isNew?'メモを保存しました':'メモを更新しました');
    openMemos(true);
  };

  if(!isNew){
    const delBtn=el('button','btn btn-red','🗑 このメモを削除',r1);
    delBtn.type='button';
    delBtn.onclick=()=>{
      const disp=(target.title||'').trim()||'（無題のメモ）';
      if(!confirm('「'+disp+'」を削除しますか？'))return;
      const list=loadMemos().filter(m=>m.id!==target.id);
      saveMemos(list);
      toast('メモを削除しました');
      openMemos(true);
    };
  }

  const backBtn=el('button','btn','← 一覧に戻る',pad);
  backBtn.type='button';
  backBtn.style.cssText='width:100%;margin-top:8px';
  backBtn.onclick=()=>{
    const dirty=(tInp.value!==origTitle||bTa.value!==origBody);
    if(dirty&&!confirm('保存していない変更があります。一覧に戻りますか？'))return;
    openMemos(true);
  };

  $('pm').classList.add('on');
}


/* ===== 中期国家計画（24ターン＝2年間）総合経営評価レポート ===== */
function calcTermKPI(){
  const s1=Math.min(20, Math.max(0, Math.round((S.gdp-85)*0.16 + Math.max(0,S.gdpGrowth)*2.8 + Math.max(0,S.prod-95)*0.22)));
  const s2=Math.min(20, Math.max(0, Math.round(10 + S.techGap*0.75)));
  const s3=Math.min(20, Math.max(0, Math.round((200 - Math.min(200,S.debtRatio))*0.10 + S.cred*0.12)));
  const s4=Math.min(20, Math.max(0, Math.round((85 - Math.min(85,S.wc))*0.18 + S.renRatio*0.16)));
  const s5=Math.min(20, Math.max(0, Math.round(S.happy*0.18 + Math.max(0,(0.45-S.gini)*75))));
  const total=s1+s2+s3+s4+s5;
  const rank=total>=85?'S':total>=72?'A':total>=58?'B':total>=44?'C':'D';
  return {
    total,rank,
    items:[
      {name:'1. 実質成長力',sc:s1,val:`GDP ${S.gdp} / 成長率 ${S.gdpGrowth.toFixed(1)}% / 生産性 ${Math.round(S.prod)}`,
       note:s1>=15?'高い生産性と持続的な成長基盤を確立しました。':'成長投資と生産性向上のバランスに改善余地があります。'},
      {name:'2. 技術競争力',sc:s2,val:`対世界技術差 ${S.techGap>=0?'+':''}${S.techGap}pt（自国${myTech()} / 世界${worldAvgTech()}）`,
       note:s2>=15?'継続的なR&D・教育投資により国際競争力をリードしています。':'他国の技術進歩に対し継続投資が不足気味です。'},
      {name:'3. 財政健全性・信認',sc:s3,val:`債務対GDP比 ${Math.round(S.debtRatio)}% / 信認指数 ${Math.round(S.cred)}/100`,
       note:s3>=15?'一貫した政策運営と財政規律で市場の信認を維持しました。':'債務膨張または政策のブレによる信認低下が課題です。'},
      {name:'4. 持続可能性（環境）',sc:s4,val:`世界CO₂累積 ${Math.round(S.wc)}/100 / 再エネ比率 ${Math.round(S.renRatio)}%`,
       note:s4>=15?'脱炭素と成長を両立し、気候リスクとCBAMを抑制しました。':'累積CO₂の上昇抑制と再エネ比率の引き上げが必要です。'},
      {name:'5. 社会安定',sc:s5,val:`国民幸福度 ${S.happy}% / ジニ係数 ${S.gini.toFixed(2)}`,
       note:s5>=15?'物価安定と格差是正により安定した社会基盤を築きました。':'生活負担・格差への目配りを強める必要があります。'}
    ]
  };
}

function renderHabitSummary(parent){
  const hc=S.habitCounts||DEF_HABITS();
  const entries=Object.entries(hc).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  const st=S.stats||DEF_STATS();
  const rate=st.rebTotal?Math.round(st.rebPass/st.rebTotal*100):0;
  el('div','small',st.rebTotal
    ? `反論モード監査：合格 ${st.rebPass} / ${st.rebTotal}回（合格率 ${rate}%）`
    : (entries.length
        ? '今周回の反論モード監査はまだ0回です（以下は過去周回を含む累計の思考の癖）。'
        : 'まだ反論モードの監査記録がありません。バキ画面の「🧐 反論」で4枠提出＋追撃テストに挑戦しよう。'),parent).style.cssText='font-weight:900;color:#0f172a;margin-bottom:6px';
  if(!entries.length){
    if(st.rebTotal)el('div','small','✅ 目立った論理の偏りは検出されていません。高い整合性を維持しています。',parent);
    return;
  }
  const maxV=entries[0][1]||1;
  entries.slice(0,4).forEach(([k,v])=>{
    const meta=HABIT_META[k]||{n:k,tip:''};
    const row=el('div','habit-row','',parent);
    const hd=el('div','habit-hd','',row);
    el('span','',meta.n,hd);
    el('span','',v+'回指摘',hd);
    const bar=el('div','habit-bar','',row);
    const fl=el('i','','',bar);
    fl.style.width=Math.round((v/maxV)*100)+'%';
  });
  const topMeta=HABIT_META[entries[0][0]];
  if(topMeta){
    el('div','small','💡 最優先の改善ポイント：'+topMeta.tip,parent).style.cssText='margin-top:6px;color:#b91c1c;font-weight:800';
  }
}

function renderRevealBox(parent){
  const h=S.hidden||genHidden();
  const st=S.stats||DEF_STATS();
  const lbl=(v,lo,hi)=>v<=lo?'弱め・鈍感':v>=hi?'強め・過敏':'標準域';
  const box=el('div','reveal-box','',parent);
  el('h3','','🔓 この周回の隠れ構造パラメータ（種明かし）',box);
  const g=el('div','reveal-grid','',box);
  [
    ['金利の物価抑制効力','x'+h.rateInfEff.toFixed(2),lbl(h.rateInfEff,0.85,1.15)],
    ['円安の輸入物価転嫁','x'+h.fxInfPass.toFixed(2),lbl(h.fxInfPass,0.88,1.18)],
    ['市場の信認過敏度','x'+h.credSens.toFixed(2),lbl(h.credSens,0.88,1.18)],
    ['R&D・教育の成功土壌','x'+h.rdSuccessBias.toFixed(2),lbl(h.rdSuccessBias,0.93,1.07)]
  ].forEach(([name,val,desc])=>{
    const it=el('div','reveal-item','',g);
    el('small','',name,it);
    el('b','',val,it);
    el('small','',desc,it);
  });
  el('div','small',`非線形・不確実性イベント実績：過剰設備 ${st.overcap}回 ／ R&Dブレイクスルー ${st.rdBreak}回 ／ 研究難航 ${st.rdDelay}回 ／ インフレ・アンカー外れ ${st.unanchorCnt}回`,box).style.cssText='font-weight:800;color:#334155;margin-top:4px';

  const hbox=el('div','reveal-box','',parent);
  el('h3','','🧠 あなたの思考の癖レポート',hbox);
  renderHabitSummary(hbox);
}

function openTermReport(){
  popK='term';
  $('pm').classList.remove('memo-full');
  const kpi=calcTermKPI();
  $('pt').textContent='🏆 中期国家計画（24ターン）経営評価＆種明かし';
  const b=$('pb');b.replaceChildren();
  const ban=el('div','ban '+(kpi.total>=72?'g':kpi.total>=58?'m':'b'),'',b);
  el('b','',`総合ランク：${kpi.rank}（${kpi.total} / 100点）`,ban);
  el('span','',kpi.rank==='S'?'極めて卓越した国家経営・戦略遂行力です！':kpi.rank==='A'?'高い水準で成長・財政・信認を両立しました。':kpi.rank==='B'?'安定した運営です。弱点KPIの補強で上位を目指せます。':'構造課題が残っています。各KPIと種明かしを確認してください。',ban);

  kpi.items.forEach(it=>{
    const box=el('div','kpi-box','',b);
    const hd=el('div','kpi-hd','',box);
    el('span','',it.name,hd);
    el('span','',`${it.sc} / 20点`,hd);
    el('div','small',it.val,box).style.fontWeight='800';
    const bar=el('div','kpi-bar','',box);
    const fl=el('i','','',bar);
    fl.style.width=(it.sc/20*100)+'%';
    fl.style.background=it.sc>=15?'#10b981':it.sc>=10?'#f59e0b':'#ef4444';
    el('div','kpi-note',it.note,box);
  });

  renderRevealBox(b);
  renderPostMortemBlock(b,'term');

  const row=el('div','row','',b);row.style.marginTop='10px';
  const b1=el('button','btn btn-blu','▶ エンドレスで継続プレイ',row);
  b1.onclick=()=>{$('pm').classList.remove('on');toast('25ターン以降のエンドレスモードへ移行しました！')};
  const b2=el('button','btn btn-red','🔄 リセットして再挑戦',row);
  b2.onclick=()=>{$('pm').classList.remove('on');resetW(false)};
  $('pm').classList.add('on');
}

/* ===== 学習ロジック ===== */
function isEnglishPassage(title, body){
  const jpMatches = (String(title||'').match(/[\u3040-\u30ff\u4e00-\u9fff]/g)||[]).length
                  + (String(body||'').match(/[\u3040-\u30ff\u4e00-\u9fff]/g)||[]).length;
  const enWords = (String(body||'').match(/[A-Za-z]{2,}/g)||[]).length;
  return enWords >= 40 && jpMatches <= 5;
}
async function fetchGeminiWithTimeout(url, bodyObj, apiKey, timeoutMs=20000, retry503WindowMs=10000, isCancelled=null){
  const startedAt = Date.now();
  let attempt = 0;
  while(true){
    attempt++;
    const ctrl = new AbortController();
    let abortedByCancel = false;
    const timer = setTimeout(()=>ctrl.abort(), timeoutMs);
    const cancelPoll = typeof isCancelled==='function' ? setInterval(()=>{
      if(isCancelled()){abortedByCancel=true;ctrl.abort();}
    }, 150) : null;
    try{
      if(typeof isCancelled==='function' && isCancelled()){
        const ce = new Error('cancelled');
        ce.cancelled = true;
        throw ce;
      }
      const r = await fetch(url, {
        method:'POST',
        headers:{'Content-Type':'application/json','x-goog-api-key':apiKey},
        body:JSON.stringify(bodyObj),
        signal:ctrl.signal
      });
      if(!r.ok){
        const errTxt = await r.text().catch(()=>'');
        const err = new Error('HTTP '+r.status+' '+errTxt.slice(0,120));
        err.raw = errTxt.slice(0,500);
        err.status = r.status;
        const cancelled = abortedByCancel || (typeof isCancelled==='function' && isCancelled());
        if(!cancelled && r.status === 503 && retry503WindowMs > 0){
          const remain = retry503WindowMs - (Date.now() - startedAt);
          if(remain > 400){
            const waitMs = Math.min(remain, Math.min(2500, 1200 + attempt * 400));
            toast('サーバー混雑(503)のため再試行中…（残り約'+Math.ceil(remain/1000)+'秒）');
            await new Promise(res=>{
              const w = setTimeout(res, waitMs);
              ctrl.signal.addEventListener('abort', ()=>{clearTimeout(w);res();}, {once:true});
            });
            if(abortedByCancel || ctrl.signal.aborted || (typeof isCancelled==='function' && isCancelled())){if(ctrl.signal.aborted && !abortedByCancel){const ae=new Error('timeout');ae.name='AbortError';throw ae;}throw err;}
            continue;
          }
        }
        throw err;
      }
      return await r.json();
    }catch(e){
      if(abortedByCancel && e && typeof e==='object')e.cancelled = true;
      throw e;
    }finally{
      clearTimeout(timer);
      if(cancelPoll)clearInterval(cancelPoll);
    }
  }
}
/* ===== 負荷別Geminiモデル設定・自動フォールバック共通呼び出し ===== */
const DEFAULT_GEMINI_MODEL='gemini-3.5-flash-lite';
function sanitizeModelId(v){
  return String(v||'').trim().replace(/^models\//,'').replace(/[^A-Za-z0-9._-]/g,'');
}
let modelCfgMem=null;
let modelCfgMemOnly=false;
function getModelCfg(){
  let high=DEFAULT_GEMINI_MODEL, low=DEFAULT_GEMINI_MODEL, engTier='low', catalog=[];
  if(modelCfgMemOnly && modelCfgMem){
    return {high:modelCfgMem.high, low:modelCfgMem.low, engTier:modelCfgMem.engTier, catalog:modelCfgMem.catalog.slice()};
  }
  try{
    high=sanitizeModelId(localStorage.getItem('dw_model_high'))||DEFAULT_GEMINI_MODEL;
    low=sanitizeModelId(localStorage.getItem('dw_model_low'))||DEFAULT_GEMINI_MODEL;
    engTier=localStorage.getItem('dw_eng_tier')==='high'?'high':'low';
    const c=JSON.parse(localStorage.getItem('dw_model_catalog')||'[]');
    if(Array.isArray(c))catalog=c.map(sanitizeModelId).filter(Boolean);
  }catch(e){
    if(modelCfgMem){
      return {high:modelCfgMem.high, low:modelCfgMem.low, engTier:modelCfgMem.engTier, catalog:modelCfgMem.catalog.slice()};
    }
  }
  return {high, low, engTier, catalog};
}
function saveModelCfg(patch){
  const curCfg=getModelCfg();
  for(const k of ['high','low']){
    if(k in patch){
      const raw=String(patch[k]||'').trim().replace(/^models\//,'');
      if(!raw || /[^A-Za-z0-9._-]/.test(raw)){
        syncModelConfigUI(true);
        toast('モデル名は半角英数字・ハイフン・ドット等で入力してください');
        return false;
      }
    }
  }
  const next={...curCfg, ...patch};
  const h=sanitizeModelId(next.high)||DEFAULT_GEMINI_MODEL;
  const l=sanitizeModelId(next.low)||DEFAULT_GEMINI_MODEL;
  const et=next.engTier==='high'?'high':'low';
  const cat=Array.isArray(next.catalog)?next.catalog.map(sanitizeModelId).filter(Boolean):curCfg.catalog;
  modelCfgMem={high:h, low:l, engTier:et, catalog:cat};
  let stored=false;
  try{
    localStorage.setItem('dw_model_high', h);
    localStorage.setItem('dw_model_low', l);
    localStorage.setItem('dw_eng_tier', et);
    if(Array.isArray(patch.catalog)||modelCfgMemOnly)localStorage.setItem('dw_model_catalog', JSON.stringify(cat));
    stored=true;
    modelCfgMemOnly=false;
  }catch(e){
    modelCfgMemOnly=true;
  }
  syncModelConfigUI(true);
  if($('mio-full')&&$('mio-full').classList.contains('on')&&mioViewMode==='menu')renderMioMenu();
  if('high' in patch||'low' in patch||'engTier' in patch){
    toast(stored?'モデル設定を保存しました':'モデル設定を一時適用しました（ブラウザ保存不可）');
  }
  return stored;
}
function onModelSelectChange(which, val){
  if(!val)return;
  if(which==='high')saveModelCfg({high:val});
  else saveModelCfg({low:val});
}
function syncModelConfigUI(forceInputs){
  const cfg=getModelCfg();
  const list=Array.from(new Set([DEFAULT_GEMINI_MODEL, cfg.high, cfg.low].concat(cfg.catalog))).filter(Boolean);
  const sig=list.join('\n');
  const fillSel=(selId, inpId, curVal)=>{
    const sel=$(selId), inp=$(inpId);
    if(sel){
      if(sel.dataset.optSig!==sig){
        sel.replaceChildren();
        list.forEach(m=>{
          const o=document.createElement('option');
          o.value=m; o.textContent=m;
          if(m===curVal)o.selected=true;
          sel.append(o);
        });
        sel.dataset.optSig=sig;
      }else if(sel.value!==curVal){
        sel.value=curVal;
      }
    }
    if(inp && (forceInputs || document.activeElement!==inp))inp.value=curVal;
  };
  fillSel('sel-m-high','inp-m-high',cfg.high);
  fillSel('sel-m-low','inp-m-low',cfg.low);
  const bL=$('eng-tier-low'), bH=$('eng-tier-high');
  if(bL)bL.classList.toggle('on', cfg.engTier!=='high');
  if(bH)bH.classList.toggle('on', cfg.engTier==='high');
  const st=$('model-cat-st');
  if(st){
    st.textContent=cfg.catalog.length
      ? ('✅ 取得済みモデル：'+cfg.catalog.length+'件（高負荷:'+cfg.high+' / 低負荷:'+cfg.low+'）')
      : ('現在：高負荷='+cfg.high+' / 低負荷='+cfg.low+'（上のボタンで一覧を取得できます）');
  }
}
async function fetchAvailableModels(){
  if(isOfflineMode()){toast('オフラインモード中です。設定からオンラインに切り替えてください');return}
  const k=key();
  if(!k){toast('先にGemini APIキーを保存してください');return}
  const btn=$('btn-fetch-models'), st=$('model-cat-st');
  if(btn)btn.disabled=true;
  if(st)st.textContent='⏳ 利用可能なモデル一覧を取得中…';
  try{
    const ctrl=new AbortController();
    let abortedByOffline=false;
    const tm=setTimeout(()=>ctrl.abort(), 15000);
    const offPoll=setInterval(()=>{if(isOfflineMode()){abortedByOffline=true;ctrl.abort();}}, 150);
    let rawModels=[], pageToken='';
    try{
      for(let p=0;p<5;p++){
        if(isOfflineMode()){abortedByOffline=true;break;}
        const u='https://generativelanguage.googleapis.com/v1beta/models?pageSize=100'+(pageToken?'&pageToken='+encodeURIComponent(pageToken):'');
        const r=await fetch(u,{
          method:'GET',
          headers:{'x-goog-api-key':k},
          signal:ctrl.signal
        });
        if(!r.ok)throw new Error('HTTP '+r.status);
        const j=await r.json();
        if(Array.isArray(j.models))rawModels.push(...j.models);
        pageToken=typeof j.nextPageToken==='string'?j.nextPageToken:'';
        if(!pageToken)break;
      }
    }finally{clearTimeout(tm);clearInterval(offPoll);}
    if(abortedByOffline||isOfflineMode()){syncModelConfigUI();return;}
    const models=Array.from(new Set(rawModels
      .filter(m=>Array.isArray(m.supportedGenerationMethods)&&m.supportedGenerationMethods.includes('generateContent'))
      .map(m=>sanitizeModelId(m.name))
      .filter(Boolean)));
    if(!models.length)throw new Error('利用可能なモデルが見つかりませんでした');
    models.sort((a,b)=>{
      const ag=/^gemini-/i.test(a)?0:1, bg=/^gemini-/i.test(b)?0:1;
      if(ag!==bg)return ag-bg;
      return b.localeCompare(a);
    });
    const stored=saveModelCfg({catalog:models});
    toast(stored?(models.length+'件のモデルを取得しました！'):(models.length+'件のモデルを取得しました（保存不可のため今回のみ有効）'));
  }catch(e){
    if(isOfflineMode()){syncModelConfigUI();return;}
    const msg=e&&e.name==='AbortError'?'タイムアウト':(e&&e.message?e.message:'取得失敗');
    if(st)st.textContent='モデル一覧の取得に失敗しました（'+msg+'）';
    toast('モデル一覧取得失敗：'+msg);
  }finally{
    if(btn)btn.disabled=false;
  }
}
async function callGeminiByTier({tier='low', bodyObj, apiKey, timeoutMs=25000, retry503WindowMs=10000, isCancelled=null}){
  if(isOfflineMode())throw new Error('オフラインモード中');
  const effCancelled=()=>isOfflineMode()||(typeof isCancelled==='function'&&isCancelled());
  const cfg=getModelCfg();
  const primary=(tier==='high')?cfg.high:cfg.low;
  const canFallback=(tier==='high' && cfg.high!==cfg.low);
  const targets=canFallback?[primary, cfg.low]:[primary];
  let lastErr=null;
  for(let idx=0; idx<targets.length; idx++){
    const model=targets[idx];
    const isFallbackStep=(idx>0);
    const url='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent';
    const useTimeout=(!isFallbackStep && tier==='high')
      ? Math.max(timeoutMs, 45000)
      : (isFallbackStep ? Math.min(timeoutMs, 25000) : timeoutMs);
    const useRetry=(!isFallbackStep && canFallback)
      ? 0
      : (isFallbackStep ? (lastErr && lastErr.name==='AbortError' ? 0 : Math.min(retry503WindowMs, 5000)) : retry503WindowMs);
    try{
      const data=await fetchGeminiWithTimeout(url, bodyObj, apiKey, useTimeout, useRetry, effCancelled);
      if(isOfflineMode())throw new Error('オフラインモード中');
      return {data, model, fallback:isFallbackStep};
    }catch(e){
      if(e && e.name==='AbortError')e.timeoutSec=Math.round(useTimeout/1000);
      const cancelled=effCancelled();
      const isKeyErr=e && [400,403].includes(e.status) && /API[_ ]?KEY/i.test((e.raw||e.message)||'');
      const canEscape=!cancelled && !isFallbackStep && canFallback && !isKeyErr && (e&&([400,403,404,429,500,502,503,504].includes(e.status)||e.name==='AbortError'));
      if(canEscape){
        lastErr=e;
        toast('高負荷('+model+')が制限/非対応のため低負荷('+cfg.low+')へ自動切替');
        continue;
      }
      throw e;
    }
  }
}
/* ===== 堅牢なGemini JSON抽出・パーサー（フェンス除去・{}抽出・制御文字修復） ===== */
function extractJSON(text){
  if(typeof text!=='string')return null;
  let tx=text.replace(/```(?:json)?/gi,'').replace(/```/g,'').trim();
  const st=tx.indexOf('{'), ed=tx.lastIndexOf('}');
  if(st<0||ed<st)return null;
  tx=tx.slice(st,ed+1);
  try{return JSON.parse(tx)}catch(_){}
  let out='', inStr=false, esc=false;
  for(let i=0;i<tx.length;i++){
    const ch=tx[i];
    const code=tx.charCodeAt(i);
    if(esc){out+=ch;esc=false;continue}
    if(inStr){
      if(ch==='\\'){out+=ch;esc=true;continue}
      if(ch==='"'){inStr=false;out+=ch;continue}
      if(ch==='\r'){
        if(tx[i+1]==='\n')i++;
        out+='\\n';continue;
      }
      if(ch==='\n'){out+='\\n';continue}
      if(code<0x20){out+=' ';continue}
      out+=ch;
      continue;
    }
    if(ch==='"'){inStr=true;out+=ch;continue}
    if(ch===','){
      let j=i+1;
      while(j<tx.length && (tx[j]===' '||tx[j]==='\t'||tx[j]==='\n'||tx[j]==='\r'))j++;
      if(tx[j]==='}' || tx[j]===']')continue;
    }
    if(code<0x20 && ch!=='\t' && ch!=='\n' && ch!=='\r'){out+=' ';continue}
    out+=ch;
  }
  try{return JSON.parse(out)}catch(e){return null}
}
function parseGeminiJson(raw){return extractJSON(raw)}

/* ===== リセット時保持キーの一元化（高2：保守コスト削減） ===== */
const PRESERVED_ON_RESET=new Set(['k','done','streak','last','lv','seen','arts','hist','fail','habitCounts','review']);

function valid(a, opts){
  if(!a||typeof a!=='object')return null;
  const s=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
  const requireEnQs=!!(opts && typeof opts==='object' && opts.enQs);
  const isEnQuiz=str=>/[A-Za-z]{2,}/.test(str) && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(str);
  const isEnOpt=str=>/[A-Za-z0-9]/.test(str) && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(str);
  const g=G[a.g]?a.g:'sci',l=LV[a.l]?a.l:'b',t=s(a.t,150),b=s(a.b,4500),j=s(a.j,1000);
  if(!t||!b||!j)return null;
  if(!isEnglishPassage(t,b))return null;
  const isVocabKey=k=>/^[A-Za-z](?:[A-Za-z' -]*[A-Za-z])?$/.test(k);
  const v={};if(a.v&&typeof a.v==='object')Object.entries(a.v).slice(0,12).forEach(([k,x])=>{const kk=String(k).trim();if(isVocabKey(kk))v[kk]=s(String(x),120)});
  const ve={};if(a.ve&&typeof a.ve==='object')Object.entries(a.ve).slice(0,12).forEach(([k,x])=>{const kk=String(k).trim();if(isVocabKey(kk))ve[kk]=s(String(x),220)});
  const qs=(Array.isArray(a.qs)?a.qs:[]).slice(0,4).map(x=>{
    if(!x||typeof x!=='object')return null;
    const rawO=(Array.isArray(x.o)?x.o:[]).map((y,idx)=>({txt:s(y,240),idx})).filter(it=>it.txt).slice(0,4),q=s(x.q,320);
    if(!q||rawO.length<2)return null;
    if(requireEnQs && (!isEnQuiz(q) || !rawO.every(it=>isEnOpt(it.txt))))return null;
    const parsedA=(typeof x.a==='string'&&/^\d+$/.test(x.a.trim()))?Number(x.a.trim()):x.a;
    const mappedA=Number.isInteger(parsedA)?rawO.findIndex(it=>it.idx===parsedA):-1;
    const enRaw=s(x.en,400);
    const enVal=(!requireEnQs || !enRaw || isEnQuiz(enRaw))?enRaw:'';
    return{q,o:rawO.map(it=>it.txt),a:mappedA>=0?mappedA:0,e:s(x.e,600),en:enVal};
  }).filter(Boolean);
  if(!qs.length)return null;
  return{id:s(a.id,60)||'x'+Date.now(),g,l,t,b,tr:s(a.tr,6000),v,ve,qs,j,w:s(a.w,500),src:(Array.isArray(a.src)?a.src:[]).slice(0,3)};
}
function choose(targetLv){
  const lv=LV[targetLv]?targetLv:S.lv;
  const pool=SEED.concat(S.arts).filter(a=>a.l===lv && !S.seen.includes(a.id));
  if(!pool.length)return null;
  const low=Object.keys(G).sort((a,b)=>(S.k[a]||0)-(S.k[b]||0));
  pool.sort((a,b)=>low.indexOf(a.g)-low.indexOf(b.g));
  return pool[0];
}
function show(id){
  if(id!=='rd'&&id!=='rev'){ttsStop(false);}
  if(id!=='rd'){closeDictPop();}
  ['home','rd','qz','rs','rev','gram'].forEach(x=>{const e=$(x);if(e)e.style.display=x===id?'block':'none'});
  $('p1').scrollTop=0;
}

/* ===== 英語リスニング（Web Speech API：1文分割・速度切替・高品質音声優先） ===== */
let ttsSentences=[];
let ttsIdx=0;
let ttsPlaying=false;
let ttsPaused=false;
let ttsRepeatOne=false;
let ttsSession=0;
let ttsRate=1.0;
let ttsVoiceURI='';
let ttsVoicesList=[];

function loadTtsPrefs(){
  try{
    const r=parseFloat(localStorage.getItem('dw_tts_rate'));
    if([0.75,0.9,1,1.15].includes(r))ttsRate=r;
    ttsVoiceURI=localStorage.getItem('dw_tts_voice')||'';
  }catch(e){}
}
function scoreEnVoice(v){
  let sc=0;
  const n=v.name||'', l=(v.lang||'').replace('_','-');
  if(/Premium|Enhanced|Neural|Natural|Siri/i.test(n))sc+=40;
  if(/Samantha|Alex|Daniel|Ava|Allison|Zoe|Serena|Nicky|Aaron|Karen|Moira|Tessa|Google US English|Google UK English/i.test(n))sc+=22;
  if(/^en-(US|GB)$/i.test(l))sc+=10;
  else if(/^en-(AU|CA|IE|NZ)$/i.test(l))sc+=6;
  if(v.localService)sc+=5;
  if(v.default)sc+=2;
  return sc;
}
function populateTtsVoices(){
  const sel=$('tts-voice');
  if(!('speechSynthesis' in window)){
    if(sel){sel.replaceChildren();const o=document.createElement('option');o.value='';o.textContent='このブラウザは音声読み上げ非対応です';sel.append(o);sel.disabled=true;}
    return;
  }
  const all=(window.speechSynthesis.getVoices()||[]).filter(v=>/^en([-_]|$)/i.test(v.lang||''));
  all.sort((a,b)=>scoreEnVoice(b)-scoreEnVoice(a)||(a.name||'').localeCompare(b.name||''));
  ttsVoicesList=all;
  if(!sel)return;
  sel.replaceChildren();
  if(!all.length){
    const o=document.createElement('option');
    o.value='';o.textContent='標準英語音声（自動）';
    sel.append(o);
    return;
  }
  if(!ttsVoiceURI || !all.some(v=>v.voiceURI===ttsVoiceURI)){
    ttsVoiceURI=all[0].voiceURI;
  }
  all.forEach(v=>{
    const o=document.createElement('option');
    o.value=v.voiceURI;
    o.textContent=`${v.name} (${v.lang})`;
    if(v.voiceURI===ttsVoiceURI)o.selected=true;
    sel.append(o);
  });
}
function getSelectedEnVoice(){
  if(!ttsVoicesList.length && 'speechSynthesis' in window)populateTtsVoices();
  if(!ttsVoicesList.length)return null;
  return ttsVoicesList.find(v=>v.voiceURI===ttsVoiceURI) || ttsVoicesList[0];
}
function ttsChangeVoice(uri){
  ttsVoiceURI=uri||'';
  try{localStorage.setItem('dw_tts_voice',ttsVoiceURI);}catch(e){}
  if(ttsPlaying){ttsPlayFrom(ttsIdx);}
}
function ttsSetRate(r){
  ttsRate=r;
  try{localStorage.setItem('dw_tts_rate',String(r));}catch(e){}
  syncTtsUI();
  if(ttsPlaying){ttsPlayFrom(ttsIdx);}
}
function ttsToggleRepeat(){
  ttsRepeatOne=!ttsRepeatOne;
  syncTtsUI();
  toast(ttsRepeatOne?'🔁 1文リピートON':'🔁 1文リピートOFF');
}
function syncTtsUI(){
  const playTxt=ttsPlaying?'⏸ 一時停止':(ttsPaused?'▶ 再開':'▶ 再生');
  const posTxt=ttsSentences.length?`(${Math.min(ttsIdx+1,ttsSentences.length)}/${ttsSentences.length}文)`:'';
  ['tts-play-btn','rev-tts-play-btn'].forEach(id=>{const b=$(id);if(b)b.textContent=playTxt;});
  ['tts-rep-btn','rev-tts-rep-btn'].forEach(id=>{const b=$(id);if(b)b.classList.toggle('on',ttsRepeatOne);});
  ['tts-pos','rev-tts-pos'].forEach(id=>{const p=$(id);if(p)p.textContent=posTxt;});
  document.querySelectorAll('#tts-spds button, #rev-tts-spds button').forEach(bt=>{
    bt.classList.toggle('on', parseFloat(bt.dataset.rate)===ttsRate);
  });
  document.querySelectorAll('#rb .rd-sent').forEach(sp=>{
    const on=(ttsPlaying || ttsPaused) && Number(sp.dataset.si)===ttsIdx;
    sp.classList.toggle('speaking', on);
  });
}
function ttsStop(resetIdx){
  const wasActive=ttsPlaying || ttsPaused;
  ttsSession++;
  ttsPlaying=false;
  if(resetIdx){ttsIdx=0;ttsPaused=false;}else{ttsPaused=wasActive;}
  try{if('speechSynthesis' in window)window.speechSynthesis.cancel();}catch(e){}
  document.querySelectorAll('#rb .rd-sent.speaking').forEach(sp=>sp.classList.remove('speaking'));
  syncTtsUI();
}
function ttsPlayFrom(idx){
  if(!('speechSynthesis' in window)){toast('このブラウザは音声読み上げ非対応です');return;}
  if(!ttsSentences.length){toast('読み上げる本文がありません');return;}
  const mySess=++ttsSession;
  const needDelay=!!(window.speechSynthesis.speaking || window.speechSynthesis.pending);
  ttsIdx=Math.max(0,Math.min(ttsSentences.length-1,idx));
  ttsPlaying=true;
  ttsPaused=false;
  if(needDelay){try{window.speechSynthesis.cancel();}catch(e){}}
  syncTtsUI();

  const curSpan=document.querySelector('#rb .rd-sent[data-si="'+ttsIdx+'"]');
  if(curSpan && readTextVisible && $('rd') && $('rd').style.display!=='none')curSpan.scrollIntoView({behavior:'smooth',block:'nearest'});

  const u=new SpeechSynthesisUtterance(ttsSentences[ttsIdx]);
  const v=getSelectedEnVoice();
  if(v){u.voice=v;u.lang=v.lang||'en-US';}else{u.lang='en-US';}
  u.rate=ttsRate;
  u.pitch=1.0;
  u.onend=()=>{
    if(mySess!==ttsSession || !ttsPlaying)return;
    if(ttsRepeatOne){
      setTimeout(()=>{if(mySess===ttsSession && ttsPlaying)ttsPlayFrom(ttsIdx);}, 220);
      return;
    }
    if(ttsIdx+1<ttsSentences.length){
      setTimeout(()=>{if(mySess===ttsSession && ttsPlaying)ttsPlayFrom(ttsIdx+1);}, 160);
    }else{
      ttsPlaying=false;
      ttsPaused=false;
      ttsIdx=0;
      document.querySelectorAll('#rb .rd-sent.speaking').forEach(sp=>sp.classList.remove('speaking'));
      syncTtsUI();
    }
  };
  u.onerror=()=>{
    if(mySess!==ttsSession)return;
    ttsPlaying=false;
    ttsPaused=false;
    syncTtsUI();
  };
  const doSpeak=()=>{
    if(mySess!==ttsSession || !ttsPlaying)return;
    try{window.speechSynthesis.speak(u);}catch(e){ttsPlaying=false;ttsPaused=false;syncTtsUI();}
  };
  if(needDelay)setTimeout(doSpeak, 60);
  else doSpeak();
}
function ttsTogglePlay(){
  if(!('speechSynthesis' in window)){toast('このブラウザは音声読み上げ非対応です');return;}
  if(ttsPlaying){
    ttsStop(false);
  }else{
    ttsPlayFrom(ttsIdx);
  }
}
function ttsStep(delta){
  if(!ttsSentences.length)return;
  const next=Math.max(0,Math.min(ttsSentences.length-1,ttsIdx+delta));
  ttsPlayFrom(next);
}
function speakSingleWord(word){
  if(!('speechSynthesis' in window)){toast('このブラウザは音声読み上げ非対応です');return;}
  if(ttsPlaying)ttsStop(false);
  else{try{window.speechSynthesis.cancel();}catch(e){}}
  const u=new SpeechSynthesisUtterance(word);
  const v=getSelectedEnVoice();
  if(v){u.voice=v;u.lang=v.lang||'en-US';}else{u.lang='en-US';}
  u.rate=Math.min(1.0, ttsRate);
  try{window.speechSynthesis.speak(u);}catch(e){}
}
function initTTS(){
  loadTtsPrefs();
  document.querySelectorAll('#tts-spds button, #rev-tts-spds button').forEach(bt=>{
    bt.onclick=()=>ttsSetRate(parseFloat(bt.dataset.rate)||1.0);
  });
  if('speechSynthesis' in window){
    populateTtsVoices();
    if(typeof window.speechSynthesis.addEventListener==='function'){
      window.speechSynthesis.addEventListener('voiceschanged',populateTtsVoices);
    }else{
      window.speechSynthesis.onvoiceschanged=populateTtsVoices;
    }
  }
  syncTtsUI();
}
function splitPassageSentences(paragraph){
  const clean=String(paragraph||'').trim();
  if(!clean)return [];
  const abbr=/(?:^|\s)(?:Mr|Mrs|Ms|Dr|Prof|St|Sr|Jr|vs|etc|e\.g|i\.e|U\.S|U\.K|U\.N|Fig|No|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\.$/i;
  const out=[];
  let buf='';
  for(let i=0;i<clean.length;i++){
    const ch=clean[i];
    buf+=ch;
    if(ch==='.'||ch==='!'||ch==='?'){
      let endIdx=i;
      while(endIdx+1<clean.length && /["'”’)\]]/.test(clean[endIdx+1])){
        endIdx++;buf+=clean[endIdx];
      }
      const nextCh=clean[endIdx+1]||'';
      const isDec=(ch==='.' && i>0 && /\d/.test(clean[i-1]) && /\d/.test(clean[i+1]||''));
      const isBoundary=(endIdx===clean.length-1 || /\s/.test(nextCh));
      if(isBoundary && !isDec && !(ch==='.' && abbr.test(buf.trim()))){
        i=endIdx;
        if(buf.trim())out.push(buf.trim());
        buf='';
        while(i+1<clean.length && /\s/.test(clean[i+1]))i++;
      }else{
        i=endIdx;
      }
    }
  }
  if(buf.trim())out.push(buf.trim());
  return out;
}

/* ===== ハイブリッド英英辞典ポップオーバー（キャッシュ→無料辞書API→任意Gemini文脈解説） ===== */
let dictCacheMem=null;
let activeWordEl=null;
let dictReqSeq=0;
let dictState=null;
const dictAiMem={};

function loadDictCache(){
  if(dictCacheMem)return dictCacheMem;
  try{
    const raw=localStorage.getItem('dw_dict_cache');
    const obj=raw?JSON.parse(raw):{};
    dictCacheMem=(obj&&typeof obj==='object')?obj:{};
  }catch(e){dictCacheMem={};}
  return dictCacheMem;
}
function saveDictCacheEntry(wordKey, entry){
  const c=loadDictCache();
  delete c[wordKey];
  c[wordKey]=entry;
  const keys=Object.keys(c);
  if(keys.length>250){
    keys.slice(0,keys.length-250).forEach(k=>delete c[k]);
  }
  try{localStorage.setItem('dw_dict_cache',JSON.stringify(c));}catch(e){}
}
function normDictWord(raw){
  return String(raw||'').toLowerCase().replace(/[’']/g,"'").replace(/^[^a-z]+|[^a-z]+$/g,'');
}
function buildLemmaCandidates(w){
  const cands=[w];
  const add=x=>{if(x&&x.length>=2&&!cands.includes(x))cands.push(x);};
  if(w.endsWith("'s"))add(w.slice(0,-2));
  if(w.endsWith("ies")&&w.length>4)add(w.slice(0,-3)+'y');
  if(w.endsWith("es")&&w.length>3){add(w.slice(0,-2));add(w.slice(0,-1));}
  if(w.endsWith("s")&&!w.endsWith("ss")&&w.length>3)add(w.slice(0,-1));
  if(w.endsWith("ied")&&w.length>4)add(w.slice(0,-3)+'y');
  if(w.endsWith("ed")&&w.length>3){
    const stem=w.slice(0,-2);
    add(stem);
    add(stem+'e');
    if(stem.length>=3&&stem[stem.length-1]===stem[stem.length-2])add(stem.slice(0,-1));
  }
  if(w.endsWith("ing")&&w.length>4){
    const stem=w.slice(0,-3);
    add(stem);
    add(stem+'e');
    if(stem.length>=3&&stem[stem.length-1]===stem[stem.length-2])add(stem.slice(0,-1));
  }
  if(w.endsWith("ier")&&w.length>4)add(w.slice(0,-3)+'y');
  if(w.endsWith("iest")&&w.length>5)add(w.slice(0,-4)+'y');
  if(w.endsWith("er")&&w.length>4){add(w.slice(0,-2));add(w.slice(0,-1));}
  if(w.endsWith("est")&&w.length>5){add(w.slice(0,-3));add(w.slice(0,-2));}
  if(w.endsWith("ly")&&w.length>4){
    add(w.slice(0,-2));
    if(w.endsWith("ily")&&w.length>5)add(w.slice(0,-3)+'y');
  }
  return cands.slice(0,6);
}
async function fetchFreeDictEntry(word, seq){
  const cands=buildLemmaCandidates(word);
  for(const cand of cands){
    if(seq!==dictReqSeq || isOfflineMode())return null;
    const ctrl=new AbortController();
    const tm=setTimeout(()=>ctrl.abort(), 7000);
    try{
      const r=await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(cand),{signal:ctrl.signal});
      if(!r.ok)continue;
      const arr=await r.json();
      if(!Array.isArray(arr)||!arr.length)continue;
      const first=arr[0];
      const phonetic=first.phonetic || ((first.phonetics||[]).find(p=>p&&p.text)||{}).text || '';
      const meanings=[];
      (first.meanings||[]).forEach(m=>{
        if(meanings.length>=3)return;
        const pos=m.partOfSpeech||'';
        const defs=(m.definitions||[]).slice(0,2).map(d=>({
          def:String(d.definition||'').trim(),
          ex:String(d.example||'').trim()
        })).filter(d=>d.def);
        if(defs.length)meanings.push({pos,defs});
      });
      if(!meanings.length)continue;
      return {word:first.word||cand, queried:word, phonetic, meanings};
    }catch(e){
      if(e&&e.name==='AbortError')return null;
    }finally{
      clearTimeout(tm);
    }
  }
  return null;
}
function closeDictPop(){
  dictReqSeq++;
  dictState=null;
  const pop=$('dict-pop');
  if(pop)pop.classList.remove('on');
  if(activeWordEl){activeWordEl.classList.remove('act');activeWordEl=null;}
}
function positionDictPop(targetEl){
  const pop=$('dict-pop');
  if(!pop||!targetEl)return;
  pop.style.left='10px';
  pop.style.top='10px';
  pop.classList.add('on');
  const rect=targetEl.getBoundingClientRect();
  const pw=pop.offsetWidth||300;
  const ph=pop.offsetHeight||180;
  const vw=window.innerWidth||390;
  const vh=window.innerHeight||700;
  let left=rect.left + rect.width/2 - pw/2;
  left=Math.max(10, Math.min(vw - pw - 10, left));
  let top=rect.bottom + 8;
  if(top + ph > vh - 16){
    top=Math.max(12, rect.top - ph - 8);
  }
  pop.style.left=Math.round(left)+'px';
  pop.style.top=Math.round(top)+'px';
}
function renderDictPopContent(opts){
  const {rawWord, normWord, vocabKey, sentenceText, entry, loading, errMsg, aiText}=opts;
  const pop=$('dict-pop');
  if(!pop)return;
  pop.replaceChildren();

  const hd=el('div','dict-hd','',pop);
  const titleWrap=el('div','',null,hd);
  el('span','dict-word',entry&&entry.word?entry.word:rawWord,titleWrap);
  if(entry&&entry.phonetic)el('span','dict-ph',entry.phonetic,titleWrap);

  const btns=el('div','dict-hd-btns','',hd);
  const spk=el('button','dict-mini','🔊',btns);
  spk.type='button';
  spk.title='発音を聞く';
  spk.onclick=()=>speakSingleWord(rawWord);
  const cls=el('button','dict-mini','✕',btns);
  cls.type='button';
  cls.onclick=closeDictPop;

  if(vocabKey && cur && cur.ve && cur.ve[vocabKey]){
    el('div','dict-pos','key word (English)',pop);
    el('div','dict-def',cur.ve[vocabKey],pop);
  }

  if(entry && Array.isArray(entry.meanings) && entry.meanings.length){
    entry.meanings.forEach(m=>{
      if(m.pos)el('div','dict-pos',m.pos,pop);
      (m.defs||[]).forEach(d=>{
        el('div','dict-def','• '+d.def,pop);
        if(d.ex)el('div','dict-ex','"'+d.ex+'"',pop);
      });
    });
  }else if(loading){
    el('div','dict-meta','⏳ 英英辞典を検索中…',pop);
  }else if(errMsg){
    el('div','dict-meta',errMsg,pop);
  }

  if(aiText){
    const aiBox=el('div','dict-ai','',pop);
    el('div','','✨ Context (Simple English):',aiBox).style.cssText='font-size:10.5px;font-weight:900;color:#1d4ed8;margin-bottom:2px';
    el('div','',aiText,aiBox);
  }

  const jaWrap=el('div','',null,pop);
  const acts=el('div','dict-acts','',pop);
  if(vocabKey && cur && cur.v && cur.v[vocabKey]){
    const jb=el('button','btn','🇯🇵 日本語訳を見る',acts);
    jb.type='button';
    let shown=false;
    jb.onclick=()=>{
      shown=!shown;
      jaWrap.replaceChildren();
      if(shown){
        el('div','dict-ja','📖 '+vocabKey+'：'+cur.v[vocabKey],jaWrap);
        jb.textContent='🇯🇵 日本語訳を隠す';
      }else{
        jb.textContent='🇯🇵 日本語訳を見る';
      }
      if(activeWordEl)positionDictPop(activeWordEl);
    };
  }
  if(!aiText){
    const off=isOfflineMode();
    const hasK=!off && !!key();
    const gb=el('button',hasK?'btn btn-blu gem-exec-btn':'btn btn-blu',hasK?'✨ 文脈英英解説(Gemini)':(off?'✈️ 文脈解説(オフライン不可)':'✨ 文脈解説(APIキー必要)'),acts);
    gb.type='button';
    if(hasK){
      gb.dataset.baseLabel='✨ 文脈英英解説(Gemini)';
      gb.dataset.showCd='1';
      gb.onclick=()=>fetchGeminiContextDef(opts);
    }else{
      gb.disabled=true;
    }
  }
  updateGeminiCooldownUI();
  if(activeWordEl)positionDictPop(activeWordEl);
}
async function fetchGeminiContextDef(opts){
  if(isOfflineMode()){toast('オフラインモード中です。設定からオンラインに切り替えてください');return;}
  const k=key();
  if(!k){toast('APIキーを設定してください');return;}
  if(geminiCdLeftSec()>0){toast('連打防止中：あと'+geminiCdLeftSec()+'秒お待ちください');return;}
  if(busy){toast('⏳ Gemini処理中です…');return;}
  const seq=dictReqSeq;
  const memKey=(cur?cur.id:'')+'|'+opts.normWord+'|'+(opts.sentenceText||'').slice(0,40);
  busy=true;
  startGeminiCooldown();
  opts.aiText='⏳ Generating simple English explanation...';
  renderDictPopContent(opts);
  const prompt='Explain the English word or phrase "'+opts.rawWord+'" as used in this sentence, in 1-2 very clear, simple English sentences (CEFR A2-B1 English-to-English learner dictionary style). Return ONLY plain English text without markdown or Japanese.\nSentence: '+(opts.sentenceText||opts.rawWord);
  try{
    const res=await callGeminiByTier({
      tier:'low',
      bodyObj:{contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.3}},
      apiKey:k,timeoutMs:18000,isCancelled:()=>seq!==dictReqSeq||isOfflineMode()
    });
    if(seq!==dictReqSeq||isOfflineMode())return;
    const rawTx=(res.data?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('').trim();
    const cleanTx=rawTx.replace(/```[a-zA-Z0-9_-]*\r?\n?/g,'').replace(/```/g,'').replace(/\*\*|__|`/g,'').trim().slice(0,320);
    if(!cleanTx)throw new Error('empty');
    dictAiMem[memKey]=cleanTx;
    if(dictState===opts){opts.aiText=cleanTx;renderDictPopContent(opts);}
  }catch(e){
    if(seq!==dictReqSeq||isOfflineMode())return;
    if(dictState===opts){opts.aiText='';renderDictPopContent(opts);}
    toast('文脈解説の取得に失敗しました');
  }finally{
    busy=false;
    updateGeminiCooldownUI();
  }
}
async function openDictPop(spanEl, rawWord, vocabKey, sentenceText){
  const normWord=normDictWord(vocabKey||rawWord);
  if(!normWord)return;
  if(activeWordEl===spanEl && $('dict-pop').classList.contains('on')){
    closeDictPop();
    return;
  }
  if(activeWordEl)activeWordEl.classList.remove('act');
  activeWordEl=spanEl;
  spanEl.classList.add('act');
  const seq=++dictReqSeq;

  const cache=loadDictCache();
  const cached=cache[normWord]||null;
  const memKey=(cur?cur.id:'')+'|'+normWord+'|'+(sentenceText||'').slice(0,40);
  const cachedAi=dictAiMem[memKey]||'';

  const state={seq,rawWord,normWord,vocabKey,sentenceText,entry:cached,loading:false,errMsg:'',aiText:cachedAi};
  dictState=state;
  if(cached){
    renderDictPopContent(state);
    return;
  }
  if(isOfflineMode()){
    const hasLocalVe=!!(vocabKey && cur && cur.ve && cur.ve[vocabKey]);
    state.errMsg=hasLocalVe?'':'✈️ オフライン中：未キャッシュの単語です（オンライン時に一度引いた語はオフラインでも表示されます）';
    renderDictPopContent(state);
    return;
  }
  state.loading=true;
  renderDictPopContent(state);
  const entry=await fetchFreeDictEntry(normWord, seq);
  if(seq!==dictReqSeq || dictState!==state)return;
  state.loading=false;
  if(entry){
    saveDictCacheEntry(normWord, entry);
    state.entry=entry;
    state.errMsg='';
  }else{
    state.entry=null;
    state.errMsg='無料英英辞書で見つかりませんでした。下の「文脈英英解説(Gemini)」をお試しください。';
  }
  renderDictPopContent(state);
}
document.addEventListener('click',e=>{
  const pop=$('dict-pop');
  if(!pop||!pop.classList.contains('on'))return;
  if(pop.contains(e.target))return;
  if(e.target && e.target.closest && e.target.closest('.wd,.vw'))return;
  closeDictPop();
});

function escapeRe(str){return str.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function appendPlainWords(parent, text, sentenceText){
  const parts=String(text).split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/g);
  parts.forEach(pt=>{
    if(!pt)return;
    if(/^[A-Za-z]+(?:['’-][A-Za-z]+)*$/.test(pt)){
      const sp=el('span','wd',pt,parent);
      sp.onclick=e=>{e.stopPropagation();openDictPop(sp,pt,'',sentenceText)};
    }else{
      parent.append(document.createTextNode(pt));
    }
  });
}
function addText(p, text, sentenceText){
  const ks=Object.keys((cur&&cur.v)||{}).sort((a,b)=>b.length-a.length);
  if(!ks.length){appendPlainWords(p,text,sentenceText);return;}
  const re=new RegExp('('+ks.map(escapeRe).join('|')+')','gi');
  let i=0,m;
  const isWordCh=ch=>/[A-Za-z0-9]/.test(ch||'');
  const isJoinCh=ch=>ch==="'"||ch==='’'||ch==='-';
  while((m=re.exec(text))){
    const prevCh=m.index>0?text[m.index-1]:'';
    const prev2=m.index>1?text[m.index-2]:'';
    const nextCh=re.lastIndex<text.length?text[re.lastIndex]:'';
    const next2=re.lastIndex+1<text.length?text[re.lastIndex+1]:'';
    if(isWordCh(prevCh)||(isJoinCh(prevCh)&&isWordCh(prev2))||isWordCh(nextCh)||(isJoinCh(nextCh)&&isWordCh(next2)))continue;
    if(m.index>i)appendPlainWords(p,text.slice(i,m.index),sentenceText);
    const k=ks.find(x=>x.toLowerCase()===m[0].toLowerCase());
    const sp=el('span','vw',m[0],p);
    sp.onclick=e=>{e.stopPropagation();openDictPop(sp,m[0],k,sentenceText)};
    i=re.lastIndex;
  }
  if(i<text.length)appendPlainWords(p,text.slice(i),sentenceText);
}
/* ===== 4ステップ音声ルーティン ＆ 継続日数共通化 ＆ 昨日の復習（2分） ===== */
let readStep=1;
let readTextVisible=false;
let revCurArt=null;
const READ_STEP_META={
  1:{vis:false, guide:'🎧 初回リスニング：分からない音が出ても思考を止めず、強い音（ビート）を追って最後まで聞こう'},
  2:{vis:true,  guide:'📖 意味・構造確認：返り読みせず、英語の語順のまま左から意味と構造を100%確認しよう'},
  3:{vis:true,  guide:'🗣 オーバーラッピング：音声と同時に声に出し、内容語ははっきり・間の機能語は弱く潰そう'},
  4:{vis:false, guide:'🔥 仕上げ（シャドーイング）：テキストを見ずにシャドーイング（または映像化）。オウム返しにせず情景を浮かべよう'}
};
function loadDailyTask(){
  const t=ymd(new Date());
  try{
    const raw=JSON.parse(localStorage.getItem('dw_daily_and_v1')||'null');
    if(raw && raw.date===t)return {date:t,col:!!raw.col,gram:!!raw.gram};
  }catch(e){}
  return {date:t,col:false,gram:false};
}
function markDailyTask(kind){
  const t=ymd(new Date()), y=ymd(new Date(Date.now()-864e5));
  const dt=loadDailyTask();
  if(kind==='col')dt.col=true;
  if(kind==='gram')dt.gram=true;
  try{localStorage.setItem('dw_daily_and_v1',JSON.stringify(dt));}catch(e){}
  let updated=false;
  if(dt.col && dt.gram && S.last!==t){
    S.streak=(S.last===y)?S.streak+1:1;
    S.last=t;
    updated=true;
  }
  return {dt,updated};
}
function touchStreak(){
  return markDailyTask('col');
}
function ensureReviewObj(){
  if(!S.review||typeof S.review!=='object')S.review={artId:'',doneDate:'',extended:false};
  return S.review;
}
function syncReadStepUI(){
  const meta=READ_STEP_META[readStep]||READ_STEP_META[1];
  document.querySelectorAll('#rd-steps button').forEach(bt=>{
    bt.classList.toggle('on', Number(bt.dataset.step)===readStep);
  });
  const gd=$('rd-guide');if(gd)gd.textContent=meta.guide;
  const vb=$('rd-vis-btn');if(vb)vb.textContent=readTextVisible?'🙈 本文を隠す':'👁 本文を見る';
  const rb=$('rb');if(rb)rb.style.display=readTextVisible?'block':'none';
  const rh=$('rb-hint');if(rh)rh.style.display=readTextVisible?'block':'none';
  const rm=$('rb-mask');if(rm)rm.style.display=readTextVisible?'none':'block';
  if(!readTextVisible)closeDictPop();
}
function setReadStep(step){
  readStep=READ_STEP_META[step]?step:1;
  readTextVisible=READ_STEP_META[readStep].vis;
  syncReadStepUI();
}
function toggleReadTextVis(){
  readTextVisible=!readTextVisible;
  syncReadStepUI();
}
function finishMinReading(){
  if(!cur)return;
  ttsStop(true);
  touchStreak();
  const rv=ensureReviewObj();
  rv.artId=cur.id;
  toast('⏱ 最低ライン達成！連続学習日数を更新し、次回の復習対象にセットしました');
  show('home');
  save();
}
function openArticleInReader(art, initialStep){
  if(!art)return;
  cur=art;
  ttsStop(true);
  closeDictPop();
  pick=[];
  shufQs=cur.qs.map(q=>{
    const items=shuffle(q.o.map((txt,idx)=>({txt,ok:idx===q.a})));
    return{q:q.q,o:items.map(x=>x.txt),a:items.findIndex(x=>x.ok),e:q.e,en:q.en||''};
  });
  const tags=(GENRE_TAGS[cur.g]||[]).join('・');
  $('rg').textContent=G[cur.g];$('rl').textContent=LV[cur.l];$('rn').textContent=cur.b.split(/\s+/).length+'語';
  $('rtag').textContent='連動: '+tags;
  $('rt').textContent=cur.t;const b=$('rb');b.replaceChildren();
  ttsSentences=[];
  cur.b.split(/\n+/).forEach(para=>{
    const sents=splitPassageSentences(para);
    if(!sents.length)return;
    const pEl=el('p','',null,b);
    sents.forEach((sent,idx)=>{
      const si=ttsSentences.length;
      ttsSentences.push(sent);
      const sp=el('span','rd-sent',null,pEl);
      sp.dataset.si=String(si);
      addText(sp, sent, sent);
      if(idx<sents.length-1)pEl.append(document.createTextNode(' '));
    });
  });
  setReadStep(initialStep||1);
  syncTtsUI();
  $('vp').style.display='none';const vl=$('vl');vl.replaceChildren();
  Object.entries(cur.v).forEach(([k,x])=>el('div','',k+'：'+x,vl));
  $('rlink').textContent='🔍 知識トリガー：このコラムを読み終えると「'+tags+'」に関連する伏線イベントが数ターン内に発生しやすくなり、現実重要指標データで背景要因レンズが開示されます。';
  show('rd');tab(1);
}
function getReviewArt(){
  const rv=S&&S.review;
  if(!rv||!rv.artId)return null;
  return (S.arts||[]).find(a=>a.id===rv.artId)||null;
}
function renderReviewCard(){
  const box=$('rev-card');
  if(!box)return;
  const art=getReviewArt();
  if(!art){box.style.display='none';return;}
  const rv=ensureReviewObj();
  const today=ymd(new Date());
  const isExt=!!rv.extended;
  const isDone=!isExt && rv.doneDate===today;
  box.style.display='block';
  box.className='card rev-card'+(isDone?' done':'');
  box.replaceChildren();
  const hd=el('div','rev-hd-row','',box);
  const h2=el('h2','','🔁 昨日の復習（2分）',hd);
  h2.style.margin='0';
  if(isExt)el('span','badge r','🔄 延長中の復習',hd);
  else if(isDone)el('span','badge g','✅ 本日の復習完了',hd);
  else el('span','badge','🎧 音だけで思い出す',hd);
  el('div','small',`[${G[art.g]} / ${LV[art.l]}] ${art.t}`,box).style.cssText='margin:6px 0 8px;font-weight:800;color:var(--ink)';
  const bt=el('button','btn '+(isDone?'':'btn-blu'),isDone?'🔁 もう一度復習する ▶':'🎧 2分復習をはじめる ▶',box);
  bt.type='button';
  bt.style.cssText='width:100%;font-size:13px;padding:10px';
  bt.onclick=e=>{e.stopPropagation();openReviewView();};
  box.onclick=()=>openReviewView();
}
function openReviewView(){
  const art=getReviewArt();
  if(!art){toast('復習対象の記事が見つかりません');return;}
  revCurArt=art;
  ttsStop(true);
  closeDictPop();
  ttsSentences=[];
  art.b.split(/\n+/).forEach(para=>{
    splitPassageSentences(para).forEach(sent=>ttsSentences.push(sent));
  });
  const rv=ensureReviewObj();
  const today=ymd(new Date());
  const bg=$('rev-badge');
  if(bg){
    if(rv.extended){bg.className='badge r';bg.textContent='🔄 延長中の復習';}
    else if(rv.doneDate===today){bg.className='badge g';bg.textContent='✅ 本日の復習完了';}
    else{bg.className='badge';bg.textContent='⏱ 約2分';}
  }
  const meta=$('rev-meta');
  if(meta)meta.textContent=`[${G[art.g]} / ${LV[art.l]}] ${art.t}`;
  const memo=$('rev-memo');if(memo)memo.value='';
  const aiRes=$('rev-ai-res');if(aiRes){aiRes.replaceChildren();aiRes.style.display='none';}
  const ans=$('rev-answer');if(ans){ans.replaceChildren();ans.style.display='none';}
  const jg=$('rev-judge');if(jg)jg.style.display='none';
  const cb=$('rev-check-btn');if(cb)cb.style.display='block';
  syncTtsUI();
  updateGeminiCooldownUI();
  show('rev');tab(1);
}
async function gradeReviewMemo(){
  if(!revCurArt){toast('復習対象の記事が見つかりません');return;}
  if(isOfflineMode()){toast('オフラインモード中です。設定からオンラインに切り替えてください');return;}
  const k=key();
  if(!k){toast('⚙️設定でGemini APIキーを登録してください');return;}
  const memoEl=$('rev-memo');
  const memoTxt=(memoEl?memoEl.value:'').trim();
  if(!memoTxt){toast('思い出しメモを入力してから採点してください');return;}
  if(geminiCdLeftSec()>0){toast('連打防止中：あと'+geminiCdLeftSec()+'秒お待ちください');return;}
  if(busy){toast('⏳ Gemini処理中です…');return;}

  const targetId=revCurArt.id;
  const isCanceled=()=>!revCurArt||revCurArt.id!==targetId||$('rev').style.display==='none'||isOfflineMode();
  busy=true;
  startGeminiCooldown();

  const resBox=$('rev-ai-res');
  if(resBox){
    resBox.replaceChildren();
    resBox.style.display='block';
    const ld=el('div','rv w','',resBox);
    el('div','','⏳ Geminiが思い出しメモを採点中…',ld).style.fontWeight='900';
  }

  const prompt='あなたは英語リーディング・リスニングの復習コーチです。以下の英語コラムの要点を踏まえ、学習者が音声を聞いて思い出したメモ（英語または日本語）を採点し、合格（pass: true）か不合格（pass: false）かを判定してください。\n'
    +'【採点基準】\n'
    +'・細部の完全暗記は不要。コラムの中心テーマ・主な因果関係や主張の大枠が合っていれば合格（pass: true、目安70点以上）。\n'
    +'・内容がズレている、極端に断片的で要点が取れていない場合は不合格（pass: false）。\n'
    +'【元の英語コラム】\nTitle: '+revCurArt.t+'\n'+revCurArt.b+'\n'
    +'【学習者の思い出しメモ】\n'+memoTxt+'\n'
    +'マークダウン記号なしで純粋なJSONのみを返してください：\n'
    +'{"pass":true,"score":85,"feedback":"良かった点と全体の講評（日本語100字以内）","missing":"抜けていた要点や次の改善ポイント（日本語100字以内、十分なら空文字可）"}';

  try{
    const res=await callGeminiByTier({
      tier:'low',
      bodyObj:{contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.3,responseMimeType:'application/json'}},
      apiKey:k,timeoutMs:25000,isCancelled:isCanceled
    });
    if(isCanceled())return;
    const rawTx=(res.data?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
    const parsed=parseGeminiJson(rawTx);
    if(!parsed || typeof parsed.pass!=='boolean')throw new Error('JSON形式エラー');
    const pass=!!parsed.pass;
    const score=Number.isFinite(Number(parsed.score))?Math.max(0,Math.min(100,Math.round(Number(parsed.score)))):(pass?80:40);
    const fb=String(parsed.feedback||'採点を完了しました。').slice(0,220);
    const ms=String(parsed.missing||'').slice(0,220);

    if(resBox){
      resBox.replaceChildren();
      resBox.style.display='block';
      const box=el('div','rv'+(pass?'':' x'),'',resBox);
      el('div','',`${pass?'⭕ 合格':'❌ 不合格'}（${score}点 / Gemini採点）`,box).style.fontWeight='900';
      el('div','small','💬 '+fb,box).style.cssText='color:#0f172a;margin-top:4px';
      if(ms)el('div','small','📌 補足・改善点：'+ms,box).style.cssText='color:#334155;margin-top:4px';
    }
    if($('rev-answer') && $('rev-answer').style.display==='none'){
      revealReviewAnswer();
    }
    toast(pass?'⭕ Gemini採点：合格！':'❌ Gemini採点：もう一歩！');
  }catch(e){
    if(isCanceled())return;
    if(resBox){
      resBox.replaceChildren();
      resBox.style.display='block';
      const box=el('div','rv x','',resBox);
      el('div','','採点に失敗しました（通信またはAPIキーを確認してください）',box).style.fontWeight='900';
    }
    toast('Gemini採点に失敗しました');
  }finally{
    busy=false;
    updateGeminiCooldownUI();
  }
}
function revealReviewAnswer(){
  if(!revCurArt)return;
  const ans=$('rev-answer');
  if(!ans)return;
  ans.replaceChildren();
  const enWrap=el('div','full-en','',ans);
  el('div','full-lbl','🇬🇧 元の英文全文：'+revCurArt.t,enWrap);
  revCurArt.b.split(/\n+/).forEach(p=>{if(p.trim())el('p','',p.trim(),enWrap)});
  const jaWrap=el('div','full-ja','',ans);
  el('div','full-lbl','🇯🇵 全文和訳（日本語）',jaWrap);
  if(revCurArt.tr&&revCurArt.tr.trim()){
    revCurArt.tr.split(/\n+/).forEach(p=>{if(p.trim())el('p','',p.trim(),jaWrap)});
  }else{
    el('div','small','（このコラムには全文和訳が未生成です）',jaWrap);
  }
  ans.style.display='block';
  const jg=$('rev-judge');if(jg)jg.style.display='grid';
  const cb=$('rev-check-btn');if(cb)cb.style.display='none';
}
function completeReview(){
  ttsStop(true);
  const rv=ensureReviewObj();
  rv.doneDate=ymd(new Date());
  rv.extended=false;
  touchStreak();
  save();
  show('home');
  toast('⭕ 復習完了！連続学習日数を更新しました');
}
function extendReviewToStep3(){
  const art=revCurArt||getReviewArt();
  if(!art)return;
  ttsStop(true);
  const rv=ensureReviewObj();
  rv.extended=true;
  save();
  openArticleInReader(art, 3);
  toast('🔄 もう1日延長に設定！Step 3（オーバーラッピング）で練習しよう');
}
function startRead(forcedGenre){
  let art=null;
  if(forcedGenre){
    const pool=SEED.concat(S.arts).filter(a=>a.l===S.lv && a.g===forcedGenre && !S.seen.includes(a.id));
    art=pool.length?pool[0]:choose(S.lv);
  }else art=choose(S.lv);
  if(!art){
    toast(isOfflineMode()
      ?(LV[S.lv]+'の未読コラムがありません（オフライン中です。オンラインで補充済みのコラムのみ閲覧できます）')
      :(LV[S.lv]+'の未読コラムがありません。下の「'+LV[S.lv]+' 補充」ボタンから補充してください'));
    if(forcedGenre){show('home');tab(1)}
    return;
  }
  openArticleInReader(art, 1);
}
function toQuiz(){
  $('qt').textContent='全'+shufQs.length+'問（選択肢は毎回ランダムです）';
  const b=$('qb');b.replaceChildren();
  shufQs.forEach((q,i)=>{
    el('div','',(i+1)+'. '+q.q,b).style.cssText='font-weight:900;margin:12px 0 4px;font-size:14.5px';
    const bs=[];q.o.forEach((t,j)=>{
      const x=el('button','opt',t,b);bs.push(x);
      x.onclick=()=>{pick[i]=j;bs.forEach((y,k)=>y.classList.toggle('on',k===j));$('qg').disabled=shufQs.some((_,n)=>pick[n]==null)};
    });
  });
  $('qg').disabled=true;show('qz');
}
function renderFullPassageAndTrans(){
  const box=$('rfull');
  if(!box||!cur)return;
  box.replaceChildren();
  const enWrap=el('div','full-en','',box);
  el('div','full-lbl','🇬🇧 英文全文：'+cur.t,enWrap);
  cur.b.split(/\n+/).forEach(p=>{if(p.trim())el('p','',p.trim(),enWrap)});

  const jaWrap=el('div','full-ja','',box);
  el('div','full-lbl','🇯🇵 全文和訳（日本語）',jaWrap);
  if(cur.tr&&cur.tr.trim()){
    cur.tr.split(/\n+/).forEach(p=>{if(p.trim())el('p','',p.trim(),jaWrap)});
  }else{
    el('div','small','このコラムには和訳データが未生成です（旧バージョンで補充されたストック等）。',jaWrap).style.marginBottom='6px';
    if(isOfflineMode()){
      el('div','small','✈️ オフラインモード中のため全文和訳の自動生成は停止しています。設定からオンラインに切り替えると生成できます。',jaWrap);
    }else if(key()){
      const bt=el('button','btn btn-blu gem-exec-btn','✨ Geminiで全文和訳を生成する',jaWrap);
      bt.dataset.baseLabel='✨ Geminiで全文和訳を生成する';
      bt.dataset.showCd='1';
      bt.style.cssText='width:100%;font-size:12px;padding:9px 10px';
      bt.onclick=()=>translateCurrentArticle();
      el('div','small pm-cd-msg','',jaWrap).style.marginTop='5px';
      updateGeminiCooldownUI();
    }else{
      el('div','small','⚙️設定でAPIキーを登録すると、新規補充コラムに自動で全文和訳が付き、既存コラムもここで和訳生成できます。',jaWrap);
    }
  }
}
async function translateCurrentArticle(){
  if(!cur)return;
  if(isOfflineMode()){toast('オフラインモード中です。設定からオンラインに切り替えてください');return}
  const k=key();
  if(!k){toast('APIキーを設定してください');return}
  if(geminiCdLeftSec()>0){toast('連打防止中：あと'+geminiCdLeftSec()+'秒お待ちください');return}
  if(busy){toast('⏳ Gemini処理中です…');return}
  const targetId=cur.id;
  const titleTxt=cur.t, bodyTxt=cur.b;
  const isCanceled=()=>!cur||cur.id!==targetId||$('rs').style.display==='none';
  busy=true;
  startGeminiCooldown();
  const box=$('rfull');
  const jaWrap=box&&box.querySelector('.full-ja');
  if(jaWrap){
    jaWrap.replaceChildren();
    el('div','full-lbl','🇯🇵 全文和訳（日本語）',jaWrap);
    el('div','small','⏳ Geminiで英文全文の和訳を生成中…',jaWrap).style.fontWeight='800';
  }
  const prompt='次の英語コラムの本文全文を、段落構成を保った自然で正確な日本語に翻訳してください。解説・前置き・マークダウン記号は一切書かず、和訳本文のみ（段落間は空行区切り）を返してください。\n\nTitle: '+titleTxt+'\n\n'+bodyTxt;
  try{
    const res=await callGeminiByTier({
      tier:'low',
      bodyObj:{contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.3}},
      apiKey:k,timeoutMs:25000,isCancelled:isCanceled
    });
    if(isCanceled())return;
    const d=res.data;
    const rawTx=(d?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('').trim();
    const cleanTx=rawTx.replace(/```[a-zA-Z0-9_-]*\r?\n?/g,'').replace(/```/g,'').trim().slice(0,6000);
    if(!cleanTx)throw new Error('空の応答');
    const savedArt=S.arts.find(x=>x.id===targetId);
    if(savedArt)savedArt.tr=cleanTx;
    cur.tr=cleanTx;
    renderFullPassageAndTrans();
    save();
    toast('全文和訳を生成しました！');
  }catch(e){
    if(isCanceled()||isOfflineMode()){renderFullPassageAndTrans();return;}
    renderFullPassageAndTrans();
    toast('和訳の生成に失敗しました');
  }finally{
    busy=false;
    updateGeminiCooldownUI();
  }
}
function grade(){
  const n=shufQs.length;let c=0;const rv=$('rv');rv.replaceChildren();
  shufQs.forEach((q,i)=>{
    const ok=pick[i]===q.a;if(ok)c++;
    const d=el('div','rv'+(ok?'':' x'),'',rv);
    el('div','',(ok?'⭕ 正解':'❌ 不正解')+'　'+(i+1)+'. '+q.q,d).style.fontWeight='900';
    if(!ok)el('div','small','あなたの答え：'+q.o[pick[i]],d);
    const ansBox=el('div','bilingual-ans','',d);
    el('div','','✅ 正解 (Answer)：'+q.o[q.a],ansBox).style.fontWeight='800';
    el('div','','📖 根拠英文 (Evidence)：'+(q.en ? q.en : q.o[q.a]),ansBox).style.color='#0369a1';
    el('div','small','💡 '+q.e,d).style.cssText='color:#0f172a;margin-top:4px';
  });
  cur.c=c;const bn=$('bn');bn.className='ban '+(c===n?'g':c>0?'m':'b');bn.replaceChildren();
  el('b','',c===n?'🎉 全問正解！':c>0?'👍 '+c+' / '+n+' 正解':'💪 0 / '+n+' 正解',bn);
  const off=isOfflineMode();
  el('span','',off
    ?(c===n?'現金・知識レンズを獲得できます！（オフライン中AP無限）':'解説を読んで報酬を受け取ろう（オフライン中AP無限）')
    :(c===n?'行動力+'+QUIZ_REWARD_AP+'・現金・知識レンズを獲得できます！':'解説を読んで報酬を受け取ろう（行動力+'+QUIZ_REWARD_AP+'）'),bn);
  renderFullPassageAndTrans();
  $('rj').textContent=cur.j;$('rw').textContent=cur.w||'';
  $('rsrc').textContent=cur.src&&cur.src.length?'出典: '+cur.src.join(' / '):'出典：学習コラム（教育用モデル）';
  show('rs');
  syncQuizResultModeUI();
}
function claim(){
  const n=shufQs.length,c=cur.c,pay=18+Math.round(18*c/n);
  S.cash+=pay;
  const treBonus=4+Math.round(4*c/n);
  S.tre+=treBonus;
  addCF('op',treBonus);
  const off=isOfflineMode();
  if(!off)S.ap+=QUIZ_REWARD_AP;
  S.happy=Math.min(100,S.happy+2);
  S.k[cur.g]=(S.k[cur.g]||0)+0.6+(c/n)*0.6;
  S.pendingTags.push({g:cur.g,due:S.turn+1+Math.floor(Math.random()*2),t:cur.t});
  S.pendingTags=S.pendingTags.slice(-8);
  if(!S.seen.includes(cur.id))S.seen.push(cur.id);S.done++;
  S.hist.unshift({d:ymd(new Date()),t:cur.t,g:G[cur.g],s:c+'/'+n});S.hist=S.hist.slice(0,20);
  touchStreak();
  const rv=ensureReviewObj();
  rv.artId=cur.id;
  rv.extended=false;
  log(off?('学習完了（オフライン）：現金'+mnt(pay)+'・知識レンズ('+G[cur.g]+')'):('学習完了：行動力+'+QUIZ_REWARD_AP+'・現金'+mnt(pay)+'・知識レンズ('+G[cur.g]+')'));
  toast(off?('現金 '+mnt(pay)+' / 知識レンズ解放（オフライン中AP無限）'):('行動力 +'+QUIZ_REWARD_AP+' / 現金 '+mnt(pay)+' / 知識レンズ解放'));
  cur=null;show('home');save();
}

/* ===== Gemini 10秒クールダウン＆手動コラム補充（各1ストック） ===== */
const GEMINI_CD_MS = 10000;
let geminiCoolUntil = 0;
let geminiCdTimer = null;
function geminiCdLeftSec(){return Math.max(0, Math.ceil((geminiCoolUntil - Date.now()) / 1000))}
function startGeminiCooldown(){
  geminiCoolUntil = Date.now() + GEMINI_CD_MS;
  updateGeminiCooldownUI();
  if(geminiCdTimer)clearInterval(geminiCdTimer);
  geminiCdTimer = setInterval(()=>{
    updateGeminiCooldownUI();
    if(Date.now() >= geminiCoolUntil){clearInterval(geminiCdTimer);geminiCdTimer=null}
  }, 250);
}
function stockCountByLv(lv){
  return S.arts.filter(a=>a.l===lv && !S.seen.includes(a.id)).length;
}
function updateGeminiCooldownUI(){
  const left = geminiCdLeftSec();
  const cdLocked = !isOfflineMode() && !!key() && left > 0;
  const locked = cdLocked || busy;
  ['a','b','c'].forEach(lv=>{
    const cnt = Math.min(1, stockCountByLv(lv));
    const sp = $('cnt-'+lv);
    if(sp)sp.textContent = cnt+'/1';
    const bt = $('ref-'+lv);
    if(bt)bt.disabled = locked || cnt >= 1;
  });
  const cdMsg = cdLocked ? ('⏳ Geminiクールダウン中：あと '+left+'秒') : (busy ? '⏳ Geminiと連動中…' : '');
  const cd = $('ref-cd');
  if(cd)cd.textContent = cdMsg;
  document.querySelectorAll('.pm-cd-msg, #ask-cd-msg').forEach(elMsg=>{
    elMsg.textContent = cdMsg;
  });
  document.querySelectorAll('#mio-full .vn-chip').forEach(ch=>{
    const base = ch.dataset.baseLabel || ch.textContent;
    if(base.includes('Gemini') || base.includes('再立案')){
      ch.disabled = locked;
      if(ch.dataset.baseLabel){
        ch.textContent = cdLocked ? (base+'('+left+'s)') : base;
      }
    }
  });
  document.querySelectorAll('.gem-exec-btn').forEach(bt=>{
    const notReady = bt.dataset.formReady === '0';
    bt.disabled = locked || notReady;
    if(bt.dataset.showCd === '1' && bt.dataset.baseLabel){
      bt.textContent = notReady && bt.dataset.unreadyLabel
        ? bt.dataset.unreadyLabel
        : (cdLocked
            ? ('⏳ クールダウン中（あと'+left+'秒）')
            : (busy ? '⏳ Gemini処理中…' : bt.dataset.baseLabel));
    }
  });
}
let busy=false;
let mioSeq=0;
let worldSessionId=0;
async function refillLevel(targetLv){
  const lv = LV[targetLv] ? targetLv : S.lv;
  if(isOfflineMode()){$('sync').textContent='✈️ オフラインモード中です（コラム補充は設定からオンラインに切り替えてください）。';toast('オフラインモード中です。設定からオンラインに切り替えてください');return}
  const k = key();
  if(!k){$('sync').textContent='⚙️設定でAPIキーを登録すると、Geminiコラム補充・完全新規戦略立案・詳細助言が使えます。';toast('APIキーを設定してください');return}
  if(geminiCdLeftSec()>0){toast('連打防止中：あと'+geminiCdLeftSec()+'秒お待ちください');return}
  if(busy)return;
  const curCnt = stockCountByLv(lv);
  if(curCnt >= 1){toast(LV[lv]+'コラムはすでに1/1（補充済み）です');updateGeminiCooldownUI();return}
  const mCfg = getModelCfg();
  const useTier = mCfg.engTier;
  const reqTimeout = useTier==='high' ? 50000 : 30000;
  busy=true;startGeminiCooldown();
  $('sync').textContent = LV[lv]+'コラムをGemini（'+(useTier==='high'?'高負荷:'+mCfg.high:'低負荷:'+mCfg.low)+'）で補充中（0/1 → 1/1）…';
  const genres = Object.keys(G).sort((a,b)=>(S.k[a]||0)-(S.k[b]||0));
  const g = genres[S.arts.length % genres.length];
  const lvCfg = {
    a:{
      spec:'CEFR A1 (Japanese elementary to early junior-high EFL level), 90-130 words',
      passage:'・語彙は基礎600〜800語程度のやさしい日常語のみを使い、難しい専門語・硬い抽象語（例：altruistic, saplings, nutrients, vital 等）は絶対に使わず日常語（for free, small trees, food and water, important 等）へ言い換えること。\n'
        +'・1文は原則10〜12語以内の短い文（SVO・現在形/過去形・can・基本のwhen/because/however程度）でスラスラ読める構成にし、関係代名詞や分詞構文・複雑な複文は避けること。\n'
        +'・"ve" の英英定義もCEFR A1の非常にやさしい単語で短い1文にすること。',
      quiz:'1) 問題文 "q" と選択肢 "o" も本文と同じCEFR A1のやさしい語彙・短い英文で書くこと（本文より難しい単語を問題や選択肢に使わない）。\n'
        +'2) 設問は本文の素直な内容理解（何が起きるか・なぜか・全体の要点）とし、意地悪なひっかけや難解な抽象推論は避けること。\n'
        +'3) 正解は本文の意味をやさしい英語で自然に表現し、誤答は本文の内容と明確に異なる分かりやすい選択肢にすること。'
    },
    b:{
      spec:'CEFR A2 (Japanese junior-high school EFL level), 140-190 words',
      passage:'・語彙は中学基礎〜標準（約1,500語）を中心とし、難解な学術語や高度な抽象語（C1級語彙）は使わず平易な英語へ言い換えること。\n'
        +'・文法は中学英語の範囲（because/when/if/although、不定詞、動名詞、受動態、基本の関係代名詞 who/which/that、比較）を自然に取り入れ、1文12〜18語程度にすること。\n'
        +'・"ve" の英英定義もCEFR A2の平易な中学英語1文で書くこと。',
      quiz:'1) 問題文 "q" と選択肢 "o" も本文と同じCEFR A2（中学英語レベル）の語彙・文法で書くこと。\n'
        +'2) 単語の単純な丸写し確認は避け、1〜2文から読み取れる理由・因果関係・対比・段落の要点を問うこと。\n'
        +'3) 正解は中学レベルの平易な言い換え（パラフレーズ）を用い、誤答は本文の一部と混同しやすい自然な選択肢にすること。'
    },
    c:{
      spec:'CEFR B1 (Japanese high school EFL level), 200-260 words',
      passage:'・語彙は高校レベル〜標準的な社会・教養語彙（約2,500〜3,500語）を適切に使用し、極端な専門論文調やC2級の稀な語は避けること。\n'
        +'・文法は高校英語の範囲（分詞の後置修飾、関係詞、複文、対比・譲歩・因果の論理構造）を含めた読み応えのある文章にすること。\n'
        +'・"ve" の英英定義もCEFR B1の簡潔な1文で書くこと。',
      quiz:'1) 問題文 "q" と選択肢 "o" も本文と同じCEFR B1（高校英語レベル）で書くこと。\n'
        +'2) 本文の単語をそのまま拾うだけの単純な事実確認は禁止し、複数文の情報を統合・論理推論して解く内容（因果関係、対比・トレードオフ、筆者の主張、条件など）にすること。\n'
        +'3) 正解は本文の表現をそのままコピーせず英語で言い換え（パラフレーズ）を行い、誤答は浅い読み方で引っかかるもっともらしい罠（因果の逆転、過度な一般化、条件の混同など）にすること。'
    }
  }[lv];
  const p = 'あなたは日本の英語学習者向けリーディング教材の執筆者です。'+G[g]+'をテーマに、指定レベルに厳密に合わせたオリジナルの英語コラム（'+lvCfg.spec+'）と読解クイズを作成してください。\n'
    +'【本文レベルの厳守ルール】\n'+lvCfg.passage+'\n'
    +'【言語厳守ルール】"t"（タイトル）、"b"（本文・段落間は空行区切り）、および "qs" の "q"（問題文）・"o"（選択肢A/B/C）・"en"（根拠となる本文の英文）はすべて100%自然な英語で書き、日本語を一切混ぜないこと。一方、"tr"（本文 "b" の全段落に対応する忠実で自然な日本語全文訳・段落間は空行区切り）、"v" の意味、"qs" の解説 "e"、"j"、"w" はすべて日本語で書くこと。\n'
    +'【クイズの質・レベルに関する厳守ルール】\n'
    +lvCfg.quiz+'\n'
    +'4) 外部知識は不要とし、本文の情報のみから一意に正解が導けること。\n'
    +'5) 解説 "e" には、本文のどの部分が根拠になるかと、誤答がなぜ間違いかを日本語で簡潔に明記すること。\n'
    +'6) 選択肢 "o" はアプリ側でランダムに並べ替えるため、各文字列の先頭に "A) "・"B. "・"1) " などの記号・番号を付けないこと。\n'
    +'マークダウン記号なしで純粋なJSONのみを返してください：\n'
    +'{"t":"English title","b":"English passage","tr":"本文全文の自然な日本語訳（段落間は空行区切り）","v":{"word":"日本語意味"},"ve":{"word":"Simple 1-sentence English definition"},"qs":[{"q":"English comprehension question","o":["English option A","English option B","English option C"],"a":0,"en":"Exact English evidence sentence(s) from the passage","e":"日本語解説（根拠と誤答の説明）"}],"j":"日本語背景解説(150字)","w":"現実社会やゲームとの関係を1〜2文"}\n'
    +'問題は3問、重要単語は4〜6語を含めること（"ve"は"v"と同じ重要単語のレベルに合った平易な英英定義を記載）。';
  try{
    const res = await callGeminiByTier({
      tier: useTier,
      bodyObj: {contents:[{parts:[{text:p}]}],generationConfig:{temperature:0.8,responseMimeType:'application/json'}},
      apiKey: k,
      timeoutMs: reqTimeout,
      isCancelled: ()=>isOfflineMode()
    });
    if(isOfflineMode())return;
    const d = res.data;
    const c = d?.candidates?.[0];
    const rawTx = (c?.content?.parts||[]).map(x=>x.text||'').join('');
    const parsed = parseGeminiJson(rawTx);
    if(!parsed)throw new Error('JSONパース失敗');
    const a = valid({...parsed,id:'g'+Date.now(),g,l:lv,src:['Gemini ('+res.model+')']},{enQs:true});
    if(!a)throw new Error('英語本文・Q&AチェックまたはJSON形式エラー');
    S.arts.push(a);
    save();
    $('sync').textContent = '✅ '+LV[lv]+'コラムの補充が完了しました（1/1・'+res.model+'）';
    toast(LV[lv]+'コラムの補充が完了しました！');
  }catch(e){
    if(isOfflineMode())return;
    const msg = e && e.name==='AbortError' ? ('タイムアウト('+(e.timeoutSec||Math.round(reqTimeout/1000))+'秒)') : (e && e.status ? 'HTTP '+e.status : (e && e.message ? e.message : '通信・キーエラー'));
    S.fail=Date.now();save();
    $('sync').textContent = 'Gemini補充に失敗しました（'+msg+'）';
    toast('補充失敗：'+msg);
  }finally{
    busy=false;
    updateGeminiCooldownUI();
  }
}
async function refill(){
  if(isOfflineMode()){$('sync').textContent='✈️ オフラインモード中（AP無限・ローカル動作／APIキーは保持中）';updateGeminiCooldownUI();return}
  const k=key();if(!k){$('sync').textContent='⚙️設定でAPIキーを登録すると、新コラム生成・Gemini完全新規戦略立案・詳細助言が使えます。';updateGeminiCooldownUI();return}
  const curSync=$('sync').textContent||'';
  if(!curSync||curSync.startsWith('✈️')||curSync.startsWith('⚙️'))$('sync').textContent='🌐 オンラインモード（Gemini連携ON）';
  updateGeminiCooldownUI();
}
function saveKey(){const v=$('ki').value.trim();if(!v)return;try{localStorage.setItem('dw_key',v)}catch(e){toast('APIキーの保存に失敗しました（ブラウザ保存不可）');return}$('ki').value='';render();refill();toast('APIキーを保存しました')}
function delKey(){try{localStorage.removeItem('dw_key')}catch(e){toast('APIキーの削除に失敗しました（ブラウザ保存不可）');return}render();refill();toast('APIキーを削除しました')}
function resetW(skipConfirm){
  if(skipConfirm||confirm('世界シミュレーションをリセットしますか？（学習記録・知識・APIキー・ストックメディアは残ります）')){
    const d=DEF();
    applyRegime(d);
    for(const k in d)if(!PRESERVED_ON_RESET.has(k))S[k]=d[k];
    S.techGap=myTech()-worldAvgTech();
    S.co2Cap=+(S.co2Total/Math.max(0.4,S.gdp/100)).toFixed(1);
    pushSeries();
    worldSessionId++;mioSeq++;
    bakiAskHistory=[];bakiAskDraft='';stratState=null;
    lastRebuttalDraft={problem:'',cause:'',choice:'',planB:''};activeRebuttalRound=null;lastGeminiQuestion='';
    $('md').classList.remove('on');$('gameover').classList.remove('on');save();
    toast('世界をリセットしました（新しい整合的ランダム国情を生成）');
  }
}

/* ===== 遅効性キュー投入 ===== */
function enqueueLag(from,to,delta,lag,note,kind){
  S.lagQueue.push({due:S.turn+lag,from,to,delta,note,kind:kind||''});
}

/* ===== 行動（実行ごとにAP-1・信認・継続投資・多国間外交波及） ===== */
function act(type,i){
  if(S.over)return;
  const off=isOfflineMode();
  if(!off && S.ap<1){toast('行動力(⚡)不足：英語クイズを解いて⚡+5を獲得しよう');return}
  if(type==='txu'&&S.taxRate>=30){toast('税率は上限(30%)に達しています');return}
  if(type==='txd'&&S.taxRate<=2){toast('税率は下限(2%)に達しています');return}
  if(type==='ru'&&S.rate>=10){toast('政策金利は上限(10%)に達しています');return}
  if(type==='rd'&&S.rate<=0){toast('政策金利は下限(0%)に達しています');return}
  const cost={wnd:20,fac:24,res:resCost(),ru:0,rd:0,sb:15,trd:0,clm:10,trf:0,txu:0,txd:0,edu:eduCost()}[type]||0;
  if(S.tre<cost){toast('国庫不足（必要:'+mnt(cost)+' / 現金があれば市場・財政から国債発行できます）');return}
  S.tre-=cost;if(!off)S.ap--;const a=i?S.ai[i-1]:null,nm=REG[i].n;
  const cfKind={wnd:'inv',fac:'inv',res:'inv',edu:'inv',clm:'inv',sb:'op'}[type]||'';
  if(cost>0&&cfKind)addCF(cfKind,-cost);
  const lowCredPen=S.cred<45;
  const prevCrit=snapCritical();
  const smNow=calcStructuralMetrics();
  let credWarn='';

  if(type==='wnd'){
    const prevRen=S.renRatio;
    S.wind++;S.co2Total=calcCo2Total();S.renRatio=calcRenRatio();
    S.wc=Math.max(0,S.wc-1);S.happy=Math.min(100,S.happy+2);
    const renDiff=S.renRatio-prevRen;
    enqueueLag('wind','co2Total',-1,1,'再エネ稼働によるCO₂削減効果(-1Mt/T)');
    log('{WM}再エネ建設($20)：再エネ比'+prevRen+'%→'+S.renRatio+'%(+'+renDiff+'%)・エネ自給耐性↑・SOL追い風');
    toast('再エネ施設を建設！再エネ比率 '+prevRen+'%→'+S.renRatio+'%（資源ショック耐性↑）');
  }
  if(!S.hidden)S.hidden=genHidden();
  if(!S.stats)S.stats=DEF_STATS();
  const h=S.hidden;
  if(type==='fac'){
    S.fac++;S.co2Total=calcCo2Total();S.renRatio=calcRenRatio();S.wc+=2;
    const utilScore=(S.gdpGrowth>=1.0?1:0)+(S.sent>=45?1:0)+(S.techGap>=-5?1:0);
    const satRisk=(S.fac>=4 && S.prod<104+S.fac*4);
    let overProb=utilScore<=1?0.68:utilScore===2?0.26:(satRisk?0.36:0.10);
    if(smNow.supplyGap>5)overProb=Math.max(0.05,overProb-0.28);
    if(S.vol>=35)overProb=Math.min(0.85,overProb+0.16);
    if(Math.random()<overProb){
      S.gdp+=4;S.growthTempAdj=+((S.growthTempAdj||0)+0.15).toFixed(2);S.gdpGrowth=Math.min(8,+(S.gdpGrowth+0.15).toFixed(2));
      S.sent=Math.max(10,S.sent-2);
      S.stats.overcap=(S.stats.overcap||0)+1;
      recordTrace('工場の過剰設備', '需要・期待不足または高ボラ('+Math.round(S.vol)+')で稼働率低迷（GDP+4のみ・CO₂'+S.co2Total+'Mt・維持費発生）');
      log('⚠️過剰設備：稼働率低迷（GDP+4のみ・CO₂'+S.co2Total+'Mtと維持費は発生）');
      toast('⚠️ 過剰設備！稼働率が伸びずCO₂と維持費が重荷に');
    }else{
      S.gdp+=12;S.growthTempAdj=+((S.growthTempAdj||0)+0.6).toFixed(2);S.gdpGrowth=Math.min(8,+(S.gdpGrowth+0.6).toFixed(2));
      enqueueLag('fac','prod',4,2,'工場稼働に伴う習熟効果');
      log('🏭工場建設($24)：供給力拡充・順調稼働 GDP+12・CO₂'+S.co2Total+'Mt（AUT追い風）');toast('工場を建設！供給能力とGDP成長を強化');
    }
  }
  if(type==='res'){
    const prodGain=S.resLv>=5 ? Math.max(5, Math.round(12 - (S.resLv-4)*1.2)) : 12;
    S.resLv=+(S.resLv+1).toFixed(1);S.gdp+=4;
    enqueueLag('resLv','prod',prodGain,3,'研究開発の遅効性生産性向上','rd');
    log('🔬研究投資：ラボLv'+S.resLv+'（コスト'+mnt(cost)+'・毎T運営維持費増・3T後に成果判明）');toast('研究投資！Lv'+S.resLv+'（毎ターン維持費増・3T後に成果判明）');
  }
  if(type==='edu'){
    const prodGain=S.eduLv>=5 ? Math.max(4, Math.round(8 - (S.eduLv-4.5)*1.0)) : 8;
    const giniCut=S.eduLv>=5 ? -0.02 : -0.03;
    S.eduLv=+(S.eduLv+0.5).toFixed(1);
    enqueueLag('eduLv','gini',giniCut,3,'教育による所得格差緩和（遅効性）');
    enqueueLag('eduLv','prod',prodGain,3,'人的資本蓄積による生産性向上','edu');
    log('🎓教育投資：Lv'+S.eduLv.toFixed(1)+'（コスト'+mnt(cost)+'・毎T運営維持費増・3T後に成果判明）');toast('教育投資！Lv'+S.eduLv.toFixed(1)+'（毎ターン維持費増・3T後に成果判明）');
  }
  if(type==='ru'){
    if(S.polHist.rateDir==='down' && S.turn-S.polHist.rateTurn<=2){
      const cp=Math.round(12*h.credSens);
      S.cred=Math.max(0,S.cred-cp);credWarn='⚠️ 金融政策の急反転で信認-'+cp+'！';
      recordTrace('政策急反転(金融)', '利下げ2T以内の利上げにより信認-'+cp+'（現在信認'+Math.round(S.cred)+'）');
      log('⚠️政策ブレ警告：利下げ直後の利上げで信認-'+cp);
    }
    S.polHist.rateDir='up';S.polHist.rateTurn=S.turn;
    const hpPen=lowCredPen?4:2;
    const fxMove=Math.max(2,Math.round(5*(1-S.pricedInRate*0.55)));
    const pricedNote=S.pricedInRate>=0.5?'（市場織込済で円高幅縮小）':'';
    S.pricedInRate=Math.max(0,+(S.pricedInRate-0.65).toFixed(2));
    S.rate=Math.min(10,+(S.rate+0.5).toFixed(2));
    S.fx=Math.max(110,S.fx-fxMove);S.vol=Math.min(85,S.vol+4);S.happy=Math.max(0,S.happy-hpPen);
    const rrAfter=S.rate - S.inf;
    const rrScale=rrAfter>=0.5?1.15:(rrAfter>=-0.8?0.85:0.55);
    const infCut=+(-0.9 * h.rateInfEff * rrScale * (S.infAnchored?1.0:0.65)).toFixed(2);
    enqueueLag('rate','inf',infCut,2,'利上げによる物価抑制（2T遅効・実質金利反映）');
    enqueueLag('rate','gdpGrowth',rrAfter>=1.0?-0.55:-0.35,2,'利上げによる景気減速（2T遅効）');
    log('🏦利上げ：金利'+S.rate+'%（実質'+(rrAfter>=0?'+':'')+rrAfter.toFixed(1)+'%・円高-'+fxMove+'円'+pricedNote+'）');
    toast(credWarn || ('利上げ！実質金利'+(rrAfter>=0?'+':'')+rrAfter.toFixed(1)+'%・円高-'+fxMove+'円'+pricedNote));
  }
  if(type==='rd'){
    if(S.polHist.rateDir==='up' && S.turn-S.polHist.rateTurn<=2){
      const cp=Math.round(12*h.credSens);
      S.cred=Math.max(0,S.cred-cp);credWarn='⚠️ 金融政策の急反転で信認-'+cp+'！';
      recordTrace('政策急反転(金融)', '利上げ2T以内の利下げにより信認-'+cp+'（現在信認'+Math.round(S.cred)+'）');
      log('⚠️政策ブレ警告：利上げ直後の利下げで信認-'+cp);
    }
    if(S.pricedInRate>=0.5){
      const cp=Math.round(5*h.credSens);
      S.fx=Math.min(190,S.fx+4);S.vol=Math.min(90,S.vol+5);S.cred=Math.max(0,S.cred-cp);
      credWarn=credWarn || ('⚠️ 利上げ織込に反する利下げで市場動揺（信認-'+cp+'）');
      recordTrace('サプライズ利下げ', '利上げ織り込み局面での利下げにより信認-'+cp+'・円安・ボラ拡大');
      log('⚠️市場サプライズ：利上げ織り込み局面での利下げにより円安・ボラ拡大');
    }
    S.polHist.rateDir='down';S.polHist.rateTurn=S.turn;
    S.rate=Math.max(0,+(S.rate-0.5).toFixed(2));
    const sentMult=S.sent<40?0.55:1.0;
    S.fx=Math.min(190,S.fx+5);const rdBoost=+(0.3*sentMult).toFixed(2);S.growthTempAdj=+((S.growthTempAdj||0)+rdBoost).toFixed(2);S.gdpGrowth=+(S.gdpGrowth+rdBoost).toFixed(2);S.sent=Math.min(95,S.sent+4);
    const infPush=+(0.8 * (0.75 + 0.35*h.fxInfPass)).toFixed(2);
    enqueueLag('rate','inf',infPush,2,'利下げによるインフレ圧力（2T遅効）');
    log('🏦利下げ：金利'+S.rate+'%（円安・期待↑'+(sentMult<1?'・低期待で景気効果減衰':'')+'）');
    toast(credWarn || ('利下げ！円安・期待↑'+(sentMult<1?'（低期待のため成長効果減衰）':'（物価圧は2T後に波及）')));
  }
  if(type==='sb'){
    if(S.debtRatio>160){
      const cp=Math.round(8*h.credSens);
      S.cred=Math.max(0,S.cred-cp);credWarn='⚠️ 高債務下での財政拡張（トラス・ショック）信認-'+cp+'！';
      recordTrace('高債務下の補助金(トラス・ショック)', '債務'+Math.round(S.debtRatio)+'%での補助金により信認-'+cp);
      log('⚠️財政規律警告：債務160%超での補助金により信認-'+cp);
    }
    S.happy=Math.min(100,S.happy+9);S.debtRatio=Math.min(260,S.debtRatio+5);S.inf=Math.min(15,+(S.inf+0.3).toFixed(2));
    log('💸補助金支給：幸福+9%・債務比+5%・物価+0.3%');
    toast(credWarn || '補助金支給！幸福+9%（債務比率も上昇）');
  }
  if(type==='txu'){
    if(S.polHist.taxDir==='down' && S.turn-S.polHist.taxTurn<=2){
      const cp=Math.round(12*h.credSens);
      S.cred=Math.max(0,S.cred-cp);credWarn='⚠️ 税制方針の急反転で信認-'+cp+'！';
      recordTrace('政策急反転(税制)', '減税2T以内の増税により信認-'+cp+'（現在信認'+Math.round(S.cred)+'）');
      log('⚠️政策ブレ警告：減税直後の増税で信認-'+cp);
    }
    S.polHist.taxDir='up';S.polHist.taxTurn=S.turn;
    const hpPen=lowCredPen?9:6;
    S.taxRate=Math.min(30,S.taxRate+2);S.debtRatio=Math.max(40,S.debtRatio-3);S.happy=Math.max(0,S.happy-hpPen);
    enqueueLag('taxRate','gdpGrowth',-0.35,1,'増税による消費・投資抑制(1T後)');
    log('🧾増税(税率'+S.taxRate+'%・国庫コスト$0)：税収↑・債務比-3%・幸福-'+hpPen+'%・1T後成長抑制');
    toast(credWarn || ('増税！税率'+S.taxRate+'%（幸福-'+hpPen+'%'+(lowCredPen?'・低信認で反発増':'')+'）'));
  }
  if(type==='txd'){
    if(S.polHist.taxDir==='up' && S.turn-S.polHist.taxTurn<=2){
      const cp=Math.round(12*h.credSens);
      S.cred=Math.max(0,S.cred-cp);credWarn='⚠️ 税制方針の急反転で信認-'+cp+'！';
      recordTrace('政策急反転(税制)', '増税2T以内の減税により信認-'+cp+'（現在信認'+Math.round(S.cred)+'）');
      log('⚠️政策ブレ警告：増税直後の減税で信認-'+cp);
    }
    if(S.debtRatio>160){
      const cp=Math.round(8*h.credSens);
      S.cred=Math.max(0,S.cred-cp);credWarn='⚠️ 高債務下での減税（トラス・ショック）信認-'+cp+'！';
      recordTrace('高債務下の減税(トラス・ショック)', '債務'+Math.round(S.debtRatio)+'%での減税により信認-'+cp);
      log('⚠️財政規律警告：債務160%超での減税により信認-'+cp);
    }
    S.polHist.taxDir='down';S.polHist.taxTurn=S.turn;
    const sentMult=S.sent<40?0.5:1.0;
    S.taxRate=Math.max(2,S.taxRate-2);S.happy=Math.min(100,S.happy+5);S.debtRatio=Math.min(260,S.debtRatio+4);S.sent=Math.min(95,S.sent+3);
    enqueueLag('taxRate','gdpGrowth',+(0.4*sentMult).toFixed(2),1,'減税による可処分所得増(1T後)');
    enqueueLag('taxRate','inf',0.3,1,'減税による需要喚起・物価圧(1T後)');
    log('🏷減税(税率'+S.taxRate+'%)：幸福+5%・債務増'+(sentMult<1?'・低期待で成長効果半減':'・1T後成長↑/物価↑'));
    toast(credWarn || ('減税！税率'+S.taxRate+'%'+(sentMult<1?'（低期待のため成長効果減衰）':'（幸福+5%・景気刺激）')));
  }
  if(type==='trd'){
    setRel(0,i,1);a.money+=6;S.tre+=8;addCF('op',8);S.tradeBal+=4;S.gdp+=3;
    const rivals=[];
    for(let j=1;j<=4;j++){
      if(j!==i && S.relM[i][j]<=-2){setRel(0,j,-1);rivals.push(REG[j].n)}
    }
    const rMsg=rivals.length?'（対立する'+rivals.join('・')+'が警戒し関係-1）':'';
    log(nm+'と貿易協定：相互に利益(自国+8・'+nm+'+6)'+rMsg);
    toast(nm+'と貿易協定！'+rMsg);
  }
  if(type==='clm'){
    setRel(0,i,1);a.money=Math.max(10,a.money-6);S.wc=Math.max(0,S.wc-2);
    if(i===2)setRel(0,2,1);
    log(nm+'と気候協定（双方で対策費負担・世界CO₂-2）');toast(nm+'と気候協定を締結');
  }
  if(type==='trf'){
    setRel(0,i,-2);a.money=Math.max(10,a.money-14);S.tre+=6;addCF('op',6);S.tariff=Math.min(40,S.tariff+3);
    enqueueLag('tariff','inf',0.5,1,'関税転嫁による輸入物価上昇');
    log(nm+'に関税：国庫+6・'+nm+'資金-14・対'+nm+'関係-2・物価↑圧力');toast(nm+'に関税発動（相手国打撃・関係悪化・次T物価↑）');
  }
  S.co2Cap=+(S.co2Total/Math.max(0.4,S.gdp/100)).toFixed(1);
  checkThresholdTraces(prevCrit);
  save();
  if(type==='ru'||type==='rd')openPredPrompt(type,type==='ru'?'利上げ':'利下げ','inf','インフレ率',2);
  else if(type==='res'||type==='edu')openPredPrompt(type,type==='res'?'研究投資':'教育投資','prod','生産性指数',3);
  else if(type==='txu'||type==='txd')openPredPrompt(type,type==='txu'?'増税':'減税','gdpGrowth','GDP成長率',1);
}

function trade(s,side){
  if(S.over)return;const x=S.st[s];
  if(side>0){if(S.cash<x.p){toast('現金不足：学習で給与を稼ぐか配当を待とう');return}S.cash-=x.p;x.q++}
  else{if(x.q<1)return;x.q--;S.cash+=x.p}
  save();
}

/* ===== 毎ターンの国際情勢ダイナミクス（他国同士の対立・協調・経済波及） ===== */
function adjAiMoney(idx,delta){
  S.ai[idx].money=Math.max(25,Math.round(S.ai[idx].money+delta));
}

function simulateGeopolitics(){
  S.oilShock=0;
  const roll=Math.random();
  let ev=null;
  if(roll<0.20){
    setRel(1,2,-1);
    adjAiMoney(0,-16); adjAiMoney(1,-14);
    S.ai[0].lastAct='欧州のEV・工業品関税に対し報復関税を発動（輸出打撃 -$16）';
    S.ai[1].lastAct='中国製工業品へ追加関税を課し域内産業を保護（摩擦コスト -$14）';
    S.vol=Math.min(85,S.vol+5);
    if(S.relM[0][2]>=2){S.tradeBal+=2;ev={t:'🌐 中欧の貿易摩擦が激化',b:'中国(-$16)と欧州(-$14)が互いに追加関税を発動し双方の経済に打撃。欧州と友好な日本には代替輸出の追い風(+2)が生じました。'}}
    else{S.tradeBal-=2;ev={t:'🌐 中欧の貿易摩擦で世界需要が減速',b:'中国(-$16)と欧州(-$14)の関税合戦が激化。サプライチェーン混乱により日本の貿易収支(-2)にも下押し圧力がかかりました。'}}
  }else if(roll<0.40){
    const oilCut=(S.relM[0][3]<=-1 || S.relM[2][3]<=-1 || Math.random()<0.52);
    if(oilCut){
      S.oilShock=1;
      const oilVuln=Math.max(0.45, 1.45 - Math.min(0.95, S.renRatio/95));
      const infHit=+(0.55*oilVuln).toFixed(2);
      const fxHit=Math.max(2,Math.round(4*oilVuln));
      const treHit=Math.round(Math.max(0,(45-S.renRatio)*0.15));
      adjAiMoney(2,18); adjAiMoney(0,-10); adjAiMoney(1,-10); adjAiMoney(3,-8);
      S.ai[2].lastAct='原油の協調減産で国際価格を引き上げ（資源収入 +$18）';
      S.inf=Math.min(14,+(S.inf+infHit).toFixed(2));
      S.fx=Math.min(190,S.fx+fxHit);
      if(treHit>0){S.tre-=treHit;addCF('op',-treHit);}
      if(S.renRatio<35)recordTrace('低再エネで原油高ダメージ増幅', `再エネ比率${Math.round(S.renRatio)}%のため原油減産で物価+${infHit}%・円安+${fxHit}円`+(treHit>0?`・歳出-${mnt(treHit)}`:''));
      ev={t:'🛢 中東が原油減産を実施（資源高・SOL追い風）',b:`中東(+$18)が減産し原油高騰。再エネ比率${Math.round(S.renRatio)}%の日本は物価+${infHit}%・円安+${fxHit}円`+(treHit>0?`・燃料補助負担-${mnt(treHit)}`:'（高再エネで被害軽減）')+'の影響を受けました。'};
    }else{
      S.oilShock=-1;
      adjAiMoney(2,-18); adjAiMoney(0,8); adjAiMoney(1,7); adjAiMoney(3,8);
      S.ai[2].lastAct='世界需要の鈍化と増産競争で原油価格が下落（資源収入 -$18）';
      setRel(3,1,1);setRel(3,4,1);
      S.inf=Math.max(-1.0,+(S.inf-0.25).toFixed(2));
      ev={t:'🛢 国際原油価格が下落（中東減収・輸入国に追い風）',b:'原油安により資源国の中東は減収(-$18)となった一方、輸入国の調達コストが改善し日本の物価上昇圧力もやや緩和しました。'};
    }
  }else if(roll<0.58){
    // 欧州CBAM：GDPあたり排出原単位(co2Cap)基準へ変更
    const ci=+(S.co2Total/Math.max(0.4,S.gdp/100)).toFixed(1);
    S.co2Cap=ci;
    adjAiMoney(0,-12);
    adjAiMoney(1,9);
    S.ai[1].lastAct='炭素国境調整措置(CBAM)を強化し高排出原単位の輸入品に課税（税収 +$9）';
    S.ai[0].lastAct='欧州のCBAM課税により重工業品の対欧輸出が減少（-$12）';
    if(ci>=20){
      S.tradeBal-=4;
      recordTrace('排出原単位CBAM打撃', `排出原単位${ci}Mt/GDP100（基準20以上）により欧州CBAMで貿易収支-4`);
      ev={t:'🌿 欧州CBAM強化：高排出原単位に輸出ペナルティ',b:`欧州(+$9)が排出原単位基準のCBAMを厳格化。排出原単位${ci}Mt/GDP100（20以上）の日本は輸出打撃(貿易収支-4)を受けました。`};
    }else{
      S.tradeBal+=3;setRel(0,2,1);
      ev={t:'🌿 欧州CBAM強化：低炭素効率の日本製品が優位に',b:`欧州(+$9)が炭素効率基準を厳格化。排出原単位${ci}Mt/GDP100（20未満）の日本企業は優位に立ち貿易収支(+3)が改善しました。`};
    }
  }else if(roll<0.76){
    if(Math.random()<0.5){
      setRel(4,2,1);setRel(4,1,-1);
      adjAiMoney(1,-12); adjAiMoney(3,-10); adjAiMoney(0,-8);
      S.ai[3].techProg+=45; S.ai[1].techProg+=35;
      S.ai[3].lastAct='欧州と先端IT・半導体へ共同投資（投資負担 -$10・研究加速）';
      S.ai[1].lastAct='インドとの次世代技術同盟へ出資（投資負担 -$12）';
      ev={t:'💻 欧州・インドが先端技術同盟へ共同投資',b:'欧州(-$12)とインド(-$10)が巨額の共同開発投資を実施し研究蓄積が大きく前進。対抗陣営の中国(-$8)は受注減の影響を受けました。'};
    }else{
      adjAiMoney(0,-20);
      S.ai[0].techProg+=55;
      S.ai[0].lastAct='巨額の国家補助金でAI・次世代製造へ集中投資（財政負担 -$20）';
      ev={t:'🤖 中国が次世代製造・AIへ巨額の国家投資',b:'中国が財政資金(-$20)を投じて技術開発を加速。すぐには結果が出ませんが、数ターン後に技術力が一段階引き上がる見込みです。'};
    }
  }else{
    const pickIdx=Math.floor(Math.random()*4);
    if(pickIdx===0){
      adjAiMoney(0,-22); S.ai[0].gdp=Math.max(55,S.ai[0].gdp-3);
      S.ai[0].lastAct='不動産・過剰設備のバランスシート調整で景気減速（-$22）';
      ev={t:'📉 中国で不動産・過剰設備の調整が長期化',b:'国内の過剰投資の反動で中国経済が減速し資金が大きく減少(-$22)。アジア圏の景気にも慎重論が広がっています。'};
    }else if(pickIdx===1){
      adjAiMoney(1,-18); S.ai[1].gdp=Math.max(50,S.ai[1].gdp-2);
      S.ai[1].lastAct='エネルギー転換コストと域内景気停滞で財政負担増（-$18）';
      ev={t:'📉 欧州でエネルギー転換コストと景気停滞が重荷に',b:'規制対応とエネルギー高の余波で欧州の成長が鈍化し資金減少(-$18)。域内企業の競争力維持が課題となっています。'};
    }else if(pickIdx===2){
      adjAiMoney(2,-24);
      S.ai[2].lastAct='脱炭素シフトによる将来需要懸念と大型開発費で資金減（-$24）';
      ev={t:'📉 中東で脱炭素対応の巨大投資と歳入減が重なる',b:'世界的な再エネ拡大と国内の産業多角化プロジェクト費用の膨張により、中東の資金余力が大きく減少(-$24)しました。'};
    }else{
      adjAiMoney(3,-16);
      S.ai[3].lastAct='急成長に伴うインフラ投資負担と国内インフレ対策で支出増（-$16）';
      ev={t:'📉 インドでインフラ整備費と物価対策支出が膨張',b:'急拡大する経済を支えるインフラ投資と補助金負担が重なり、インドの資金が一時減少(-$16)しました。'};
    }
  }
  if(ev){
    S.geoLog.unshift({n:S.turn,t:ev.t,b:ev.b});
    S.geoLog=S.geoLog.slice(0,30);
    news(ev.t,ev.b,true);
  }
}

function triggerComplexEvent(){
  const dueIdx=S.pendingTags.findIndex(x=>x.due<=S.turn);
  if(dueIdx>=0){
    const pt=S.pendingTags.splice(dueIdx,1)[0];
    if(pt.g==='eco'){
      S.inf=Math.min(15,+(S.inf+0.9).toFixed(2));S.vol=Math.min(80,S.vol+6);
      news('🎯【知識伏線】インフレ期待の上振れ','学んだ「'+pt.t+'」が現実化。市場のボラティリティが上昇し、物価に上昇圧力がかかりました。');
      return;
    }else if(pt.g==='env'){
      S.wc=Math.min(100,S.wc+3);S.happy=Math.max(0,S.happy-4);
      news('🎯【知識伏線】気候変動の閾値警告','学んだ「'+pt.t+'」の懸念が顕在化。異常気象リスクで再エネ・蓄電の重要性が増しています。');
      return;
    }else if(pt.g==='his'||pt.g==='pol'){
      S.tariff=Math.min(40,S.tariff+2);S.tradeBal-=3;
      news('🎯【知識伏線】保護主義と規制の議論','学んだ「'+pt.t+'」に関連し、国際的な規制・関税議論が活発化しました。');
      return;
    }else if(pt.g==='sci'||pt.g==='spc'){
      S.prod=+(S.prod+2).toFixed(1);S.sent=Math.min(95,S.sent+3);
      news('🎯【知識伏線】先端技術・生産性トレンド','学んだ「'+pt.t+'」の領域で技術応用が進み、生産性(+2)と市場期待(+3)に追い風が生じました。');
      return;
    }else if(pt.g==='psy'||pt.g==='cul'){
      S.sent=Math.min(95,S.sent+4);S.happy=Math.min(100,S.happy+3);
      news('🎯【知識伏線】社会心理・ソフトパワーの波及','学んだ「'+pt.t+'」への注目が高まり、国民幸福度(+3%)と市場期待(+4)が押し上げられました。');
      return;
    }else if(pt.g==='soc'||pt.g==='med'){
      S.gini=Math.max(0.20,+(S.gini-0.01).toFixed(3));S.happy=Math.min(100,S.happy+2);
      news('🎯【知識伏線】社会保障・労働環境の改善議論','学んだ「'+pt.t+'」の知見が広がり、格差(-0.01)と生活安心感(幸福+2%)に改善の動きが出ました。');
      return;
    }else{
      S.tradeBal+=2;S.renRatio=Math.min(98,S.renRatio+1);
      news('🎯【知識伏線】資源・生態系サプライチェーン見直し','学んだ「'+pt.t+'」の視点から供給網の効率化が進み、貿易収支(+2)に追い風が吹きました。');
      return;
    }
  }
  if(S.wc>=70){
    S.happy=Math.max(0,S.happy-8);S.gdpGrowth=Math.max(-4.5,+(S.gdpGrowth-0.7).toFixed(2));S.vol=Math.min(85,S.vol+8);
    news('🚨【ティッピングポイント】世界CO₂閾値突破','累積CO₂が70を超え、非線形な気候ショックが発生。成長率と幸福度が急低下しました。');
  }else if(S.debtRatio>=160 && Math.random()<.72){
    S.rate=Math.min(10,+(S.rate+0.5).toFixed(2));S.sent=Math.max(10,S.sent-7);
    news('📉 財政信認リスク台頭（国債売り）','債務対GDP比が'+Math.round(S.debtRatio)+'%に達し、国債利回りが急騰。利払い負担が膨らんでいます。');
  }else if(S.techGap<=-10 && Math.random()<.75){
    S.tradeBal-=3;S.happy=Math.max(0,S.happy-3);
    news('🏢 技術敗北・日本企業の輸出シェア低下','世界平均より技術力が'+Math.abs(S.techGap)+'pt遅れており、海外市場で競争負けが発生。教育・研究投資が急務です。');
  }else if(S.inf>=4.2 && Math.random()<.7){
    S.sent=Math.max(10,S.sent-6);S.happy=Math.max(0,S.happy-5);
    news('⚠️ インフレ定着・生活費危機','物価上昇率が'+S.inf.toFixed(1)+'%と高止まりし、実質賃金の低下に不満が高まっています。');
  }
}

/* ===== ターン進行（v20：実質金利・r-g・実質賃金・薄い5指標実体接続・株4銘柄差別化） ===== */
function endTurn(){
  if(S.over)return;
  const prevCrit=snapCritical();
  const prevInf=S.inf, prevDebt=S.debtRatio, prevGrowth=S.gdpGrowth, prevFx=S.fx;
  S.turn++;

  if(!S.hidden)S.hidden=genHidden();
  if(!S.stats)S.stats=DEF_STATS();
  if(!Array.isArray(S.hypoLog))S.hypoLog=[];
  const h=S.hidden;

  // 1. 遅効キューの発現（高ボラティリティ時はR&D成功率が低下）
  const fired=[];
  const nextLag=[];
  const lagAdj={gdpGrowth:0};
  S.lagQueue.forEach(item=>{
    if(item.due<=S.turn){
      let actualDelta=item.delta;
      let label=item.note;
      if(item.kind==='rd'||item.kind==='edu'){
        const volDrag=S.vol>=35?0.06:0;
        const breakProb=Math.min(0.36,Math.max(0.08,0.16*h.rdSuccessBias + (S.eduLv-1)*0.025 - volDrag));
        const delayProb=Math.min(0.46,Math.max(0.10,0.28/h.rdSuccessBias - (S.eduLv-1)*0.025 + volDrag));
        const roll=Math.random();
        if(roll<breakProb){
          actualDelta=Math.round(item.delta*1.5);
          S.stats.rdBreak=(S.stats.rdBreak||0)+1;
          label='🚀ブレイクスルー：'+item.note+'(+'+actualDelta+')';
          recordTrace('研究・教育ブレイクスルー', item.note+'が1.5倍成果（生産性+'+actualDelta+'）');
          news('🚀 技術ブレイクスルー達成！',item.note+'が想定を上回る成果(生産性+'+actualDelta+')を生みました。');
        }else if(roll<breakProb+delayProb){
          S.stats.rdDelay=(S.stats.rdDelay||0)+1;
          if(Math.random()<0.5){
            nextLag.push({...item,due:S.turn+1,delta:Math.max(2,Math.round(item.delta*0.7)),kind:'rd_retried',note:item.note+'（遅延後実用化）'});
            fired.push('⚠️研究難航・1T遅延：'+item.note);
            recordTrace('研究・教育難航(遅延)', item.note+'が1ターン遅延（効果70%へ縮小）');
            return;
          }else{
            actualDelta=Math.max(2,Math.round(item.delta*0.35));
            label='⚠️研究難航：'+item.note+'が想定下振れ(+'+actualDelta+')';
            recordTrace('研究・教育難航(下振れ)', item.note+'が想定下振れ（生産性+'+actualDelta+'）');
          }
        }
      }
      if(typeof S[item.to]==='number'){
        S[item.to]=+(S[item.to]+actualDelta).toFixed(3);
        if(item.to==='co2Total')S.co2LagBonus=Math.max(-100,+((S.co2LagBonus||0)+actualDelta).toFixed(2));
        else if(Object.prototype.hasOwnProperty.call(lagAdj,item.to))lagAdj[item.to]+=actualDelta;
      }
      fired.push(label);
    }else{
      nextLag.push(item);
    }
  });
  S.lagQueue=nextLag;
  if(fired.length)log('⏳遅効効果: '+fired.slice(0,2).join(' / '));

  // 2. 他国AIの財政収支・設備投資・段階的な技術進歩
  S.ai.forEach((a,idx)=>{
    const rev=Math.round(a.gdp*0.19 + a.fac*2.6 + a.wind*0.9 + (idx===2?6:0));
    const exp=Math.round(6 + S.turn*0.24 + a.fac*1.9 + a.wind*1.0 + (S.wc>=65?6:0));
    const swing=Math.round(Math.random()*14-7);
    a.money=Math.max(25,Math.round(a.money + rev - exp + swing));
    a.gdp=Math.max(50,Math.round(a.gdp + (rev>=exp?1.3:-0.3) + a.fac*0.3));

    if(a.money>=135 && Math.random()<.26){a.fac++;a.money-=26;a.co2+=3}
    else if(a.money>=125 && Math.random()<.28){a.wind++;a.money-=22;a.co2=Math.max(4,a.co2-2)}

    const progBase=(idx===0?29:idx===1?28:idx===3?31:20);
    const progBonus=a.money>=100 ? 6 : -5;
    a.techProg=(a.techProg||0) + Math.max(12, progBase + progBonus);
    if(a.techProg>=100){
      a.techProg-=100;
      const step=(idx===2?3:5);
      a.tech=+(a.tech+step).toFixed(1);
      a.money=Math.max(25,a.money-12);
      a.lastAct=REG[idx+1].n+'の長期研究が結実し技術力が段階的に向上(+'+step+'pt)';
    }
  });

  // 3. 国際情勢イベントの実行
  simulateGeopolitics();

  // 4. 技術競争力＆国内実装シナジー（緩やかな上乗せのみ。硬いキャップ無し）
  S.techGap=myTech()-worldAvgTech();
  const implSyn=(S.fac>=2 && S.resLv>=1.5)?0.22:0;
  const compTradeAdj=Math.max(-7,Math.min(7,Math.round(S.techGap*0.32))) + (implSyn>0?1:0);
  const compGrowthAdj=Math.max(-1.2,Math.min(1.0,+(S.techGap*0.045).toFixed(2))) + implSyn;

  // 5. 株式配当収入（v20：株保有による実体経済バフは廃止）
  const div=calcDividend();
  if(div>0){S.cash+=div;log('💹株式配当収入：現金+'+mnt(div))}

  // 6. 非線形マクロ（実質金利・債務2次リスク・貿易構造為替・再エネ安保・供給制約）
  const lowCred=S.cred<45;
  let quadRisk=0;
  if(S.debtRatio>145){
    const ex=(S.debtRatio-145)/25;
    quadRisk=ex*ex;
    const rateAdd=Math.min(0.75,+(0.12*quadRisk*h.credSens).toFixed(2));
    if(rateAdd>=0.05)S.rate=Math.min(10,+(S.rate+rateAdd).toFixed(2));
  }
  if(lowCred){
    S.rate=Math.min(10,+(S.rate+0.25*h.credSens).toFixed(2));
  }

  // 実質金利と緩やかな貿易収支フィードバックによる為替変動（vol単独の円安ドリフトは入れない）
  const preRealRate=S.rate - S.inf;
  const tradeFxDrift=Math.max(-2.2,Math.min(2.2, -S.tradeBal*0.14));
  const fxJitter=lowCred ? (Math.random()*14-5) : (Math.random()*8-3.5);
  const fxDelta=Math.round(
    fxJitter
    + (preRealRate<-0.8?2.5:preRealRate>1.4?-2.5:0)
    + tradeFxDrift
    + (S.debtRatio>=150?2+quadRisk:0)
    + (lowCred?3:0)
  );
  S.fx=Math.max(110,Math.min(190,S.fx+fxDelta));

  // インフレ期待の粘着性（3.5%超×3Tでアンカー外れ）
  if(S.inf>=3.5){
    S.infStreak=(S.infStreak||0)+1;S.infCalmStreak=0;
    if(S.infStreak>=3 && S.infAnchored){
      S.infAnchored=false;
      S.stats.unanchorCnt=(S.stats.unanchorCnt||0)+1;
      recordTrace('インフレ期待アンカー外れ', '物価'+S.inf.toFixed(1)+'%が3T連続し高インフレ期待が定着');
      news('🔥【非線形】インフレ期待のアンカー外れ','物価3.5%超が3ターン連続し高インフレが定着。以降は通常より強い利上げでないと物価が下がりにくくなります。');
    }
  }else if(S.inf<=2.4){
    S.infStreak=0;S.infCalmStreak=(S.infCalmStreak||0)+1;
    if(!S.infAnchored && S.infCalmStreak>=2){
      S.infAnchored=true;
      recordTrace('インフレ期待再定着', '物価'+S.inf.toFixed(1)+'%が2T連続しインフレ期待が再定着');
      news('🧊 インフレ期待が再定着','物価2.4%以下が2ターン続き、市場のインフレ期待が再び安定しました。');
    }
  }else{
    S.infStreak=0;S.infCalmStreak=0;
  }

  // 供給能力ギャップ（工場不足時の供給制約インフレ＆輸入増）
  const supplyCap=S.fac*30*(S.prod/100) + 52;
  const supplyGap=S.gdp - supplyCap;
  const supplyInf=supplyGap>6 ? Math.min(0.75, (supplyGap-6)*0.022) : 0;

  // 再エネ比率が低いほど円安の輸入インフレ転嫁が増幅
  const renInfMult=Math.max(0.55, 1.35 - S.renRatio/110);
  const midEastPenalty=S.relM[0][3]<=-2?0.35:0;
  const fxPass=S.fx>155?(S.fx-155)*0.030*h.fxInfPass*renInfMult:(S.fx<138?(S.fx-138)*0.022*h.fxInfPass:0);
  const realRateNow=S.rate - S.inf;
  const realRateInfEffect = realRateNow>0.3
    ? -(realRateNow-0.3)*0.24*h.rateInfEff*(S.infAnchored?1.0:0.65)
    : (realRateNow<-0.8 ? Math.abs(realRateNow+0.8)*0.16 : 0);
  const stickyInf=S.infAnchored?0:0.30;
  const infDrift=0.12 + midEastPenalty + fxPass + supplyInf + stickyInf + realRateInfEffect;
  S.inf=Math.max(-1.5,Math.min(15,+(S.inf+infDrift).toFixed(2)));

  // 成長率：実質金利・市場期待乗数・高ボラブレーキ・貿易収支・デフレ罠を統合
  const techCap=Math.max(1.5, 2.5 + (S.prod-100)/18 + S.techGap/15);
  const effFac=techCap * Math.tanh(S.fac / techCap);
  const sentGrowthAdj=S.sent<40 ? -((40-S.sent)*0.032) : (S.sent>=62 ? (S.sent-62)*0.015 : 0);
  const volGrowthDrag=S.vol>=35 ? -Math.min(0.75,(S.vol-35)*0.022) : 0;
  const tradeGrowthAdj=Math.max(-0.65,Math.min(0.65, S.tradeBal*0.035));
  const deflationDrag=S.inf<0.8 ? -((0.8-S.inf)*0.45) : 0;
  const realRateGrowthDrag=-(realRateNow - 0.2)*0.26;
  const tempGrowthAdj=Number.isFinite(S.growthTempAdj)?S.growthTempAdj:0;
  S.growthTempAdj=0;
  S.gdpGrowth=Math.max(-4.5,Math.min(7.5,+(
    0.75 + effFac*0.34 + compGrowthAdj + (S.prod-100)*0.026
    + realRateGrowthDrag + sentGrowthAdj + volGrowthDrag + tradeGrowthAdj + deflationDrag
    - (S.taxRate-12)*0.09 + lagAdj.gdpGrowth + tempGrowthAdj
  ).toFixed(2)));
  S.gdp=Math.max(35,Math.round(S.gdp*(1+S.gdpGrowth/38)));

  // 7. 貿易収支（為替・過度な円高ペナルティ・供給不足輸入・低再エネ輸入負担・関税・技術差）
  const strongYenTradePen=S.fx<135 ? -(135-S.fx)*0.48 : 0;
  const supplyImportPen=supplyGap>6 ? -Math.min(5, (supplyGap-6)*0.16) : 0;
  const eneImportPen=-Math.max(0, (42-S.renRatio)*0.11);
  S.tradeBal=Math.round(S.tradeBal*0.64 + (S.fx-148)*0.18 + strongYenTradePen + supplyImportPen + eneImportPen + (S.fac*0.7 - S.tariff*0.25) + compTradeAdj);

  // 8. 財政収支・国庫CF確定・民間国債受取利息 ＆ ドーマー条件（r - g）による債務対GDP比変動
  const fis=calcFiscal();
  S.tre+=fis.net;
  addCF('op',fis.net);
  const cfSnap=ensureCF();
  S.cfPrev={turn:S.turn-1,op:cfSnap.op,inv:cfSnap.inv,fin:cfSnap.fin,startTre:cfSnap.startTre,endTre:S.tre};
  S.cfCur={op:0,inv:0,fin:0,startTre:S.tre};
  const bondInt=calcBondInterest();
  if(bondInt>0){S.cash+=bondInt;log('📜国債受取利息：現金+'+mnt(bondInt)+'（保有残高'+mnt(S.privateBondHoldings)+'）');}

  const nomGrowth=S.gdpGrowth + S.inf;
  const rMinusG=S.rate - nomGrowth;
  const domarSnowball=(S.debtRatio/100)*rMinusG*1.45;
  const primaryDelta=(fis.net<0 ? Math.abs(fis.net)*1.35 : -fis.net*0.65);
  const debtDelta=primaryDelta + domarSnowball;
  S.debtRatio=Math.max(35,Math.min(260,+(S.debtRatio+debtDelta).toFixed(1)));

  // 9. 環境・社会指標（co2Cap＝排出原単位へ刷新）
  S.co2Total=calcCo2Total();
  S.co2Cap=+(S.co2Total/Math.max(0.4,S.gdp/100)).toFixed(1);
  S.renRatio=calcRenRatio();
  const aiCo2Add=S.ai.reduce((sum,a)=>sum+Math.max(0,a.fac*0.35-a.wind*0.2),0);
  S.wc=Math.max(0,Math.min(100,+(S.wc + Math.max(0.2,S.co2Total/10 - S.wind*0.75) + aiCo2Add*0.25).toFixed(1)));

  const deflSentPen=S.inf<0.8 ? (0.8-S.inf)*8 : 0;
  S.sent=Math.max(10,Math.min(95,Math.round(S.sent*0.72 + (52 + S.gdpGrowth*4.2 + S.techGap*0.4 - Math.abs(S.inf-2)*3.5 - deflSentPen - (S.debtRatio>150?8:0))*0.28)));
  S.vol=Math.max(10,Math.min(90,Math.round(16 + Math.abs(S.inf-2)*5 + Math.abs(S.fx-150)*0.25 + quadRisk*4 + (lowCred?12:0))));

  let credDelta=0;
  if(fis.net>=0)credDelta+=2;
  if(S.inf>=1.3 && S.inf<=2.8 && S.gdpGrowth>=1.2)credDelta+=2;
  if(quadRisk>0)credDelta-=Math.round(1.5*quadRisk*h.credSens);
  S.cred=Math.max(0,Math.min(100,Math.round(S.cred+credDelta)));

  // 実質賃金目安を軸にした格差・幸福度更新
  const realWage=S.gdpGrowth + (S.prod - 100)*0.03 - S.inf;
  S.gini=Math.max(0.20,Math.min(0.65,+(S.gini + 0.004 + (realWage<-0.8?0.011:0) + (S.techGap<=-8?0.008:0) - (S.eduLv-1)*0.006).toFixed(3)));

  // 予測照合
  S.predQueue=S.predQueue.filter(pq=>{
    if(pq.due<=S.turn){
      const nowV=Number.isFinite(S[pq.key])?S[pq.key]:0;
      const diff=+(nowV-pq.base).toFixed(2);
      const actual=diff>0.15?'up':diff<-0.15?'down':'flat';
      const ok=(actual===pq.dir);
      if(ok){S.cred=Math.min(100,S.cred+1);}
      const dirTxt=d=>d==='up'?'上昇':d==='down'?'低下':'横ばい';
      S.predLog.unshift({n:S.turn,ok,txt:`${pq.label}→${pq.name}：予測[${dirTxt(pq.dir)}] / 実績[${dirTxt(actual)} ${diff>=0?'+':''}${diff}]`});
      S.predLog=S.predLog.slice(0,25);
      log((ok?'🎯予測的中(+信認1): ':'📉予測ズレ: ')+pq.name+' '+pq.base+'→'+nowV.toFixed(2));
      return false;
    }
    return true;
  });

  // 10. 幸福度（実質賃金ベース＋税・格差・環境・財政）
  let hpDelta=0;
  if(realWage<=-2.2)hpDelta-=7;
  else if(realWage<=-1.0)hpDelta-=4;
  else if(realWage<0)hpDelta-=1;
  else if(realWage>=0.6 && S.inf>=1.0 && S.inf<=3.0)hpDelta+=2;
  if(S.inf<0.5)hpDelta-=2;
  if(S.techGap<=-12)hpDelta-=3;
  if(S.taxRate>=20)hpDelta-=4;
  else if(S.taxRate>=16)hpDelta-=2;
  if(S.gini>=0.44)hpDelta-=6;
  else if(S.gini>=0.38)hpDelta-=3;
  if(S.wc>=65)hpDelta-=5;
  else if(S.wc>=50)hpDelta-=2;
  if(S.tre<0)hpDelta-=4;
  S.happy=Math.max(0,Math.min(100,Math.round(S.happy+hpDelta)));

  // 11. 株式市場（4銘柄完全差別化＋理論株価乖離による過熱調整）
  let bnkPricedAdj=0;
  const hikedThisTurn=(S.polHist.rateDir==='up' && S.polHist.rateTurn===S.turn-1);
  if(S.inf>=3.1){
    const prevP=S.pricedInRate||0;
    S.pricedInRate=Math.min(1.0,+(prevP+0.35).toFixed(2));
    if(!hikedThisTurn && prevP>=0.65){
      bnkPricedAdj=-5.5;
      S.fx=Math.min(190,S.fx+3);
      recordTrace('利上げ見送り失望', '市場の利上げ事前織り込みに反し見送りでBNK株安・円安+3円');
      log('📉市場織込：利上げ見送りへの失望でBNK株安・円安進行');
    }else if(!hikedThisTurn){
      bnkPricedAdj=3.2;
    }
  }else{
    S.pricedInRate=Math.max(0,+((S.pricedInRate||0)-0.25).toFixed(2));
  }
  const oil=S.oilShock||0;
  const bias={
    AUT: (effFac*1.5) + (S.fx>=156?4.0:S.fx<135?-5.5:S.fx<=140?-2.2:0) + (S.tradeBal>=3?2.0:S.tradeBal<=-5?-2.5:0) + (S.techGap*0.14) - (S.rate>3?2.5:0) - (S.tariff>=12?2.0:0),
    SOL: (S.wind*1.9) + (oil>0?5.5:oil<0?-4.0:0) + (S.wc>=50?2.5:0) + (S.co2Cap>=20?2.0:0) - (S.inf<0.8?2.5:0) - (S.rate>3.2?2.0:0),
    BNK: ((S.rate-1.5)*3.6) + (S.gdpGrowth>=1.5?2.0:0) + bnkPricedAdj - (S.inf<0.8?3.0:0) - (S.debtRatio>=160?5.5:0),
    TEC: (S.techGap*0.30) + ((S.sent-50)*0.16) + ((S.prod-100)*0.10) - (hikedThisTurn?6.0:0) - (realRateNow>0.4?(realRateNow-0.4)*4.5:0) - (S.vol>=35?(S.vol-30)*0.45:0) - (S.fx<135?2.5:0)
  };
  const fair=calcStockFairPrices();
  for(const s in S.st){
    const x=S.st[s], spread=Math.max(8,S.vol*0.42);
    const ratio=x.p/Math.max(10,fair[s]);
    const valRevert=ratio>1.35 ? -Math.min(9,(ratio-1.35)*18) : (ratio<0.75 ? Math.min(7,(0.75-ratio)*16) : 0);
    const mv=Math.round((Math.random()*spread - spread/2) + bias[s] + valRevert);
    x.p=Math.max(8,Math.round(x.p*(1+mv/100)));
  }

  // 主因ログの記録（ブラックボックス化防止）
  if(S.inf - prevInf >= 0.45){
    const why=supplyInf>=0.25?'供給不足インフレ':(realRateNow<-0.8?`実質金利${realRateNow.toFixed(1)}%の緩和過多`:'円安・資源転嫁');
    recordTrace('物価急上昇主因', `${why}により物価 ${prevInf.toFixed(1)}%→${S.inf.toFixed(1)}%`);
  }
  if(rMinusG>=1.0 && S.debtRatio - prevDebt >= 3.0){
    recordTrace('r-g債務雪だるま', `金利${S.rate.toFixed(1)}% > 名目成長${nomGrowth.toFixed(1)}%(r-g=+${rMinusG.toFixed(1)}%)で債務 ${Math.round(prevDebt)}%→${Math.round(S.debtRatio)}%`);
  }
  if(supplyGap>10){
    recordTrace('供給能力不足', `GDP(${S.gdp})が供給力(${Math.round(supplyCap)})を上回り物価・輸入赤字圧が発生`);
  }
  if(S.fx<135 && prevFx>=135){
    recordTrace('過度な円高突入', `為替¥${S.fx}となり輸出・法人税収・AUT/TEC株に逆風`);
  }
  if(S.inf<0.8 && prevInf>=0.8){
    recordTrace('デフレ罠突入', `物価${S.inf.toFixed(1)}%へ低下し市場期待冷却とr-g悪化が発生`);
  }
  if(S.gdpGrowth - prevGrowth <= -0.8){
    const why=S.sent<40?'低期待による消費冷え込み':(S.vol>=35?'高ボラ投資ブレーキ':(realRateNow>1.2?'高実質金利の引締過多':'複合減速'));
    recordTrace('成長率急減速', `${why}で成長率 ${prevGrowth.toFixed(1)}%→${S.gdpGrowth.toFixed(1)}%`);
  }

  // 12. 侵攻判定
  const totalAssets=S.cash+S.tre+stockValue();
  let invadedBy=null;
  S.ai.forEach((a,idx)=>{
    const rel=S.relM[0][idx+1];
    if(rel<=-2 && a.money>totalAssets+80 && Math.random()<.45)invadedBy=REG[idx+1].n;
    if(rel<=-3 && S.tre<0 && Math.random()<.5)invadedBy=REG[idx+1].n;
  });

  triggerComplexEvent();
  // 反論モード仮説の自動照合（3T後）
  (S.hypoLog||[]).forEach(hp=>{
    if(!hp.checked && hp.due<=S.turn){
      hp.checked=true;
      const sn=hp.snap||{};
      hp.dueSnap={turn:S.turn,inf:S.inf,rate:S.rate,fx:S.fx,debtRatio:S.debtRatio,techGap:S.techGap,happy:S.happy,wc:S.wc,cred:S.cred,gdpGrowth:S.gdpGrowth};
      hp.dueContext=buildRichStateSnapshot();
      const fmtD=(k,u,dig)=>{const a=sn[k],b=S[k];if(!Number.isFinite(a)||!Number.isFinite(b))return'';const d=+(b-a).toFixed(dig);return `${a.toFixed(dig)}→${b.toFixed(dig)}${u}(${d>=0?'+':''}${d})`};
      hp.result=`物価 ${fmtD('inf','%',1)} / 債務 ${fmtD('debtRatio','%',0)} / 技術差 ${fmtD('techGap','pt',0)} / 信認 ${fmtD('cred','',0)} / 幸福 ${fmtD('happy','%',0)}`;
      log('📋仮説照合完了：T'+hp.turn+'の戦略仮説と現実の推移を比較できます');
    }
  });
  checkThresholdTraces(prevCrit, fis.net);
  pushSeries();

  // 13. ゲームオーバー判定
  if(invadedBy){
    S.overType='war';S.over='資金力低下と外交悪化の隙を突かれ、'+invadedBy+'の侵攻により国家が崩壊しました。';
  }else if(S.debtRatio>=220){
    S.overType='war';S.over='債務対GDP比が'+Math.round(S.debtRatio)+'%に達し、国債デフォルト（財政破綻）で国家機能を喪失しました。';
  }else if(totalAssets<=10 || S.tre<-20){
    S.overType='war';S.over='財政赤字の累積で国庫が枯渇（'+mnt(S.tre)+'）し、防衛・行政を維持できず崩壊しました。';
  }else if(S.happy<=20){
    S.overType='rebel';S.over='実質賃金低下・税負担・格差・環境悪化への不満が爆発し、幸福度'+S.happy+'%で大規模反乱が起き滅亡しました。';
  }else if(S.wc>=95){
    S.overType='climate';S.over='世界CO₂累積が'+Math.round(S.wc)+'/100に達し、不可逆的な気候崩壊により国家の存続が不可能になりました。';
  }
  if(S.over && S.postMortem && (S.postMortem.turn!==S.turn || S.postMortem.ctx!=='go')){S.postMortem=null;}
  const triggerTerm=(!S.over && S.turn===24 && !S.termDone);
  if(triggerTerm)S.termDone=true;
  save();
  if(triggerTerm){openTermReport();return}
  if(!S.over)toast('T'+S.turn+' 財政'+(fis.net>=0?'+':'')+mnt(fis.net)+' / 実質金利'+(realRateNow>=0?'+':'')+realRateNow.toFixed(1)+'% / 幸福'+S.happy+'%');
}

/* ===== 現実重要指標データビュー ===== */
function sparkSVG(arr,isHi){
  const s=document.createElementNS(NS,'svg');
  s.setAttribute('viewBox','0 0 100 24');s.classList.add('spark');
  if(!arr||arr.length<2){
    const l=document.createElementNS(NS,'line');
    l.setAttribute('x1',0);l.setAttribute('y1',12);l.setAttribute('x2',100);l.setAttribute('y2',12);
    l.setAttribute('stroke','#cbd5e1');l.setAttribute('stroke-width','2');s.append(l);return s;
  }
  const min=Math.min(...arr),max=Math.max(...arr),span=max-min||1;
  const pts=arr.map((v,i)=>((i/(arr.length-1))*100).toFixed(1)+','+(21-((v-min)/span)*18).toFixed(1)).join(' ');
  const pl=document.createElementNS(NS,'polyline');
  pl.setAttribute('points',pts);pl.setAttribute('fill','none');
  pl.setAttribute('stroke',isHi?'#ef4444':'#0284c7');pl.setAttribute('stroke-width','2.4');
  pl.setAttribute('stroke-linecap','round');pl.setAttribute('stroke-linejoin','round');
  s.append(pl);return s;
}

function renderInd(){
  const sg=$('struct-grid');
  if(sg){
    const sm=calcStructuralMetrics();
    sg.replaceChildren();
    [
      {top:'① 金融バランス(実質金利)',val:`${sm.realRate>=0?'+':''}${sm.realRate.toFixed(1)}%`,badge:sm.finLabel,sub:`金利${S.rate.toFixed(2)}% − 物価${S.inf.toFixed(1)}%`,st:sm.finState},
      {top:'② 財政持続性(r − g)',val:`${sm.rMinusG>=0?'+':''}${sm.rMinusG.toFixed(1)}%`,badge:sm.fisLabel,sub:`金利${S.rate.toFixed(1)}% vs 名目成長${sm.nomGrowth.toFixed(1)}%`,st:sm.fisState},
      {top:'③ 対外・エネ耐性',val:`耐性${sm.eneResilience} / ¥${S.fx}`,badge:sm.extLabel,sub:`貿易${S.tradeBal>=0?'+':''}${S.tradeBal} / 再エネ${Math.round(S.renRatio)}%`,st:sm.extState},
      {top:'④ 成長の質・生活実感',val:`実質賃金${sm.realWage>=0?'+':''}${sm.realWage.toFixed(1)}%`,badge:sm.qualLabel,sub:`ジニ${S.gini.toFixed(2)} / 原単位${sm.carbonIntensity} / 供給差${sm.supplyGap>=0?'+':''}${Math.round(sm.supplyGap)}`,st:sm.qualState}
    ].forEach(it=>{
      const sc=el('div','struct-card'+(it.st==='hi'?' hi':it.st==='ok'?' ok':''),'',sg);
      const t=el('div','struct-top','',sc);
      el('span','',it.top,t);
      el('div','struct-val',it.val,sc);
      el('div','struct-sub',`${it.badge}｜${it.sub}`,sc);
    });
  }

  const cats=['all','macro','trade','env','soc'];
  const catBtns=document.querySelectorAll('#ind-cats button');
  catBtns.forEach((bt,idx)=>bt.classList.toggle('on',cats[idx]===indCat));
  const grid=$('ind-grid');if(!grid)return;grid.replaceChildren();
  const list=IND_META.filter(m=>indCat==='all'||m.cat===indCat);
  list.forEach(m=>{
    const v=Number.isFinite(S[m.id])?S[m.id]:0;
    const arr=S.series[m.id]||[v];
    const prev=arr.length>=2?arr[arr.length-2]:v;
    const diff=+(v-prev).toFixed(2);
    const isHi=m.hi&&m.hi(v),isOk=m.ok&&m.ok(v);
    const trendBad=isWorseningTrend(m.id);
    const c=el('div','ind-card'+(isHi?' hi':isOk?' ok':''),'',grid);
    c.onclick=()=>openIndDetail(m);
    const top=el('div','ind-top','',c);
    const nmSp=el('span','',m.name,top);
    if(trendBad)el('span','trend-warn','↘悪化傾向',nmSp);
    el('span','',(diff>0?'▲':diff<0?'▼':'→')+(diff===0?'':Math.abs(diff)),top);
    const val=el('div','ind-val','',c);
    el('b','',m.fmt(v),val);el('span','',m.unit,val);
    c.append(sparkSVG(arr,isHi||trendBad));
    el('div','ind-sub',hasLens(m.g)?'🔍レンズ解放済：タップで因果':'🔒未学習：タップで概要',c);
  });

  const lb=$('lens-badges');lb.replaceChildren();
  Object.keys(G).forEach(g=>{
    const unlocked=hasLens(g);
    el('span','badge '+(unlocked?'g':''),(unlocked?'🔍 ':'🔒 ')+G[g]+' Lv.'+lvl(g),lb).style.opacity=unlocked?'1':'.5';
  });

  const hr=$('habit-report');
  if(hr){hr.replaceChildren();renderHabitSummary(hr);}
  const hl=$('hypo-list');
  if(hl){
    hl.replaceChildren();
    if(!S.hypoLog||!S.hypoLog.length){
      el('div','small','まだ仮説の記録がありません。バキの「🧐 反論」で4枠＋追撃監査を終えると、3ターン後に現実の推移と自動照合されます。',hl);
    }else{
      S.hypoLog.slice(0,6).forEach(hp=>{
        const c=el('div','hypo-card '+(hp.checked?(hp.passed?'pass':''):'pend'),'',hl);
        el('div','',`T${hp.turn}提出｜${hp.passed?'⭕ 監査合格':'△ 要再考'}｜${hp.checked?'✅ 照合済(T'+hp.due+')':'⏳ T'+hp.due+'で自動照合'}`,c).style.cssText='font-weight:900;color:#0f172a;margin-bottom:4px';
        el('div','','①問題：'+hp.problem,c);
        el('div','','②原因：'+hp.cause,c);
        el('div','','③施策：'+hp.choice,c);
        el('div','','④プランB：'+hp.planB,c);
        if(hp.checked&&hp.result){
          el('div','hypo-res','📊 3T後の現実：'+hp.result,c);
          if(hp.diagnosis){
            const dg=el('div','hypo-diag','',c);
            el('b','',`🧭 ズレ要因診断（${hp.diagnosis.category}）`,dg);
            el('div','',hp.diagnosis.detail,dg);
          }else{
            const db=el('button','btn btn-blu gem-exec-btn','🔍 ズレ要因をAI診断',c);
            db.dataset.baseLabel='🔍 ズレ要因をAI診断';
            db.dataset.showCd='1';
            db.style.cssText='width:100%;margin-top:6px;font-size:11.5px;padding:8px 10px';
            db.onclick=()=>diagnoseHypoMismatch(hp.id);
          }
        }
      });
    }
  }
  const ds=$('diag-summary');ds.replaceChildren();
  if(S.predLog&&S.predLog.length){
    el('div','small','🎯 直近の予測照合（予測 vs 実績）',ds).style.cssText='font-weight:900;color:#0369a1;margin-bottom:4px';
    S.predLog.slice(0,4).forEach(pl=>{
      const d=el('div',pl.ok?'rv':'rv w','',ds);
      el('div','small',(pl.ok?'⭕ 的中 ':'△ ズレ ')+pl.txt,d).style.color='#0f172a';
    });
  }
  if(!S.stratLog.length){
    el('div','small','まだ戦略立案の履歴がありません。「バキ」の画面から3段階戦略立案を試してみましょう。',ds);
  }else{
    S.stratLog.slice(0,3).forEach(x=>{
      const d=el('div',x.ok?'rv':'rv w','',ds);
      el('div','',x.ok?'⭕ '+x.tag:'💡 '+x.tag,d).style.fontWeight='900';
      el('div','small',x.why,d).style.color='#0f172a';
    });
  }
  updateGeminiCooldownUI();
}

function buildLocalHypoDiagnosis(hp){
  const sn=hp.snap||{};
  const ed=hp.dueSnap||S;
  const h=S.hidden||genHidden();
  const infDiff=(Number.isFinite(sn.inf)&&Number.isFinite(ed.inf))?+(ed.inf-sn.inf).toFixed(2):0;
  const debtDiff=(Number.isFinite(sn.debtRatio)&&Number.isFinite(ed.debtRatio))?+(ed.debtRatio-sn.debtRatio).toFixed(1):0;
  const recentTraces=(S.eventTrace||[]).filter(e=>e.t>=hp.turn&&e.t<=hp.due);
  const hasShock=recentTraces.some(e=>/原油|CBAM|難航|過剰設備|ブレイクスルー/.test(e.tag));
  if(hasShock){
    const hit=recentTraces.find(e=>/原油|CBAM|難航|過剰設備|ブレイクスルー/.test(e.tag));
    return {
      category:'4. 外部ショック・不確実性分岐',
      detail:`T${hit.t}の「${hit.tag}」（${hit.detail}）が仮説期間中に重なり、想定軌道からズレました。不確実性発生時にプランBを即時発動する基準設計が鍵です。`
    };
  }
  if(Math.abs(infDiff)>=0.7 && (h.rateInfEff<0.85 || h.fxInfPass>1.15)){
    return {
      category:'2. 隠れ弾力性の過大／過小評価',
      detail:`3T間で想定以上に物価が${infDiff>=0?'+':''}${infDiff}%動きました。金利効力や円安輸入転嫁の体質が想定と異なるため、1回の施策後の傾きから効き目を補正する視点が有効です。`
    };
  }
  if(debtDiff>=8 || (Number.isFinite(sn.happy)&&Number.isFinite(ed.happy) && ed.happy - sn.happy <= -8)){
    return {
      category:'3. 2次副作用・タイムラグの見落とし',
      detail:`3T間で債務比${debtDiff>=0?'+':''}${debtDiff}%・幸福${ed.happy}%へ推移。主効果の裏側にある利払い増・r-g悪化・実質賃金目減り等の遅効副作用が効いています。`
    };
  }
  const rr=Number.isFinite(ed.rate)&&Number.isFinite(ed.inf)?(ed.rate-ed.inf):0;
  const rg=Number.isFinite(ed.rate)&&Number.isFinite(ed.gdpGrowth)&&Number.isFinite(ed.inf)?(ed.rate-(ed.gdpGrowth+ed.inf)):0;
  return {
    category:'1. 因果・関係式の読み違い',
    detail:`単一指標ではなく3T後時点の実質金利(${rr.toFixed(1)}%)・r-g(${rg.toFixed(1)}%)・実質賃金等の関係式が推移を規定しました。次回は複合バランス起点で仮説を組み立てましょう。`
  };
}

async function diagnoseHypoMismatch(hpId){
  const hp=(S.hypoLog||[]).find(x=>x.id===hpId);
  if(!hp||!hp.checked)return;
  const off=isOfflineMode();
  const k=off?'':key();
  if(!k){
    hp.diagnosis=buildLocalHypoDiagnosis(hp);
    save();
    toast(off?'オフラインモードのためローカル診断を表示しました':'APIキー未設定のためローカル診断を表示しました');
    return;
  }
  if(geminiCdLeftSec()>0){toast('連打防止中：あと'+geminiCdLeftSec()+'秒お待ちください');return}
  if(busy){toast('⏳ Gemini処理中です…');return}
  const sid=worldSessionId;
  busy=true;
  startGeminiCooldown();
  const traces=(S.eventTrace||[]).filter(e=>e.t>=hp.turn&&e.t<=hp.due).map(e=>`T${e.t}[${e.tag}]${e.detail}`).join(' / ') || '特記イベントなし';
  const prompt=`あなたはマクロ経済・意思決定の検証コーチです。プレイヤーがT${hp.turn}に立てた戦略仮説と、3ターン後(T${hp.due})の現実推移のズレを分析し、以下の4分類から最も当てはまる主因を1つ選んで解説してください。
【4分類（categoryはこのいずれかをそのまま出力）】
1. 因果・関係式の読み違い
2. 隠れ弾力性の過大／過小評価
3. 2次副作用・タイムラグの見落とし
4. 外部ショック・不確実性分岐

【提出仮説】①問題:${hp.problem} / ②原因:${hp.cause} / ③施策:${hp.choice} / ④プランB:${hp.planB}
【3T後の現実推移】${hp.result}
【期間中の主因イベント】${traces}
【3T後(T${hp.due})の構造状態】${hp.dueContext||buildRichStateSnapshot()}

マークダウン禁止・純粋なJSONのみ返却：
{"category":"4分類のいずれか","detail":"具体的なズレの理由と次回への1行教訓(130字以内)"}`;

  try{
    const res=await callGeminiByTier({
      tier:'low',
      bodyObj:{contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.45,responseMimeType:'application/json'}},
      apiKey:k,timeoutMs:25000,isCancelled:()=>sid!==worldSessionId
    });
    if(sid!==worldSessionId)return;
    const rawTx=(res.data?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
    const parsed=extractJSON(rawTx);
    if(!parsed||!parsed.category||!parsed.detail)throw new Error('JSON形式エラー');
    hp.diagnosis={category:String(parsed.category).slice(0,40), detail:String(parsed.detail).slice(0,220)};
    save();
    toast('仮説ズレ要因のAI診断が完了しました！');
  }catch(e){
    if(sid!==worldSessionId || isOfflineMode())return;
    hp.diagnosis=buildLocalHypoDiagnosis(hp);
    save();
    toast('通信エラーのためローカル診断を表示しました');
  }finally{
    busy=false;
    updateGeminiCooldownUI();
  }
}

function openIndDetail(m){
  if(!S.obs||typeof S.obs!=='object')S.obs={};
  S.obs[m.id]=S.turn;
  try{localStorage.setItem('dw11',JSON.stringify(S))}catch(e){}
  popK='ind';
  $('pm').classList.remove('memo-full');
  $('pt').textContent='📊 '+m.name+' の因果・推移';
  const b=$('pb');b.replaceChildren();
  const v=S[m.id]||0;
  const trendNote=isWorseningTrend(m.id)?'　⚠️ 3ターン連続悪化中':'';
  el('div','small','現在値：'+m.fmt(v)+m.unit+trendNote+'　｜　'+m.desc,b).style.cssText='font-weight:800;color:#0f172a;margin-bottom:8px';

  const rel=CAUSAL_MATRIX.filter(x=>x.from===m.id||x.to===m.id);
  const unlocked=hasLens(m.g);
  el('div','badge '+(unlocked?'g':'b'),unlocked?'🔍 知識レンズ解放済（重み・ラグ表示）':'🔒 未学習分野（関連コラムで詳細開示）',b);

  if(rel.length){
    el('h4','','因果マトリクス（重み 0〜100・タイムラグ・ストック/フロー）',b).style.cssText='font-size:12.5px;margin:10px 0 6px;color:#0369a1';
    const CAUSAL_EXTRA_NAMES={fac:'工場数',wind:'再エネ設備数',resLv:'研究Lv',taxRate:'税率',tariff:'関税率'};
    rel.forEach(c=>{
      const r=el('div','caus-row','',b);
      const l=el('div','',null,r);
      const nmFrom=(IND_META.find(x=>x.id===c.from)||{}).name||CAUSAL_EXTRA_NAMES[c.from]||c.from;
      const nmTo=(IND_META.find(x=>x.id===c.to)||{}).name||CAUSAL_EXTRA_NAMES[c.to]||c.to;
      el('div','',nmFrom+' → '+nmTo,l).style.fontWeight='900';
      el('div','small',unlocked?c.note:'（※'+G[m.g]+'を学ぶと背景要因が開示されます）',l);
      const rt=el('div','',null,r);rt.style.textAlign='right';
      el('span','badge '+(c.w>=70?'r':c.w>=30?'':'b'),'重み'+c.w,rt);
      el('div','small',(c.lag===0?'即効':'ラグ'+c.lag+'T')+' / '+(c.kind==='stock'?'ストック':'フロー'),rt).style.fontSize='9.5px';
      const wb=el('div','w-bar','',rt);
      const wi=el('i','','',wb);wi.style.width=c.w+'%';wi.style.background=c.w>=70?'#ef4444':c.w>=30?'#f59e0b':'#3b82f6';
    });
  }

  const row=el('div','row','',b);row.style.marginTop='10px';
  const b1=el('button','btn btn-pnk','🧭 バキと戦略立案',row);b1.onclick=()=>{$('pm').classList.remove('on');openMio()};
  const b2=el('button','btn btn-blu','📖 関連コラムを読む',row);b2.onclick=()=>{$('pm').classList.remove('on');startRead(m.g)};
  $('pm').classList.add('on');
}

/* ===== ポップアップ（青枠のHTMLタグ生表示を完全修正＋国際情勢モーダル追加） ===== */
function openPop(k){popK=k;$('pm').classList.remove('memo-full');fillPop();$('pm').classList.add('on')}
function fcText(){
  const f=[];
  if(lvl('eco')>=2)f.push('📊 市場予測：'+(S.fx>=156?'円安でAUT追い風':S.rate>=2.5?'高金利でBNK追い風':'TEC・SOLに注目'));
  if(lvl('env')>=2)f.push('🌡 社会目安：幸福'+S.happy+'% / 物価'+S.inf.toFixed(1)+'%');
  return f.length?f.join(' / '):'💡 経済・環境の知識Lv2で市場予測コメントが解放されます。';
}
function fillPop(){
  const b=$('pb');b.replaceChildren();
  if(popK==='mk'){
    const fxLabel=S.fx>=156?'円安':S.fx<=140?'円高':'中立';
    const sVal=stockValue(), div=calcDividend();
    const bondHold=Math.max(0,Math.floor(S.privateBondHoldings||0)), bondInt=calcBondInterest();
    $('pt').textContent='📈 株式市場 ＆ 国債（1$=¥'+S.fx+' '+fxLabel+'）';
    makeFwBox(b,`保有株時価：${mnt(sVal)}（配当見込 +${mnt(div)}）｜保有国債：${mnt(bondHold)}（利息見込 +${mnt(bondInt)}）`,[
      '政策や技術競争を先読みして株で稼ぎ、民間現金で国債発行（民間引受・上限$30）や国債償還を行えます（発行・償還あわせて1ターン1回・AP消費なし）。'
    ]);
    renderBondControls(b);
    el('div','small',fcText(),b).style.marginBottom='8px';
    for(const s in S.st){
      const x=S.st[s],r=el('div','mkrow','',b);
      const lf=el('div','',null,r);
      el('div','',s+' '+x.n+'（保有'+x.q+'）',lf).style.fontWeight='900';
      el('div','mk-sub',STOCK_INFO[s].hint,lf);
      const pr=el('div','',null,r);pr.style.textAlign='right';
      el('b','',mnt(x.p),pr);el('div','small','¥'+(x.p*S.fx).toLocaleString(),pr).style.fontSize='10px';
      const buy=el('button','btn btn-grn','買',r),sell=el('button','btn btn-red','売',r);
      buy.style.padding='7px 11px';sell.style.padding='7px 11px';
      buy.onclick=()=>trade(s,1);sell.onclick=()=>trade(s,-1);
    }
  }else if(popK==='geo'){
    $('pt').textContent='🌐 国際情勢・国家間関係マトリクス';
    const myT=myTech(), avgT=worldAvgTech();
    makeFwBox(b,`技術競争力：日本 ${myT} vs 世界平均 ${avgT}（差 ${S.techGap>=0?'+':''}${S.techGap}pt）`,[
      '対立国（関係-2以下）の陣営と貿易協定を結ぶと、反対陣営からの警戒で関係が下がる「陣営のジレンマ」が起きます。',
      '中東との関係悪化は低再エネ時の資源インフレを増幅し、CO₂排出原単位20以上は欧州CBAMによる輸出打撃を招きます。'
    ]);

    // 5か国間 相互関係表
    const sec1=el('div','rb-sec','',b);
    el('h3','','5か国間の相互関係（-9敵対 〜 +9同盟）',sec1);
    const tbl=el('table','rb-tbl','',sec1);
    const hd=el('tr','',null,tbl);
    el('th','','国',hd);
    REG.forEach(r=>el('th','',r.n,hd));
    REG.forEach((r,i)=>{
      const tr=el('tr','',null,tbl);
      el('th','',r.n,tr);
      REG.forEach((_,j)=>{
        const td=el('td','',null,tr);
        if(i===j){td.textContent='—';td.className='rel-neu'}
        else{
          const v=S.relM[i][j]||0;
          td.textContent=(v>0?'+':'')+v;
          td.className=v>=2?'rel-pos':v<=-2?'rel-neg':'rel-neu';
        }
      });
    });

    // 各国の現在のスタンス・技術力・直近行動
    const sec2=el('div','rb-sec','',b);
    el('h3','','各国の戦略スタンス・技術力・直近の動き',sec2);
    S.ai.forEach((a,idx)=>{
      const r=REG[idx+1];
      const d=el('div','tl geo','',sec2);
      el('div','d',`${r.n}（${r.k}）｜技術力 ${Math.round(a.tech)}｜対日：${relLabel(S.relM[0][idx+1])}`,d);
      el('h3','',`基本方針：${r.stance}`,d);
      el('p','',`直近の行動：${a.lastAct}`,d);
    });

    // 直近の国際イベント履歴
    if(S.geoLog.length){
      const sec3=el('div','rb-sec','',b);
      el('h3','','直近の国際情勢トピックス',sec3);
      S.geoLog.slice(0,5).forEach(g=>{
        const d=el('div','tl','',sec3);
        el('div','d','T'+g.n+' '+gdate(g.n),d);
        el('h3','',g.t,d);
        el('p','',g.b,d);
      });
    }
  }else if(popK==='news'){
    $('pt').textContent='📰 世界報道 ＆ 行動ログ';
    el('div','small',fcText(),b).style.marginBottom='8px';
    if(!S.news.length)el('div','small','ターンを進めると国際ニュースやマクロ報告が届きます。',b);
    S.news.forEach(n=>{
      const d=el('div','tl'+(n.geo?' geo':''),'',b);
      el('div','d',gdate(n.n)+'（T'+n.n+'）',d);
      el('h3','',n.t,d);
      el('p','',n.b,d);
    });
    if(S.log.length){
      el('h3','','📜 直近の自国行動ログ',b).style.cssText='font-size:13.5px;margin:12px 0 6px;color:var(--blue-d)';
      S.log.slice(0,10).forEach(x=>{
        const ln=el('div','small','',b);
        ln.style.cssText='font-size:12.5px;color:#0f172a;margin:4px 0';
        appendWithWindIcon(ln,'• '+x);
      });
    }
  }else if(popK==='bag'){
    $('pt').textContent='🧰 財政内訳 ＆ 装備一覧';
    const f=calcFiscal(), sVal=stockValue(), div=calcDividend();
    const bondHold=Math.max(0,Math.floor(S.privateBondHoldings||0)), bondInt=calcBondInterest();

    // 第1段：簡易P/L（毎ターンの見込収支を2段表示）
    const plSec=el('div','fin-sec','',b);
    const plHd=el('div','fin-hd','',plSec);
    el('span','','📊 ① 簡易P/L（毎ターン見込収支）',plHd);
    el('span','small','T'+S.turn+'時点',plHd);
    const addFinRow=(p,l,v,cls)=>{const r=el('div',cls||'fin-row','',p);el('span','',l,r);el('span','',v,r);return r;};
    addFinRow(plSec,'歳入合計（売上相当）',mnt(f.totalRev));
    el('div','fin-sub',`内訳：税収 ${mnt(f.taxRev)} ＋ 貿易 ${mnt(f.tradeRev)}`,plSec);
    addFinRow(plSec,'本業コスト（固定費）',mnt(-f.opExp));
    el('div','fin-sub',`内訳：基礎行政 ${mnt(f.baseExp)} ＋ 運営維持(施設・研究教育) ${mnt(f.maintExp)}`,plSec);
    addFinRow(plSec,'▶ 本業収支（PB／営業利益相当）',signedMnt(f.primaryNet),'fin-hl '+(f.primaryNet>=0?'pos':'neg'));
    addFinRow(plSec,'金融費用（国債利払い）',mnt(-f.debtInt));
    addFinRow(plSec,'▶ 最終収支（経常利益相当）',signedMnt(f.net),'fin-hl '+(f.net>=0?'pos':'neg'));

    // 第2段：簡易C/F（国庫キャッシュフローの3区分表示）
    const cfSec=el('div','fin-sec','',b);
    const cfHd=el('div','fin-hd','',cfSec);
    el('span','','💧 ② 簡易C/F（国庫キャッシュフロー）',cfHd);
    el('span','small','現在国庫 '+mnt(S.tre),cfHd);
    const cfGrid=el('div','cf-grid','',cfSec);
    const renderCFCol=(title,obj,endLabel)=>{
      const col=el('div','cf-col','',cfGrid);
      el('div','cf-title',title,col);
      if(!obj){el('div','small','実績はまだありません',col);return;}
      const tot=obj.op+obj.inv+obj.fin;
      const row=(l,v,c)=>{
        const r=el('div',c||'cf-row','',col);
        el('span','',l,r);
        const s=el('span','',signedMnt(v),r);
        s.style.color=v>0?'#047857':v<0?'#dc2626':'#475569';
      };
      row('営業CF',obj.op);
      row('投資CF',obj.inv);
      row('財務CF',obj.fin);
      row('合計増減',tot,'cf-tot');
      el('div','cf-bal',`${mnt(obj.startTre)} → ${endLabel}${mnt(obj.endTre)}`,col);
    };
    const cfCur=ensureCF();
    renderCFCol(`今ターン(T${S.turn})実行分`,{...cfCur,endTre:S.tre},'現在');
    renderCFCol(S.cfPrev?`前ターン(T${S.cfPrev.turn})実績`:'前ターン実績',S.cfPrev,'期末');

    // 第3段：管理会計指標（固定費率・黒字化までの距離）
    const maSec=el('div','fin-sec','',b);
    el('div','fin-hd','📐 ③ 管理会計指標（採算ライン）',maSec);
    const fixRatio=f.totalRev>0?Math.round((f.opExp/f.totalRev)*100)+'%':'—';
    const rFix=addFinRow(maSec,'本業の固定費率',fixRatio);
    rFix.lastChild.style.color=(f.totalRev>0&&f.opExp>f.totalRev)?'#dc2626':'#047857';
    const fmtBE=gap=>{
      if(gap<=0)return '達成済（余力 +'+mnt(-gap)+'）';
      const pct=f.totalRev>0?'（現在比 +'+Math.round((gap/f.totalRev)*100)+'%）':'';
      return 'あと歳入 +'+mnt(gap)+pct;
    };
    const be1=addFinRow(maSec,'本業黒字（営業利益 $0）まで',fmtBE(-f.primaryNet),'fin-row fin-be');
    be1.lastChild.style.color=f.primaryNet>=0?'#047857':'#b91c1c';
    const be2=addFinRow(maSec,'最終黒字（経常利益 $0）まで',fmtBE(-f.net),'fin-row fin-be');
    be2.lastChild.style.color=f.net>=0?'#047857':'#b91c1c';

    // 民間資産 ＆ 国債操作（発行・償還）
    makeFwBox(b,'💼 民間資産 ＆ 国内向け国債（発行・償還）',[
      `民間現金：${mnt(S.cash)} ＋ 保有株時価：${mnt(sVal)}（次ターン配当見込 +${mnt(div)}）`,
      `保有国債残高：${mnt(bondHold)}（次ターン受取利息見込 +${mnt(bondInt)}）`
    ]);
    renderBondControls(b);

    const facRow=el('div','small','',b);
    facRow.style.cssText='font-weight:900;color:#0f172a;margin-bottom:8px';
    appendWithWindIcon(facRow,`自国施設：{WM}再エネ×${S.wind} / 🏭工場×${S.fac} / 🔬研究Lv${S.resLv} / 🎓教育Lv${S.eduLv.toFixed(1)}`);

    const g=el('div','invgrid','',b);
    [
      ['🔍','単語レンズ',S.done>=1,'本文の重要語をタップで即確認'],
      ['🧭','バキの戦略室',true,'3段階戦略立案＆Gemini助言'],
      ['🌐','国際情勢モニター',true,'5か国間の関係・他国行動を可視化'],
      ['📊','経済アナリスト帳',lvl('eco')>=2,'市場予測コメントを解放'],
      ['🧪','研究ライセンス',S.resLv>=2,'自国島がラボ風デザインに進化'],
      ['🔥','継続の証',S.streak>=3,'3日連続学習を達成']
    ].forEach(([ic,nm,has,desc])=>{
      const c=el('div','inv','',g);c.style.opacity=has?'1':'.45';
      el('div','',ic+' '+(has?'✅ 装備中':'🔒 未解放'),c).style.fontSize='11px';
      el('b','',nm,c);el('small','',desc,c);
    });
  }
}


function showGameOver(){
  const ov=$('gameover');
  if(!S.over){ov.classList.remove('on');ov.dataset.sig='';return}
  const sig=S.turn+'|'+(S.overType||'war')+'|'+S.over;
  if(ov.dataset.sig!==sig){
    ov.dataset.sig=sig;
    ov.className='on '+(S.overType||'war');
    $('go-ic').textContent=S.overType==='rebel'?'✊🔥':S.overType==='climate'?'🌊🌍':'💥⚔️';
    $('go-tt').textContent=S.overType==='rebel'?'REVOLUTION / 国家滅亡':S.overType==='climate'?'CLIMATE COLLAPSE':'DEFAULT / 国家崩壊';
    $('go-sub').textContent=S.over;
    $('go-tn').textContent='TURN '+S.turn;
    $('go-mn').textContent=mnt(S.cash+S.tre+stockValue());
    $('go-hp').textContent=S.happy+'%';
    $('go-dn').textContent=S.done+'回';
    const gr=$('go-reveal');
    if(gr){gr.replaceChildren();renderRevealBox(gr);renderPostMortemBlock(gr,'go');}
  }
  updateGeminiCooldownUI();
}

function render(){
  S.techGap=myTech()-worldAvgTech();
  const fis=calcFiscal();
  const off=isOfflineMode();
  $('hc').textContent=mnt(S.cash);$('ht').textContent=mnt(S.tre);
  $('hh').textContent=S.happy+'%';$('ha').textContent=off?'∞':S.ap;$('hs2').textContent=S.streak;
  $('box-t').classList.toggle('danger',S.tre<10);
  $('box-h').classList.toggle('danger',S.happy<=35);
  $('box-a').classList.toggle('danger',!off && S.ap<=0);

  $('tn').textContent=S.turn<=24?('T'+S.turn+'/24'):('T'+S.turn+'(延長)');$('dt').textContent=gdate(S.turn);
  $('nettag').textContent='収支:'+(fis.net>=0?'+':'')+mnt(fis.net);
  $('nettag').style.color=fis.net<0?'#dc2626':'#047857';
  const fxS=S.fx>=156?'(円安)':S.fx<135?'(円高警戒)':S.fx<=140?'(円高)':'';
  $('fxtag').textContent='1$=¥'+S.fx+fxS;
  $('techtag').textContent=myTech()+'/'+worldAvgTech();
  $('techtag').style.color=S.techGap<=-8?'#dc2626':S.techGap>=8?'#047857':'inherit';

  $('wc').textContent=Math.round(S.wc);$('wb').style.width=Math.min(100,S.wc)+'%';
  $('wb').style.background=S.wc>=70?'var(--red)':S.wc>=50?'var(--gold)':'var(--green)';
  $('kst').textContent=off
    ?(key()?'✈️ オフラインモード中（APIキー保持済・通信OFF）':'✈️ オフラインモード中（APIキー未登録・通信OFF）')
    :(key()?'✅ APIキー登録済み（Gemini連携ON）':'未登録（ローカル戦略シナリオで動作中）');
  const bNetOn=$('net-mode-on'), bNetOff=$('net-mode-off');
  if(bNetOn)bNetOn.classList.toggle('on',!off);
  if(bNetOff)bNetOff.classList.toggle('on',off);
  syncModelConfigUI();

  const dts=$('daily-task-st');
  if(dts){
    const dt=loadDailyTask();
    dts.textContent=`📅 今日の連続記録条件：📖コラム ${dt.col?'✅':'⬜'} ＋ 📘文法5問 ${dt.gram?'✅':'⬜'}`+(dt.col&&dt.gram?'（本日達成！）':'');
  }
  const pf=$('pending-foreshadow');
  if(S.pendingTags.length){
    pf.textContent='🔮 伏線待機中：'+(S.pendingTags.map(x=>G[x.g]).join('・'))+'（数ターン内に連動イベント発生）';
  }else pf.textContent='';

  renderReviewCard();
  const lvs=$('lvs');lvs.replaceChildren();
  for(const k in LV){const b=el('button',S.lv===k?'on':'',LV[k],lvs);b.onclick=()=>{S.lv=k;save();refill()}}
  const rec=$('rec');rec.replaceChildren();
  if(!S.hist.length)rec.textContent='まだ学習記録がありません。今日のコラムから始めよう！';
  else S.hist.slice(0,5).forEach(h=>el('div','','・'+h.d+' ['+h.g+'] '+h.t+'（'+h.s+'）',rec));

  const i=S.sel,r=REG[i],a=i?S.ai[i-1]:null;
  $('st').textContent=r.n+'（'+r.k+'）';
  $('ptabs').style.display=i===0?'flex':'none';
  $('pt1').classList.toggle('on',polTab===1);
  $('pt2').classList.toggle('on',polTab===2);
  $('pt3').classList.toggle('on',polTab===3);

  const sd=$('sd');sd.replaceChildren();
  if(i){
    appendWithWindIcon(sd,`資金 ${mnt(a.money)} / 技術 ${Math.round(a.tech)} / {WM}${a.wind} 🏭${a.fac}`);
    const sgeo=$('sgeo');
    sgeo.style.display='block';
    const others=REG.map((x,j)=>j!==i?`${x.n}:${(S.relM[i][j]>0?'+':'')+S.relM[i][j]}`:null).filter(Boolean).join(' / ');
    sgeo.textContent=`関係[${others}] ｜ ${a.lastAct}`;
  }else{
    sd.textContent=`税率 ${S.taxRate}% / 物価 ${S.inf.toFixed(1)}% / 債務 ${Math.round(S.debtRatio)}%`;
    $('sgeo').style.display='none';
  }

  const ac=$('ac');ac.replaceChildren();
  const mk=(t,cls,ty)=>{
    const b=el('button',cls,'',ac);
    appendWithWindIcon(b,t);
    b.disabled=!!S.over;
    b.onclick=()=>act(ty,i);
  };
  if(!i){
    if(polTab===1){
      mk('{WM}再エネ\n-20','btn-grn','wnd');
      mk('🏭 工場\n-24','btn-red','fac');
      mk('🔬 研究\n-'+resCost(),'btn-blu','res');
    }else if(polTab===2){
      mk('🏦 利上げ\n物価↓','btn-blu','ru');
      mk('🏦 利下げ\n景気↑','btn-pur','rd');
      mk('💸 補助金\n-15 幸福+9','btn-pnk','sb');
    }else{
      mk('🎓 教育\n-'+eduCost(),'btn-grn','edu');
      mk('🧾 増税\n税+2%','btn-blu','txu');
      mk('🏷 減税\n税-2%','btn-amb','txd');
    }
  }else{
    mk('📦 貿易\n+8','btn-blu','trd');
    mk('🌱 気候\n-10','btn-grn','clm');
    mk('💢 関税\n+6','btn-red','trf');
  }
  $('nt').textContent=S.over?'終了':'次ターン ▶';$('nt').disabled=!!S.over;
  showGameOver();
  if($('p2').classList.contains('on'))drawMap();
  if($('p3').classList.contains('on'))renderInd();
  if($('pm').classList.contains('on')&&['mk','geo','news','bag'].includes(popK))fillPop();
  updateGeminiCooldownUI();
}

/* ===== 2.5DアイランドSVG描画 ===== */
const sv=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.append(e);return e};
const tx=(p,x,y,t,z,f,w,an)=>{const e=sv('text',{x,y,'font-size':z,fill:f,'font-weight':w,'text-anchor':an||'middle'},p);e.textContent=t;return e};
function islandPath(cx,cy,rx,ry,seed){
  const pts=[];const n=14;
  for(let k=0;k<n;k++){
    const a=k/n*Math.PI*2;
    const wob=0.86+0.22*Math.sin(a*3+seed)+0.09*Math.cos(a*5-seed*1.7);
    pts.push([cx+Math.cos(a)*rx*wob,cy+Math.sin(a)*ry*wob]);
  }
  let d='M'+pts[0][0].toFixed(1)+' '+pts[0][1].toFixed(1);
  for(let k=0;k<n;k++){
    const p1=pts[k],p2=pts[(k+1)%n];
    const mx=(p1[0]+p2[0])/2,my=(p1[1]+p2[1])/2;
    d+=' Q'+p1[0].toFixed(1)+' '+p1[1].toFixed(1)+' '+mx.toFixed(1)+' '+my.toFixed(1);
  }
  return d+' Z';
}
function drawBigWind(g,x,y,cnt,sc){
  const ig=sv('g',{transform:`translate(${x} ${y}) scale(${sc})`},g);
  sv('rect',{x:-3,y:-14,width:6,height:28,rx:2,fill:'#f8fafc',stroke:'#0f172a','stroke-width':1.8},ig);
  const r=sv('g',{},ig);
  [0,120,240].forEach(a=>{const b=sv('g',{transform:`translate(0 -14) rotate(${a})`},r);sv('polygon',{points:'0,0 -4.5,-22 4.5,-22',fill:'#fff',stroke:'#0f172a','stroke-width':1.5},b)});
  r.append(sv('animateTransform',{attributeName:'transform',type:'rotate',from:'0 0 -14',to:'360 0 -14',dur:'5.5s',repeatCount:'indefinite'}));
  sv('circle',{cx:0,cy:-14,r:4.5,fill:'#10b981',stroke:'#fff','stroke-width':1.8},ig);
  sv('circle',{cx:18,cy:12,r:11.5,fill:'#047857',stroke:'#fff','stroke-width':2},ig);
  tx(ig,18,16.5,cnt,13,'#fff',900);
}
function drawBigFactory(g,x,y,cnt,sc){
  const ig=sv('g',{transform:`translate(${x} ${y}) scale(${sc})`},g);
  sv('rect',{x:7,y:-24,width:8,height:24,fill:'#ef4444',stroke:'#0f172a','stroke-width':1.8},ig);
  sv('circle',{cx:11,cy:-29,r:5,fill:'#e2e8f0',opacity:.9,class:'smk'},ig);
  sv('rect',{x:-20,y:-6,width:40,height:20,rx:3,fill:'#64748b',stroke:'#0f172a','stroke-width':1.8},ig);
  sv('rect',{x:-13,y:1,width:7,height:7,fill:'#fde047'},ig);
  sv('rect',{x:-1,y:1,width:7,height:7,fill:'#fde047'},ig);
  sv('circle',{cx:20,cy:12,r:11.5,fill:'#b91c1c',stroke:'#fff','stroke-width':2},ig);
  tx(ig,20,16.5,cnt,13,'#fff',900);
}
const SLOTS=[
  {cx:195,cy:334,rx:116,ry:50,seed:1.2},
  {cx:290,cy:94,rx:86,ry:44,seed:2.5},
  {cx:98,cy:94,rx:86,ry:44,seed:4.1},
  {cx:96,cy:204,rx:82,ry:42,seed:5.4},
  {cx:294,cy:204,rx:82,ry:42,seed:0.7}
];
function drawMap(){
  const m=$('map');m.replaceChildren();
  for(let j=0;j<13;j++)for(let i=0;i<7;i++){
    sv('path',{d:'M'+(i*62+(j%2)*28)+' '+(j*44+18)+'q10 -6 20 0t20 0',stroke:'#fff',fill:'none','stroke-width':2.2,opacity:.24},m);
  }
  const c1=sv('g',{class:'cloud',opacity:.45},m);sv('ellipse',{cx:80,cy:56,rx:36,ry:13,fill:'#fff'},c1);
  const c2=sv('g',{class:'cloud',opacity:.36,style:'animation-delay:-8s'},m);sv('ellipse',{cx:310,cy:264,rx:40,ry:13,fill:'#fff'},c2);
  REG.forEach((r,i)=>{
    const sl=SLOTS[i],sel=S.sel===i,a=i?S.ai[i-1]:null;
    const co2=i?a.co2:S.co2Total, res=i?a.res:S.resLv;
    const mode=co2>=25?'hell':res>=3?'lab':co2<=14?'trop':'norm';
    const pal={
      hell:{sand:'#44403c',top:'#57534e',cliff:'#1c1917',badge:'#dc2626'},
      lab:{sand:'#38bdf8',top:'#e0f2fe',cliff:'#0369a1',badge:'#0284c7'},
      trop:{sand:'#fef08a',top:'#4ade80',cliff:'#0f766e',badge:'#059669'},
      norm:{sand:'#fde68a',top:'#86efac',cliff:'#15803d',badge:'#16a34a'}
    }[mode];
    const g=sv('g',{style:'cursor:pointer'},m);g.onclick=()=>{S.sel=i;save()};
    sv('path',{d:islandPath(sl.cx,sl.cy+3,sl.rx+9,sl.ry+7,sl.seed),fill:sel?'#fde047':'rgba(255,255,255,.45)',opacity:sel?.9:.6},g);
    sv('path',{d:islandPath(sl.cx,sl.cy+11,sl.rx,sl.ry,sl.seed),fill:pal.cliff},g);
    sv('path',{d:islandPath(sl.cx,sl.cy,sl.rx,sl.ry,sl.seed),fill:pal.sand},g);
    sv('path',{d:islandPath(sl.cx,sl.cy-2,sl.rx*.84,sl.ry*.78,sl.seed+.2),fill:pal.top},g);
    const wnd=i?a.wind:S.wind, fac=i?a.fac:S.fac;
    const sp=i?36:48, sc=i?.82:1.0;
    drawBigWind(g,sl.cx-sp,sl.cy+2,wnd,sc);
    drawBigFactory(g,sl.cx+sp,sl.cy+4,fac,sc);
    const moneyTag=i?' '+mnt(a.money):'';
    const boxW=i?124:96;
    sv('rect',{x:sl.cx-boxW/2,y:sl.cy+sl.ry-10,width:boxW,height:22,rx:11,fill:'#fff',stroke:pal.badge,'stroke-width':2},g);
    tx(g,sl.cx,sl.cy+sl.ry+5,r.n+moneyTag,11,'#0f172a',900);
  });
}

function initApp(){
  S=load();
  S.techGap=myTech()-worldAvgTech();
  S.co2Cap=+(S.co2Total/Math.max(0.4,S.gdp/100)).toFixed(1);
  if(!S.series||!S.series.inf||!S.series.inf.length)pushSeries();
  loadMioMediaFromDB();
  initTTS();
  const p1El=$('p1');if(p1El)p1El.addEventListener('scroll',closeDictPop,{passive:true});
  render();refill();show('home');
  if('serviceWorker' in navigator){
    const regSW=()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{});};
    if(document.readyState==='complete')regSW();
    else window.addEventListener('load',regSW);
  }
}
document.addEventListener('DOMContentLoaded',initApp);
window.addEventListener('beforeunload',()=>{ttsStop(false);});
window.addEventListener('pagehide',()=>{ttsStop(false);});
