const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const key='liancheng-v1',now=new Date(),fmt=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,dow=['周日','周一','周二','周三','周四','周五','周六'];
const plan=[
  ['周一','一','推','胸、肩、三头',45,'力量',['哑铃地板卧推','哑铃推举','窄距俯卧撑']],
  ['周二','二','核心＋轻有氧','核心与心肺',30,'核心',['平板支撑','死虫式','原地慢跑']],
  ['周三','三','拉','背、二头',45,'力量',['单臂哑铃划船','哑铃弯举','俯身飞鸟']],
  ['周四','四','主动恢复','拉伸与恢复',20,'拉伸',['猫牛式','髋部拉伸','肩颈放松']],
  ['周五','五','腿部＋核心','下肢力量',45,'力量',['高脚杯深蹲','罗马尼亚硬拉','侧平板支撑']],
  ['周六','六','自由运动','让身体去玩',40,'有氧',['攀岩 / 游泳 / 跑步','轻松散步']],
  ['周日','日','休息与复盘','安静地恢复',10,'拉伸',['轻度拉伸','本周复盘']]
];
const base={logs:{},photos:{},customExercises:{},review:'',profile:{promise:'平稳、克制、持续。',goal:'薄肌身材、清晰腹肌、稳定运动习惯',days:4,level:'刚开始建立习惯',gear:['自重','4–8kg 哑铃'],remind:'20:30'}};
const today=fmt(now), cur=plan[(now.getDay()+6)%7];
let shown=new Date(now.getFullYear(),now.getMonth(),1);
let data=base, snapshot, readFailed=false;
try {
  snapshot=localStorage.getItem(key);
  const saved=snapshot===null ? {} : JSON.parse(snapshot);
  for (const section of [saved,saved?.logs,saved?.photos,saved?.customExercises,saved?.profile]) {
    if (section!==undefined && (!section || typeof section!=='object' || Array.isArray(section))) throw new Error('Invalid log');
  }
  data={...base,...saved,profile:{...base.profile,...saved.profile}};
} catch {
  readFailed=true;
}

// Commit only after the write succeeds. Never overwrite an unreadable or newer copy.
function save(patch) {
  const next={...data,...patch};
  try {
    if (readFailed || localStorage.getItem(key)!==snapshot) {
      alert('无法读取原记录，或记录已在其他页面更新。请先记下本次输入，刷新后重试。');
      return false;
    }
    const json=JSON.stringify(next);
    localStorage.setItem(key,json);
    snapshot=json;
    data=next;
    return true;
  } catch {
    alert('未保存。请检查浏览器是否允许本地存储，以及剩余空间是否足够。');
    return false;
  }
}
function saveDay(fields) {
  return save({logs:{...data.logs,[today]:{...data.logs[today],...fields}}});
}
function sessions(log) {
  if (log?.status!=='done') return [];
  if (log.workouts) return log.workouts;
  // Existing v1 records have a single summary and no exercise values.
  const {part,type,title,note,exercises,difficulty}=log;
  return [{part,type,title,note,exercises,difficulty}];
}
function escapeText(text) {
  return String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}

const movesFor=p=>[...p[6],...(p===cur?(data.customExercises[today]||[]):[])];
const done=()=>Object.entries(data.logs).filter(([,v])=>v.status==='done').map(x=>x[0]);
const note=t=>{let e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2600)};

function render(){
  const dates=done(),start=new Date(now);
  start.setDate(now.getDate()-((now.getDay()+6)%7));
  let week=dates.filter(x=>x>=fmt(start)&&x<=today);
  let s=0,d=new Date(now);
  while(data.logs[fmt(d)]?.status==='done'){s++;d.setDate(d.getDate()-1)}
  $('#date').textContent=`${now.getFullYear()} 年 ${now.getMonth()+1} 月 ${now.getDate()} 日 · ${dow[now.getDay()]}`;
  $('#streak').textContent=s;
  $('#weekCount').textContent=`${week.length}/${data.profile.days}`;
  $('#monthCount').textContent=dates.filter(x=>x.slice(0,7)===today.slice(0,7)).length;
  $('#todayTag').textContent=`TODAY · ${cur[2]}`;
  $('#planDay').textContent=`${cur[0]} · ${cur[2]}`;
  $('#todayTitle').textContent=cur[3];
  $('#todayDesc').textContent=`宿舍哑铃与自重 · 预计 ${cur[4]} 分钟`;
  $('#chips').innerHTML=movesFor(cur).map(x=>`<span>${escapeText(x)}</span>`).join('');
  let cats=['力量','有氧','核心','拉伸'];
  $('#progress').innerHTML=cats.map(c=>{let n=week.filter(x=>sessions(data.logs[x]).some(w=>w.part===c)).length;return `<div class="progressrow"><span>${c==='有氧'?'跑步 / 有氧':c}</span><i><em style="width:${Math.min(n*50,100)}%"></em></i><b>${n}/2</b></div>`}).join('');
  $('#weekPct').textContent=`${Math.min(100,Math.round(week.length/data.profile.days*100))}%`;
  $('#plans').innerHTML=plan.map((p,i)=>`<article class="plan ${p===cur?'current':''}"><div><span class="day">${p[1]}</span><span><h3>${p[3]}</h3><small>${p[2]} · ${p[4]} 分钟</small></span><button data-p="${i}">记录</button></div><details><summary>查看动作</summary>${movesFor(p).map(x=>'· '+escapeText(x)).join('<br>')}</details></article>`).join('');
  $$('[data-p]').forEach(b=>b.onclick=()=>openWork(plan[+b.dataset.p]));
  $('#finishToday').innerHTML=(data.logs[today]?.status==='done'?'编辑今天的训练':'完成今天的训练')+' <i>→</i>';
  calendar();
  growth();
  profile();
}

