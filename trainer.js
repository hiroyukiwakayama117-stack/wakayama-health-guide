'use strict'
const $=s=>document.getElementById(s),enc=new TextEncoder(),safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),today=()=>date(new Date()),move=(n,d=today())=>date(new Date(Date.parse(d+'T12:00:00')+86400000*n))
const uid=()=>crypto.randomUUID(),hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s)))).join('-')
let db,secret,key,raw,salt,demo=false,cal=false,day=today(),timer
async function persist(obj){
 if(!demo){
 const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},secret,enc.encode(JSON.stringify(obj)))
 const next=JSON.stringify({iv:[...iv],salt,bytes:[...new Uint8Array(cipher)]})
 if(localStorage.getItem(key)!==raw)throw Error('別の画面で変更されています。ロックして開き直してください。')
 localStorage.setItem(key,next);raw=next
 }
 db=obj
}
$('login').onsubmit=async e=>{
 e.preventDefault()
 let name=$('trainer').value.normalize('NFKC').replace(/\s/g,'')
 if(!name)return
 $('msg').textContent='確認中…'
 try{
 key='trainer.v1.'+await hash(name);raw=localStorage.getItem(key)
 let saved=JSON.parse(raw)
 if(!!saved===(e.submitter?.value==='new'))return $('msg').textContent=saved?'登録済みです。「担当一覧を開く」を選択してください。':'このブラウザに登録がありません。'
 salt=saved?.salt||[...crypto.getRandomValues(new Uint8Array(16))]
 let material=await crypto.subtle.importKey('raw',enc.encode($('pass').value),'PBKDF2',false,['deriveKey'])
 secret=await crypto.subtle.deriveKey({name:'PBKDF2',salt:new Uint8Array(salt),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 if(saved)db=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(saved.iv)},secret,new Uint8Array(saved.bytes))))
 else await persist({clients:[],events:[]})
 enter(name)
 }catch{$('msg').textContent='開けませんでした。パスワードと保存設定をご確認ください。'}
}
$('demo').onclick=()=>{
 demo=true;db={clients:['青木','橘','木村'].map((name,i)=>({id:String(i),name:name+'（例）',start:move(-45),end:move(45),total:12,prior:3+i*3,initial:70+i,current:68+i*.5,goal:64})),events:[0,1,2].map(i=>({id:uid(),client:String(i),date:move(i),time:'1'+i+':00',state:'予定'}))}
 enter('記入例・保存なし')
}
function enter(name){
 $('login').reset();$('auth').hidden=true;$('app').hidden=$('lock').hidden=false;$('who').textContent=name+' ｜ 担当管理';render();reset()
}
$('lock').onclick=()=>location.reload()
function reset(){clearTimeout(timer);if(db)timer=setTimeout(()=>location.reload(),900000)}
for(let type of ['pointerdown','keydown'])document.addEventListener(type,reset)
const sessions=id=>db.events.filter(e=>e.client===id).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
const used=c=>c.prior+sessions(c.id).filter(e=>e.state==='実施済').length
const bar=n=>Math.round(n)+'%<progress max=100 value="'+Math.min(100,Math.max(0,n))+'"></progress>'
function render(){
 const cs=db.clients.filter(c=>c.name.includes($('find').value.trim())),events=db.events.filter(e=>cs.some(c=>c.id===e.client)).sort((a,b)=>a.time.localeCompare(b.time))
 $('stats').innerHTML=[['担当人数',db.clients.length+'名'],['本日の予定',db.events.filter(e=>e.date===today()&&e.state==='予定').length+'件'],['残り1〜2回',db.clients.filter(c=>[1,2].includes(c.total-used(c))).length+'名'],['今月の実施',db.events.filter(e=>e.date.startsWith(today().slice(0,7))&&e.state==='実施済').length+'回']].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')
 $('list').hidden=cal;$('calendar').hidden=!cal;$('listTab').className=cal?'':'active';$('calTab').className=cal?'active':''
 const heads=['クライアント','開始日・契約期間','体重 kg','目標進捗','契約 / 残り','消化率','次回予定','操作']
 $('list').innerHTML=cs.length?'<table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+cs.map(c=>{
 let n=used(c),next=sessions(c.id).find(e=>e.state==='予定'&&e.date>=today())
 let cells=['<b>'+safe(c.name)+'</b>',c.start+'<small>〜 '+c.end+'（'+(1+(Date.parse(c.end)-Date.parse(c.start))/86400000)+'日）'+(c.end<today()?' 終了':'')+'</small>',c.initial+' → '+c.current+'<small>目標 '+c.goal+' kg</small>',c.initial===c.goal?'維持目標':bar(100*(c.current-c.initial)/(c.goal-c.initial)),c.total+'回 / <b>'+ (c.total-n)+'回</b><small>'+n+'回実施</small>',bar(n*100/c.total),next?next.date+'<br>'+next.time:'未予約','<div><button data-edit="'+c.id+'">編集</button> <button data-book="'+c.id+'">予定追加</button> <button data-food="'+c.id+'">食事分析</button></div>']
 return '<tr>'+cells.map((v,i)=>'<td data-title="'+heads[i]+'"><div>'+v+'</div></td>').join('')+'</tr>'
 }).join('')+'</tbody></table>':db.clients.length?'該当する方はいません。':'「＋ クライアント」から担当者を登録してください。'
 let ym=day.slice(0,7),first=ym+'-01',offset=new Date(first+'T12:00').getDay()
 $('title').textContent=ym.replace('-','年')+'月'
 let html=[...'日月火水木金土'].map(x=>'<b>'+x+'</b>').join('')+'<i></i>'.repeat(offset)
 for(let d=first;d.startsWith(ym);d=move(1,d)){
 let rows=events.filter(e=>e.date===d&&e.state!=='キャンセル')
 html+='<button data-day="'+d+'" class="'+(day===d?'selected ':'')+(d===today()?'today':'')+'">'+Number(d.slice(-2))+rows.map(e=>'<span class="'+(e.state==='予定'?'':'done')+'">'+e.time+' '+safe(cs.find(c=>c.id===e.client).name)+'</span>').join('')+'</button>'
 }
 $('month').innerHTML=html;$('selected').textContent=day+' のセッション'
 $('agenda').innerHTML=events.filter(e=>e.date===day).map(e=>'<div class="line item"><b>'+e.time+'　'+safe(cs.find(c=>c.id===e.client).name)+'　'+e.state+'</b><button data-event="'+e.id+'">編集・実施登録</button></div>').join('')||'予定なし'
}
$('find').oninput=render
$('listTab').onclick=()=>{cal=false;render()}
$('calTab').onclick=()=>{cal=true;render()}
for(let [id,n] of [['next',1],['prev',-1],['now',0]])$(id).onclick=()=>{day=n?date(new Date(+day.slice(0,4),+day.slice(5,7)-1+n,1)):today();render()}
$('close').onclick=()=>$('modal').close()
$('add').onclick=()=>editor(false)
$('book').onclick=()=>editor(true)
$('app').onclick=e=>{
 let a=e.target.closest('button')?.dataset
 if(!a)return
 if(a.day){day=a.day;render()}
 if(a.food){
 let c=db.clients.find(c=>c.id===a.food)
 nutriSnap({title:c.name+' さん',today:today(),min:'1900-01-01',logs:c.meals||{},targets:c.targets,saveGoal:async v=>{await persist({...db,clients:db.clients.map(x=>x.id===c.id?{...x,targets:v}:x)});c.targets=v},save:async(d,rows)=>{
 let meals={...c.meals};if(rows.length)meals[d]=rows;else delete meals[d]
 await persist({...db,clients:db.clients.map(x=>x.id===c.id?{...x,meals}:x)});render();return true
 }})
 }
 if(a.edit)editor(false,a.edit)
 if(a.book)editor(true,null,a.book)
 if(a.event)editor(true,a.event)
}
function editor(event,id,client){
 if(event&&!db.clients.length)return alert('まず担当者を登録してください。')
 let type=event?'events':'clients',obj=db[type].find(x=>x.id===id)||{},d=cal?day:today()
 $('heading').textContent=(event?'セッション':'クライアント')+(id?'の編集':'の追加')
 $('del').hidden=!id;$('error').textContent=''
 const weight='min=1 max=500 step=0.1'
 let fields=event?[['client','担当クライアント',db.clients.map(c=>[c.id,c.name]),client],['date','実施日','date',d],['time','開始時刻','time','10:00'],['state','状態',['予定','実施済','キャンセル'].map(v=>[v,v])]]:[['name','お名前','text','','maxlength=60'],['total','契約回数','number',12,'min=1 max=9999'],['start','セッション開始日','date',today()],['end','契約終了日','date',move(89)],['initial','開始体重 kg','number','',weight],['current','現在体重 kg','number','',weight],['goal','目標体重 kg','number','',weight],['prior','登録前の実施回数','number',0,'min=0 max=9999']]
 $('fields').innerHTML=fields.map(([k,label,t,v,extra])=>{
 let value=obj[k]??v
 return '<label>'+label+(Array.isArray(t)?'<select name="'+k+'">'+t.map(([a,b])=>'<option value="'+a+'" '+(value===a?'selected':'')+'>'+safe(b)+'</option>').join('')+'</select>':'<input required name="'+k+'" type="'+t+'" value="'+safe(value)+'" '+(extra||'')+'>')+'</label>'
 }).join('')
 async function commit(next){
 try{await persist(next);$('modal').close();$('find').value='';render()}catch(e){$('error').textContent=e.message}
 }
 $('del').onclick=()=>{
 if(!confirm(event?'このセッションを削除しますか？':'この方と関連セッションをすべて削除しますか？'))return
 commit({clients:db.clients.filter(c=>event||c.id!==id),events:db.events.filter(e=>event?e.id!==id:e.client!==id)})
 }
 $('editor').onsubmit=e=>{
 e.preventDefault()
 const fail=s=>$('error').textContent=s
 let row={...obj,id:id||uid()}
 for(let [k,,t] of fields){let v=$('editor').elements.namedItem(k).value.trim();if(!v)return fail('空欄を確認してください。');row[k]=t==='number'?Number(v):v}
 let next={...db,[type]:id?db[type].map(x=>x.id===id?row:x):[...db[type],row]}
 if(!event&&row.end<row.start)return fail('契約終了日を確認してください。')
 if(event&&row.state==='実施済'&&row.date>today())return fail('未来の日付は実施済みにできません。')
 if(event&&row.state!=='キャンセル'&&db.events.some(x=>x.id!==id&&x.state!=='キャンセル'&&x.date===row.date&&x.time===row.time))return fail('同じ開始時刻に予定があります。')
 for(let c of next.clients){
 let active=next.events.filter(x=>x.client===c.id&&x.state!=='キャンセル')
 if(active.some(x=>x.date<c.start||x.date>c.end))return fail('セッション日が契約期間外です。')
 if(c.prior+active.length>c.total)return fail('予約と実施分の合計が契約回数を超えます。')
 }
 if(event){day=row.date;cal=true}
 commit(next)
 }
 $('modal').showModal()
}
