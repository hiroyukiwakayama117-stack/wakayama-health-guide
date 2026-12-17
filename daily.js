'use strict'
const $=id=>document.getElementById(id), key='waka.daily.v1'
const metrics=[['体重','kg',1,500],['体脂肪率','%',0.1,100],['腹囲','cm',1,400],['基礎代謝','kcal',1,9000]]
const habits=[['摂取量','kcal',0,30000],['運動','分',0,1440],['睡眠','時間',0,24],['歩数','歩',0,200000]]
const tags=['塩分が多めの食事','遅い夕食','間食あり','外食','飲酒','入浴した']
const date=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const now=()=>date(new Date()),shift=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),short=d=>d.slice(5).replace('-','/')
const fmt=n=>n==null?'—':+n.toFixed(2),delta=n=>(n>0?'+':'')+fmt(n)
let data=null,sample=false,idx=0,days=0
try{data=JSON.parse(localStorage.getItem(key))}catch{$('status').textContent='保存データを読み込めません。ブラウザの設定を確認してください。'}
function fields(id,arr){
 $(id).innerHTML=arr.map(([label,u,min,max],i)=>`<label>${label}（${u}）<input type=number inputmode=decimal min="${min}" max="${max}" step="${u==='歩'||u==='kcal'||u==='分'?1:0.1}" ${id==='base'&&!i?'required':''}></label>`).join('')
}
for(let id of ['base','measure','goals','life'])fields(id,id==='life'?habits:metrics)
$('tags').innerHTML=tags.map(t=>'<label><input type=checkbox> '+t+'</label>').join('')
const inputs=id=>[...$(id).querySelectorAll('input')]
const read=id=>inputs(id).map(e=>e.value===''?null:e.valueAsNumber)
const write=(id,v)=>inputs(id).forEach((e,i)=>e.value=v?.[i]??'')
function save(next){
 if(sample)return
 if(next){
 const snapshot=({start,base,goals,check,checkDate,targets})=>structuredClone({start,base,goals,check,checkDate,targets})
 const old=snapshot(data||next)
 next.initial=data?.initial||old
 next.history=data?.history||[]
 if(JSON.stringify(old)!==JSON.stringify(snapshot(next)))next.history=[...next.history,{...old,until:now()}]
 }
 try{
 if(next&&JSON.stringify(JSON.parse(localStorage.getItem(key)))!==JSON.stringify(data)){
 $('status').textContent='別の画面で記録が更新されました。入力内容を控え、再読み込みしてください。'
 $('status').scrollIntoView();return false
 }
 if(next)localStorage.setItem(key,JSON.stringify(next));else localStorage.removeItem(key)}
 catch{$('status').textContent='保存できませんでした。空き容量とブラウザの保存設定を確認してください。';$('status').scrollIntoView();return}
 data=next;render();window.scrollTo(0,0);return true
}
function openForm(id){
 $('status').textContent=''
 for(let n of ['config','entry'])$(n).hidden=id!==n
 if(id)$(id).scrollIntoView()
}
document.querySelectorAll('.cancel').forEach(b=>b.onclick=()=>{journal.reset();openForm();window.scrollTo(0,0)})
$('setup').onclick=$('start').onclick=()=>{
 $('begin').max=now();$('begin').value=data?.start||now()
 write('base',data?.base);write('goals',data?.goals);openForm('config');checkup.load(data?.check)
}
$('config').onsubmit=e=>{
 e.preventDefault()
 let start=$('begin').value,records=data?.records||{}
 if(Object.keys(records).some(d=>d<start))return alert('開始日より前に記録があります。最初の記録日以前を選んでください。')
 let check=checkup.read(),minor=check.q7?.[0]==='1'
 if(minor&&!check.guardian)return alert('保護者と一緒に確認してください。')
 if(save({...data,start,check,checkDate:now(),base:read('base'),goals:minor?[null,null,null,null]:read('goals'),records})){
 idx=0;days=0;render();$('chart').scrollIntoView()
 }
}
function edit(d){
 if(!data)return $('start').click()
 $('day').min=data.start;$('day').max=now();$('day').value=d
 let row=data.records[d]
 $('reviewed').checked=!!row?.reviewed;$('mode').textContent=row?'保存済みの記録を編集します。':'新しい記録です。'
 write('measure',row?.m);write('life',row?.h);journal.edit(row);$('memo').value=row?.note||''
 inputs('tags').forEach((el,i)=>el.checked=row?.tags.includes(i)||false)
 $('remove').hidden=!row;openForm('entry')
}
$('today').onclick=()=>edit(now())
$('day').onchange=()=>{if($('day').validity.valid)edit($('day').value)}
$('entry').onsubmit=e=>{
 e.preventDefault()
 let row={...data.records[$('day').value],reviewed:$('reviewed').checked,m:read('measure'),h:read('life'),note:$('memo').value.trim(),tags:inputs('tags').flatMap((el,i)=>el.checked?[i]:[])}
 journal.commit($('day').value,row)
}
$('remove').onclick=async()=>{
 if(!confirm('この日の食事分析・写真を含む記録を削除しますか？'))return
 let records={...data.records},d=$('day').value,old=records[d];delete records[d]
 if(save({...data,records})){journal.reset();try{await journal.erase(journal.ids(old))}catch{alert('写真を削除できませんでした。')}}
}
$('clear').onclick=async()=>{
 if(confirm('初回情報、設定履歴、写真、全日分の記録を消去します。元に戻せません。')&&save(null)){
 journal.reset();$('config').reset()
 try{await journal.clear()}catch{alert('写真の消去に失敗しました。再度お試しください。')}
 }
}
$('download').onclick=journal.download
function series(i){
 let map=new Map([[data.start,data.base[i]]])
 for(let [d,r] of Object.entries(data.records))if(r.m[i]!=null)map.set(d,r.m[i])
 return [...map].filter(a=>a[1]!=null).sort(([a],[b])=>a.localeCompare(b))
}
function graph(){
 let [name,u]=metrics[idx],all=series(idx),end=now(),start=days?shift(end,1-days):data.start
 let pts=all.filter(([d])=>d>=start),goal=data.goals[idx]
 $('progress').innerHTML=idx===0?lifeGuide.progress(data,all):''
 $('metric').textContent=name+'の推移（'+u+'）'
 $('range').replaceChildren()
 for(let n of [7,30,90,0]){let b=document.createElement('button');b.textContent=n?n+'日':'全期間';b.className=n===days?'on':'';b.onclick=()=>{days=n;graph()};$('range').append(b)}
 $('legend').textContent=pts.length+'日分の実測値　'+(goal!=null?'金色の破線は目標 '+goal+u:'')+'　空白日は未計測'
 if(!pts.length){$('plot').textContent='この期間に記録はありません。';return}
 let vals=pts.map(a=>a[1]);if(goal!=null)vals.push(goal)
 if(idx===0&&data.start>=start)vals.push(data.base[0]);let min=Math.min(...vals),max=Math.max(...vals),pad=Math.max(.2,(max-min)*.15)
 min-=pad;max+=pad
 let x=d=>start===end?189:50+278*(Date.parse(d)-Date.parse(start))/Math.max(86400000,Date.parse(end)-Date.parse(start)),y=v=>16+132*(max-v)/(max-min)
 let svg=idx===0&&data.start>=start?'<circle cx="'+x(data.start)+'" cy="'+y(data.base[0])+'" r="7" fill="none" stroke="#ffc878"/>':''
 for(let i=0;i<=4;i++){let v=max-(max-min)*i/4;svg+='<path stroke="#ffffff30" d="M47 '+y(v)+'H334"/><text x="42" text-anchor="end" y="'+(y(v)+4)+'">'+fmt(v)+'</text>'}
 if(goal!=null)svg+='<path stroke="#f5c27d" stroke-width="2" stroke-dasharray="5 5" d="M47 '+y(goal)+'H334"/>'
 pts.forEach(([d,v],i)=>{
 let last=pts[i-1]
 if(last&&shift(last[0],1)===d)svg+=`<path stroke="#91e2ca" stroke-width="2.6" d="M${x(last[0])} ${y(last[1])}L${x(d)} ${y(v)}"/>`
 svg+=`<circle cx="${x(d)}" cy="${y(v)}" r="${i===pts.length-1?4:2.6}" fill="#dbf8ec"><title>${d}　${v}${u}</title></circle>`
 })
 $('plot').innerHTML=`<svg viewBox="0 0 355 182" font-size="12" fill="#deebe9" aria-label="${name}推移"><text x="45" y="174">${short(start)}</text><text x="334" y="174" text-anchor="end">${short(end)}</text>${svg}</svg>`
}
function feedback(){
 let keys=Object.keys(data.records).sort(),d=keys.at(-1)||data.start,t=data.records[d],prev=data.records[shift(d,-1)],weights=series(0),lookup=new Map(weights)
 $('stamp').textContent=d
 let lines=[],w=lookup.get(d),prior=lookup.get(shift(d,-1))
 if(d!==now())lines.push('今日はまだ未記録です。最新の記録を表示しています。')
 if(w!=null&&prior!=null)lines.push('<b>前日比 '+delta(w-prior)+' kg</b>　'+(w===prior?'前日と同じ体重です。':'朝の体重が'+(w>prior?'増えました。':'減りました。')+'前日の過ごし方を見てみましょう。'))
 else lines.push('前日と当日の体重がそろうと、増減を表示します。')
 function avg(pairs,n){let vs=pairs.filter(([k,v])=>v!=null&&k>=shift(d,-6-n)&&k<=shift(d,-n)).map(a=>a[1]);return [vs.length,vs.reduce((a,b)=>a+b,0)/vs.length]}
 let [n,a]=avg(weights,0),[m,b]=avg(weights,7)
 if(n)lines.push('直近7日の平均は <b>'+fmt(a)+' kg</b>（'+n+'日分）。'+(n>=3&&m>=3?'前の7日間（'+m+'日分）との差は '+delta(a-b)+' kg です。':'各週3日以上の体重で週平均を比較します。'))
 if(prev?.tags.length)lines.push('前日の記録　'+prev.tags.map(i=>tags[i]).join('・')+(prev.tags.includes(0)?'。塩分の多い食事の後は、一時的に水分をため込むことがあります。':''))
 if(t?.tags.length)lines.push('当日の記録　'+t.tags.map(i=>tags[i]).join('・'))
 let changes=[]
 habits.forEach(([label,u],i)=>{
 let rows=keys.map(k=>[k,data.records[k].h[i]]),[cnt,val]=avg(rows,0),[oldCnt,old]=avg(rows,7)
 let latest=(i===2?t:prev)?.h[i],today=t?.h[i]
 if(latest==null&&today==null&&!cnt)return
 let diff=cnt>=3&&oldCnt>=3?val-old:null
 if(diff)changes.push(label+'が'+(diff>0?'増えた':'減った'))
 lines.push('<b>'+label+'</b>　'+(i!==2&&latest!=null?'前日 '+latest+u+'　':'')+(today!=null?'当日 '+today+u+'　':'')+(cnt?'7日平均 '+fmt(val)+u+'（'+cnt+'日分）':'')+(diff!=null?'　前週比 '+delta(diff)+u+'（前週'+oldCnt+'日分）':''))
 })
 if(changes.length&&n>=3&&m>=3)lines.push('週平均の体重が'+(a>b?'増えた':a<b?'減った':'変わらなかった')+'時期に、'+changes.join('、')+'という変化が重なりました。')
 let comparisons=[]
 for(let i=0;i<tags.length;i++){
 let sets=[[],[]]
 for(let k of keys){
 let next=shift(k,1),row=data.records[k]
 if(k<shift(d,-60)||!row.reviewed||!lookup.has(k)||!lookup.has(next))continue
 sets[+row.tags.includes(i)].push(lookup.get(next)-lookup.get(k))
 }
 if(sets.every(v=>v.length>=3)){
 let av=sets.map(v=>v.reduce((a,b)=>a+b,0)/v.length)
 comparisons.push(tags[i]+'の翌朝 '+delta(av[1])+'kg（'+sets[1].length+'日）、該当なし '+delta(av[0])+'kg（'+sets[0].length+'日）')
 }
 }
 if(comparisons.length)lines.push('<b>習慣別に見る翌朝の変化</b><br>直近60日間の前日比の平均です。ほかの生活条件も異なります。<br>'+comparisons.join('<br>'))
 else lines.push('生活習慣の確認済み記録が「該当あり・なし」各3日以上あり、両日の体重がそろうと、翌朝の増減を比較できます。')
 let task=!t?'まず朝の体重と昨夜の睡眠を記録しましょう。':t.h[2]==null?'昨夜の睡眠時間を追加して、翌朝の調子もメモしましょう。':t.h[2]<7?'今夜は寝る準備を少し早め、朝の疲れをメモしましょう。':t.tags.includes(1)?'夕食の時間と翌朝の空腹感をセットで記録してみましょう。':t.h[1]===0?'体調に無理のない範囲で座りっぱなしの時間を区切ってみましょう。':t.h[0]==null?'飲み物や間食も含めて食事内容をメモしましょう。':'明日も同じ条件で測り、週平均と見比べましょう。'
 lines.push('<b>次の一歩</b>　'+task)
 $('tips').innerHTML=lines.map(s=>'<p>'+s+'</p>').join('')
}
function render(){
 journal.render()
 $('history').replaceChildren()
 if(data)for(let [i,v] of [data.initial||data,...(data.history||[]),data].entries()){
 let p=document.createElement('p')
 p.textContent=(i===0?'初回登録':v.until?v.until+' 変更前':'現在')+' ｜ '+v.start+' 開始　'+metrics.map(([n,u],j)=>n+' '+fmt(v.base[j])+' → '+fmt(v.goals[j])+u).join(' ／ ')
 $('history').append(p)
 }
 openForm()
 lifeGuide.advice(data);checkup.report(data);$('foodLog').hidden=sample
 let recent=data&&Object.keys(data.records).filter(k=>data.records[k].meals?.length).sort().at(-1)
 $('lastMeal').hidden=!recent||sample
 $('lastMeal').onclick=()=>openFood(recent)
 $('foodInfo').textContent=recent?recent+' 食事計 '+data.records[recent].mealKcal+' kcal':''
 $('board').hidden=!data;$('intro').hidden=!!data
 $('notice').replaceChildren()
 for(let id of ['setup','today','clear','download'])$(id).hidden=sample
 if(sample){let exit=document.createElement('button');exit.textContent='例を閉じる';exit.onclick=()=>{sample=false;data=null;render()};$('notice').append('架空の記入例・保存されません　',exit)}
 if(!data){$('progress').replaceChildren();checkup.load();$('log').replaceChildren();$('tips').replaceChildren();$('cards').replaceChildren();$('plot').replaceChildren();return}
 $('asof').textContent=data.start+' 開始'
 $('cards').replaceChildren()
 metrics.forEach(([name,u],i)=>{
 let [d,v]=series(i).at(-1)||[],goal=data.goals[i],base=data.base[i],b=document.createElement('button')
 b.className=i===idx?'on':''
 b.innerHTML=`<b>${name}</b><small>${d?short(d)+' 最新':'未計測'}</small><strong>${fmt(v)}</strong> ${u}<small>開始 ${fmt(base)} → 目標 ${fmt(goal)}</small><small>開始比 ${base!=null&&v!=null?delta(v-base)+(i===1?'pt':u):'—'}</small>`
 b.onclick=()=>{idx=i;render();$('chart').scrollIntoView({block:'nearest'})};$('cards').append(b)
 })
 graph();feedback()
 $('log').replaceChildren()
 for(let d of Object.keys(data.records).sort().reverse()){
 let r=data.records[d],b=document.createElement('button')
 b.textContent=d+'　'+[...r.m,...r.h].map((v,i)=>v==null?'':[...metrics,...habits][i][0]+v+[...metrics,...habits][i][1]).filter(Boolean).join(' ／ ')+' '+r.tags.map(i=>tags[i]).join('・')+' '+r.note+' '+(r.sport||[]).map(e=>e.name+e.min+'分').join('・')+' '+(r.plates||[]).map(x=>x.note).join(' ')+' '+(r.change||'')+(journal.ids(r).length?' 写真'+journal.ids(r).length+'枚':'')
 b.disabled=sample;b.onclick=()=>edit(d);$('log').append(b)
 }
}
$('demo').onclick=()=>{
 sample=true;data={checkDate:shift(now(),-20),check:{q7:["0"],q34:["1","5","13"],q32:["3","4","7"],week0:["4〜7日"],week1:["1〜3日"],week5:["1〜3日"],q38:["5"]},start:shift(now(),-20),base:[68,32,86,1350],goals:[65,29,82,1360],records:{}}
 for(let i=0;i<=20;i++)data.records[shift(data.start,i)]={m:[fmt(68-i*.073+Math.sin(i*1.8)*.24),fmt(32-i*.05),fmt(86-i*.07),1350+i],h:[1900-i*5,i%3?12+i:0,fmt(6+i*.06),5000+i*120],sport:i%3?[{name:'散歩',min:12+i}]:[],change:i===10?'夕食後の散歩を延長':'',note:'',reviewed:true,tags:i%3===1?[0,3]:[]}
 render()
}
window.addEventListener('storage',e=>{if(e.key===key)location.reload()})
render()
$('foodLog').onclick=()=>openFood(now())
function openFood(date){
 if(sample)return
 if(!data){$('start').click();$('status').textContent='先に開始値を登録してください。';return}
 if(!$('entry').hidden||!$('config').hidden){alert('入力中の記録を保存するか閉じてください。');return}
 const logs={}
 for(const [d,r] of Object.entries(data.records))if(r.meals?.length)logs[d]=r.meals
 nutriSnap({title:'わたしの食事記録',min:data.start,today:now(),date,logs,targets:data.targets,saveGoal:v=>{if(!save({...data,targets:v}))throw Error()},save:(d,rows,{k,s})=>{
 let r=structuredClone(data.records[d]||{m:[null,null,null,null],h:[null,null,null,null],tags:[],note:''})
 if(r.h[0]!=null&&r.h[0]!==r.mealKcal&&!confirm('手入力の摂取量を食事分析の合計で置き換えますか？'))return false
 r.nutrients=rows.length?s:null;r.meals=rows;r.mealKcal=rows.length?k:null;r.h[0]=r.mealKcal
 return save({...data,records:{...data.records,[d]:r}})
 }})
}
if(location.hash==='#snap')$('foodLog').click()