function calendar(){
  const y=shown.getFullYear(),m=shown.getMonth();
  const first=(new Date(y,m,1).getDay()+6)%7,last=new Date(y,m+1,0).getDate();
  $('#month').textContent=`${y} 年 ${m+1} 月`;
  let h='<span></span>'.repeat(first);
  for(let i=1;i<=last;i++){
    const date=fmt(new Date(y,m,i)),log=data.logs[date];
    const state=log?.status==='done'?'done':log?.status==='skip'?'skip':log?'recorded':'';
    h+=`<button data-d="${date}" class="${state} ${date===today?'today':''}">${i}</button>`;
  }
  $('#calendar').innerHTML=h;
  $$('[data-d]').forEach(button=>{
    if(button.classList.contains('recorded')) button.style.boxShadow='inset 0 -3px var(--green)';
    button.onclick=()=>showDay(button.dataset.d);
  });
  const view=$('#photoView');
  view.replaceChildren();
  if(data.photos[today]) {
    const photo=document.createElement('img');
    photo.src=data.photos[today];
    photo.alt='今日照片';
    view.append(photo);
  }
}
function growth(){
  const ds=done().filter(x=>x.startsWith(today.slice(0,7)));
  const m=ds.length;
  $('#gm').textContent=m;
  $('#rate').textContent=Math.min(100,Math.round(m/Math.max(1,Math.ceil(now.getDate()/7)*data.profile.days)*100));
  let f=[['胸 / 肩',/推/],['背 / 二头',/拉/],['腿 / 核心',/腿|核心/],['有氧 / 自由',/有氧|自由/]];
  $('#freq').innerHTML=f.map(([n,r])=>{let v=ds.filter(x=>sessions(data.logs[x]).some(w=>r.test(w.type))).length;return `<div class="freq"><span>${n}</span><i><em style="width:${Math.min(v*25,100)}%"></em></i><b>${v} 次</b></div>`}).join('');
  $('#review').value=data.review||'';
  drawMetric();
}
function profile(){let f=$('#profile');for(let k in data.profile){let e=f.elements[k];if(k==='gear')$$('[name=gear]').forEach(x=>x.checked=data.profile.gear.includes(x.value));else if(e)e.value=data.profile[k]}}

const work=$('#workout'), feel=$('#feelForm');
for (const form of [work,feel]) {
  const close=form.querySelector('.close');
  close.type='button';
  close.onclick=()=>form.closest('dialog').close();
}
const difficulty=work.elements.difficulty;
const difficultyLabel=difficulty.parentElement.firstChild;
difficulty.oninput=()=>{difficultyLabel.textContent='主观难度 '+difficulty.value+' / 10'};

