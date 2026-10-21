const key = 'stride-v1';
const now = new Date();
const dateKey = (d = now) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const defaults = { meals: [], workouts: [], water: 0, checkins: [] };
let data = { ...defaults, ...JSON.parse(localStorage.getItem(key) || '{}') };
const $ = s => document.querySelector(s);
const save = () => localStorage.setItem(key, JSON.stringify(data));
const dayName = ['日','一','二','三','四','五','六'];

function render() {
  const meals = data.meals.filter(x => x.date === dateKey());
  const workouts = data.workouts.filter(x => x.date === dateKey());
  const totals = meals.reduce((a,x) => ({calories:a.calories+x.calories,protein:a.protein+x.protein,carbs:a.carbs+x.carbs,fat:a.fat+x.fat}), {calories:0,protein:0,carbs:0,fat:0});
  const goals = { calories:2000, protein:120, carbs:220, fat:60 };
  $('#calorieValue').textContent = totals.calories;
  $('#calorieRemaining').textContent = Math.max(0, goals.calories-totals.calories);
  $('#calorieRing').style.background = `conic-gradient(var(--lime) ${Math.min(totals.calories/goals.calories*360,360)}deg, #e2e4d8 0deg)`;
  $('#calorieNote').textContent = totals.calories ? (totals.calories > goals.calories ? '今天已超过目标' : '稳步接近今日目标') : '从第一餐开始记录';
  [['protein','protein'],['carbs','carb'],['fat','fat']].forEach(([field,id]) => { $('#'+id+'Text').textContent = `${totals[field]} / ${goals[field]}g`; $('#'+id+'Bar').style.width = `${Math.min(100,totals[field]/goals[field]*100)}%`; });
  $('#workoutMinutes').textContent = workouts.reduce((a,x)=>a+x.minutes,0);
  $('#exerciseCount').textContent = workouts.length;
  $('#waterCount').textContent = data.water || 0;
  const log = [...meals.map(x=>({type:'meal',name:x.name,detail:`${x.protein}g 蛋白质 · ${x.carbs}g 碳水`,end:`${x.calories} kcal`})), ...workouts.map(x=>({type:'workout',name:x.name,detail:`${x.minutes} 分钟`,end:'完成'})), ...(data.water ? [{type:'water',name:'饮水补给',detail:`今日已喝 ${data.water} 杯水`,end:''}] : [])];
  $('#timeline').innerHTML = log.length ? log.map(x=>`<li><span class="log-dot ${x.type}"></span><div class="log-copy"><strong>${escapeHTML(x.name)}</strong><small>${x.detail}</small></div><span class="log-kcal">${x.end}</span></li>`).join('') : '<li class="empty-state">今天还没有记录。给自己一个小小的开始吧。</li>';
  renderCalendar(); renderStreak();
}
function renderCalendar() {
  const year = now.getFullYear(), month = now.getMonth(), first = new Date(year,month,1), days = new Date(year,month+1,0).getDate();
  let html = ''; for(let i=1;i<(first.getDay()||7);i++) html += '<span class="date blank"></span>';
  for(let d=1;d<=days;d++){ const k=dateKey(new Date(year,month,d)); html += `<button class="date ${data.checkins.includes(k)?'done':''} ${d===now.getDate()?'today':''}" data-date="${k}">${d}</button>`; }
  $('#calendar').innerHTML = html;
  $('#monthTotal').textContent = `${data.checkins.filter(x=>x.startsWith(`${year}-${String(month+1).padStart(2,'0')}`)).length} days`;
  document.querySelectorAll('.date[data-date]').forEach(b=>b.onclick=()=>{ const d=b.dataset.date, i=data.checkins.indexOf(d); i>-1?data.checkins.splice(i,1):data.checkins.push(d); save();render(); });
}
function renderStreak(){let count=0, cursor=new Date(now); while(data.checkins.includes(dateKey(cursor))){count++;cursor.setDate(cursor.getDate()-1)} $('#streakCount').textContent=String(count).padStart(2,'0'); let dots=''; for(let offset=-6;offset<=0;offset++){const d=new Date(now);d.setDate(now.getDate()+offset);dots+=`<span class="${data.checkins.includes(dateKey(d))?'done':''} ${offset===0?'today':''}" title="周${dayName[d.getDay()]}"></span>`}$('#weekDots').innerHTML=dots;}
function escapeHTML(s){return s.replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));}
$('#todayLabel').textContent = `TODAY · ${now.getMonth()+1}.${String(now.getDate()).padStart(2,'0')} · 周${dayName[now.getDay()]}`;
$('#openMeal').onclick=()=>$('#mealDialog').showModal(); $('#openWorkout').onclick=()=>$('#workoutDialog').showModal();
$('#mealForm').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);data.meals.push({date:dateKey(),name:f.get('name'),calories:+f.get('calories'),protein:+f.get('protein')||0,carbs:+f.get('carbs')||0,fat:+f.get('fat')||0});if(!data.checkins.includes(dateKey()))data.checkins.push(dateKey());save();e.target.reset();$('#mealDialog').close();render();});
$('#workoutForm').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);data.workouts.push({date:dateKey(),name:f.get('name'),minutes:+f.get('minutes')});if(!data.checkins.includes(dateKey()))data.checkins.push(dateKey());save();e.target.reset();$('#workoutDialog').close();render();});
$('#waterBtn').onclick=()=>{data.water=(data.water||0)+1;save();render();};
$('#quickWorkout').onclick=()=>{data.workouts.push({date:dateKey(),name:'20 分钟轻量训练',minutes:20});if(!data.checkins.includes(dateKey()))data.checkins.push(dateKey());save();render();};
$('#exportBtn').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=`stride-${dateKey()}.json`;a.click();URL.revokeObjectURL(a.href);};
$('#resetBtn').onclick=()=>{if(confirm('确定清空这台设备上的所有记录吗？')){data={...defaults};save();render();}};
render();