function openWork(p=cur) {
  const saved=sessions(data.logs[today]).find(w=>w.type===p[2]);
  $('#workTitle').textContent=p[3]+' · 训练记录';
  // Match repeated names in order, including custom moves added after the first save.
  const remaining=[...(saved?.exercises || [])];
  const rows=movesFor(p).map(name=>{
    const i=remaining.findIndex(row=>row.name===name);
    if (i>=0) return remaining.splice(i,1)[0];
    return saved ? {name} : {name,sets:3,reps:10,weight:6};
  }).concat(remaining);
  $('#rows').innerHTML=rows.map(row=>`
    <div class="exrow" style="grid-template-columns:repeat(3,minmax(0,1fr))">
      <b>${escapeText(row.name)}</b>
      <label>组数<input name="sets" type="number" min="0" inputmode="numeric" value="${row.sets??''}"></label>
      <label>次数<input name="reps" type="number" min="0" inputmode="numeric" value="${row.reps??''}"></label>
      <label>重量 kg<input name="weight" type="number" min="0" step="any" inputmode="decimal" value="${row.weight??''}"></label>
    </div>`).join('');
  work.dataset.part=p[5];
  work.dataset.type=p[2];
  work.dataset.title=p[3];
  work.elements.note.value=saved?.note??'';
  difficulty.value=saved?.difficulty??6;
  difficulty.oninput();
  $('#workDialog').showModal();
}
$('#finishToday').onclick=()=>{
  const latest=data.logs[today];
  const selected=latest?.status==='done' ? plan.find(p=>p[2]===latest.type) : cur;
  openWork(selected);
};
work.onsubmit=e=>{
  e.preventDefault();
  const exercises=$$('#rows .exrow').map(row=>{
    const value=name=>{
      const input=row.querySelector('[name='+name+']');
      return input.value==='' ? null : input.valueAsNumber;
    };
    return {name:row.querySelector('b').textContent,sets:value('sets'),reps:value('reps'),weight:value('weight')};
  });
  const {part,type,title}=work.dataset;
  const entry={part,type,title,exercises,difficulty:difficulty.valueAsNumber,note:work.elements.note.value};
  const workouts=sessions(data.logs[today]).filter(w=>w.type!==type);
  workouts.push(entry);
  if (!saveDay({status:'done',part,type,title,note:entry.note,workouts,reason:undefined})) return;
  $('#workDialog').close();
  render();
  note('训练已保存，点打卡日历可查看明细。');
};

const detail=document.createElement('dialog');
detail.innerHTML='<button class="close" aria-label="关闭">×</button><p class="eyebrow">DAILY LOG</p><h2></h2><div></div>';
detail.querySelector('button').onclick=()=>detail.close();
document.body.append(detail);
function showDay(date) {
  const log=data.logs[date];
  if (!log) return note('这一天还没有记录。');
  detail.querySelector('h2').textContent=date;
  const body=detail.querySelector('div');
  body.replaceChildren();
  function line(text,tag='p') {
    const el=document.createElement(tag);
    el.textContent=text;
    el.style.whiteSpace='pre-wrap';
    el.style.overflowWrap='anywhere';
    body.append(el);
    return el;
  }
  if (log.status==='skip') line('休息原因：'+log.reason);
  for (const session of sessions(log)) {
    line(session.title,'h3');
    for (const row of session.exercises||[]) {
      line(`${row.name}\n${row.sets??'—'} 组 · ${row.reps??'—'} 次 · ${row.weight??'—'} kg`);
    }
    if (session.difficulty!=null) line('主观难度 '+session.difficulty+' / 10');
    if (session.note) line('备注：'+session.note);
    const p=plan.find(p=>p[2]===session.type);
    if (date===today && p) {
      const edit=line('编辑这次训练','button');
      edit.className='outline';
      edit.onclick=()=>{detail.close();openWork(p)};
    }
  }
  if (log.measurements?.length) {
    line('围度与能力','h3');
    for (const item of log.measurements) line(item);
  }
  if (log.feel) {
    line('身体感受','h3');
    line([log.feel.sleep,log.feel.mood,log.feel.body].filter(Boolean).join(' · '));
  }
  detail.showModal();
}

$$('nav button,[data-tab=me]').forEach(b=>b.onclick=()=>{let t=b.dataset.tab;$$('.page').forEach(x=>x.classList.toggle('active',x.id===t));$$('nav button').forEach(x=>x.classList.toggle('active',x.dataset.tab===t));scrollTo(0,0)});
$('#skipOpen').onclick=()=>$('#skipDialog').showModal();
$('.reasons').onclick=e=>{
  if (e.target.tagName!=='BUTTON') return;
  e.preventDefault();
  if (data.logs[today]?.status==='done' && !confirm('改为休息会替换今天的训练明细，确定继续吗？')) return;
  if (!saveDay({status:'skip',reason:e.target.value,workouts:undefined,part:undefined,type:undefined,title:undefined,note:undefined})) return;
  $('#skipDialog').close();
  render();
  note('已标记。恢复时，从最小行动开始。');
};
$('#feel').onclick=()=>{
  feel.reset();
  for (const [k,v] of Object.entries(data.logs[today]?.feel||{})) {
    if (feel.elements[k]) feel.elements[k].value=v;
  }
  $('#feelDialog').showModal();
};
feel.onsubmit=e=>{
  e.preventDefault();
  if (!saveDay({status:data.logs[today]?.status||'note',feel:Object.fromEntries(new FormData(feel))})) return;
  $('#feelDialog').close();
  calendar();
  note('已收下今天的感受。');
};
$('#prev').onclick=()=>{shown.setMonth(shown.getMonth()-1);calendar()};
$('#next').onclick=()=>{shown.setMonth(shown.getMonth()+1);calendar()};
$('#photo').onchange=e=>{
  const file=e.target.files[0];
  if (!file) return;
  const reader=new FileReader();
  reader.onload=()=>{
    if (!save({photos:{...data.photos,[today]:reader.result}})) return;
    calendar();
    note('照片已保存在本机。');
  };
  reader.readAsDataURL(file);
};
$('#measure').onclick=()=>{
  const item=prompt('记录一个围度或能力指标，例如腰围 78 cm、平板支撑 45 秒、俯卧撑 12 次、跑步配速 5:30')?.trim();
  if (!item) return;
  const log=data.logs[today];
  if (!saveDay({status:log?.status||'note',measurements:[...(log?.measurements||[]),item]})) return;
  calendar();
  drawMetric();
  note('已保存，点打卡日历可查看。');
};

// Keep every free-text entry. Plot the last matching measurement per day.
const metrics={
  '平板支撑':{pattern:/^平板支撑[：:\s]*(\d+(?:\.\d+)?)\s*(?:秒|s)?$/i,example:'平板支撑 45 秒'},
  '俯卧撑':{pattern:/^俯卧撑[：:\s]*(\d+)\s*(?:次|个)?$/,example:'俯卧撑 12 次'},
  '跑步配速':{pattern:/^(?:跑步)?配速[：:\s]*(\d+)[:：]([0-5]\d)(?:\s*\/\s*(?:km|公里))?$/i,example:'跑步配速 5:30'}
};
function drawMetric() {
  const metric=metrics[$('#metric').value];
  const points=[];
  for (const date of Object.keys(data.logs).sort()) {
    const entries=data.logs[date].measurements||[];
    for (let i=entries.length-1;i>=0;i--) {
      const match=entries[i].match(metric.pattern);
      if (!match) continue;
      const value=match[2]===undefined ? Number(match[1]) : Number(match[1])*60+Number(match[2]);
      if (Number.isFinite(value)) points.push({date,value,label:entries[i]});
      break;
    }
  }
  const svg=$('.chart svg'), axis=$('.chart .axis');
  svg.style.display=points.length?'block':'none';
  axis.replaceChildren();
  if (!points.length) {
    $('#caption').textContent='暂无数据。在「打卡 → 围度记录」输入“'+metric.example+'”即可记录。';
    return;
  }
  const recent=points.slice(-12);
  const values=recent.map(p=>p.value);
  const min=Math.min(...values), max=Math.max(...values);
  const coords=recent.map(({value},i)=>({
    x:recent.length===1?165:10+310*i/(recent.length-1),
    y:max===min?65:100-80*((value-min)/(max-min))
  }));
  svg.innerHTML='<path d="M8 100H322M8 65H322M8 30H322"/><path class="line" d="M'+
    coords.map(p=>p.x+' '+p.y).join(' L')+'"/>'+
    coords.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="4"/>`).join('');
  for (const entry of new Set([recent[0],recent[recent.length-1]])) {
    const span=document.createElement('span');
    span.textContent=entry.date;
    axis.append(span);
  }
  axis.style.justifyContent=recent.length===1?'center':'space-between';
  $('#caption').textContent='最近一次 · '+recent[recent.length-1].label;
}
$('#metric').onchange=drawMetric;
$('#saveReview').onclick=()=>{
  if (save({review:$('#review').value})) note('月度复盘已保存。');
};
$('#profile').onsubmit=e=>{
  e.preventDefault();
  const f=new FormData(e.target);
  if (!save({profile:{...data.profile,...Object.fromEntries(f),gear:f.getAll('gear'),days:+f.get('days')}})) return;
  render();
  note('你的计划已更新。');
};
$('#custom').onclick=()=>{
  const v=prompt('想加入什么动作？')?.trim();
  if (!v) return;
  const moves=[...(data.customExercises[today]||[]),v];
  if (!save({customExercises:{...data.customExercises,[today]:moves}})) return;
  render();
  note('已加入今天的动作清单。');
};
$('#reset').onclick=()=>{
  if (confirm('确定清除这台设备上的训练记录吗？')) {
    localStorage.removeItem(key);
    location.reload();
  }
};
$('#toast').style.pointerEvents='none';
if (readFailed) note('原记录暂时无法读取，已暂停写入。');
$('#quote').textContent=['今天的训练，是给未来身体的一笔长期投资。','不追求极端，追求下一次还愿意开始。','力量不是一次证明，而是很多次平静的兑现。','把身体照顾好，日子会变得更有底气。'][now.getDate()%4];
render();
