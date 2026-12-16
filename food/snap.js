'use strict';
window.nutriSnap=(()=>{
 const dialog=document.createElement('dialog')
 dialog.id='snap'
 dialog.innerHTML=`<style>
 #snap{background:#fbfaf5;color:#123c40;width:min(720px,96vw);max-height:93dvh;border:0;padding:16px;border-radius:18px;margin:auto;font:15px/1.55 system-ui;overflow:auto}#snap::backdrop{background:#082e34af}#snap div.ns{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0}#snap input,#snap select,#snap button{font:16px system-ui;min-width:0;border:1px solid #bdd0cd;border-radius:9px;min-height:44px;padding:9px;color:inherit;background:white;width:auto;max-width:100%;margin:0}#snap input{flex:1}#snap button{cursor:pointer;font-size:14px}#snap .go{background:#155b53;color:white}#snap small{display:block;font-size:13px;color:#516664}#snap h2{font-size:20px;margin:6px 0}#snap [hidden]{display:none!important}#snap #nsResults{max-height:220px;overflow:auto}#snap #nsResults button{width:100%;text-align:left;margin:2px 0}#snap article{background:#123f42;color:white;border-radius:14px;padding:15px;margin:14px 0;white-space:normal}#snap article small{color:#d9e6de}#snap article strong{font-size:24px;color:#f9da9c}#snap .nsbar{height:13px;border-radius:8px;margin:9px 0}#snap #nsRows>div{border-bottom:1px solid #d2deda;padding:8px 0}#snap #nsRows input{width:86px;flex:none}#snap label{display:block}#snap iframe{width:100%;height:270px;border:0}#snap a{font-size:12px}#snap #nsError{color:#903a25}#snap #nsSave{width:100%;margin:10px 0}
 </style><div class=ns style="justify-content:space-between"><b>NutriSnap　1.3.8 ｜ 食事分析</b><button id=nsClose>閉じる</button></div>
 <h2 id=nsWho></h2><div class=ns><input type=date id=nsDate aria-label="食事日"><select id=nsKind aria-label="食事区分"><option>朝食</option><option>昼食</option><option>夕食</option><option>間食</option></select></div>
 <div id=nsHistory class=ns></div>
 <details id=nsPhoto><summary>写真から料理の候補を探す</summary><small>写真は端末内で解析します。初回は外部から分類モデルを読み込みます。単品向けです。候補と量は必ずご確認ください。</small></details>
 <div class=ns><input id=nsQuery type=search placeholder="ご飯 150g、すき家 牛丼、商品名・JAN" aria-label="食品検索"><button id=nsSearch class=go>検索</button></div>
 <small id=nsHint></small><div id=nsResults></div>
 <div id=nsRows></div><article id=nsTotal></article>${mealReview.fields()}
 <small>PFC比率は4・9・4 kcal/g換算。表示カロリーは収録値を使用します。市販品は100gまたは100ml基準のため包装の単位と栄養表示を優先してください。チェーンは2026年10月15日時点の収録値です。</small>
 <p id=nsError role=alert></p><button class=go id=nsSave>この日の食事を保存</button>
 <div class=ns><button id=nsExport>この日をファイルに出力</button><button id=nsLoad>食事ファイルを読込</button><input hidden type=file accept=".json" id=nsFile></div>
 <small>ファイルに食事日・食品・量を含みます。氏名や写真は含みません。共有相手をご確認ください。自動送信はしません。</small>
 <small>文部科学省 日本食品標準成分表を加工 ／ 市販品 <a href="https://world.openfoodfacts.org/" target=_blank rel=noopener>Open Food Facts</a>（<a href="https://opendatacommons.org/licenses/odbl/1-0/" target=_blank rel=noopener>ODbL</a>・<a href="food/off-japan.json" download>収録データ</a>）</small>`
 document.body.append(dialog)
 const el=n=>dialog.querySelector('#ns'+n)
 const keys=['calories','protein_g','fat_g','carbs_g','fiber_g','salt_g','calcium_mg','iron_mg','vitamin_c_mg','vitamin_d_ug','potassium_mg']
 const labels=['エネルギー','P','F','C','食物繊維','食塩相当量','カルシウム','鉄','ビタミンC','ビタミンD','カリウム'],units=['kcal','g','g','g','g','g','mg','mg','mg','µg','mg'],digits=[0,1,1,1,1,2,1,2,1,2,1]
 const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'')
 let catalog,alias,opts,items=[],dirty=false,day,loading
 const err=t=>el('Error').textContent=t
 function button(container,text,fn){let b=document.createElement('button');b.textContent=text;b.onclick=fn;container.append(b);return b}
 async function load(){
 let [basic,brand,chain,dict]=await Promise.all(['mext-foods','off-japan','chain-menu','aliases'].map(async n=>{let r=await fetch('food/'+n+'.json');if(!r.ok)throw Error();return r.json()}))
 alias=new Map(Object.entries(dict).map(([k,v])=>[norm(k),norm(v)]))
 catalog=[...basic,...brand,...chain.items].map((f,i)=>{
 let name=i<basic.length?f.name:i<basic.length+brand.length?[f.brand,f.name].join(' '):[f.shop,f.menu,f.size].join(' ')
 return {name,token:norm(name+(f.barcode||'')),unit:f.shop?'食':i>=basic.length?'g/ml':'g',source:f.shop?'外食':i<basic.length?'成分表':'市販品',values:keys.map(k=>k==='calories'?f.calories??f.kcal:f[k]??null)}
 })
 }
 function search(){
 if(!catalog)return
 let q=el('Query').value.normalize('NFKC').trim(),m=q.match(/(\d+(?:\.\d+)?)\s*(g|ml|食)$/i)
 if(m)q=q.slice(0,m.index).trim()
 let box=el('Results');box.replaceChildren()
 if(!q){el('Hint').textContent='食品名を入力してください。';return}
 let target=alias.get(norm(q)),tokens=q.toLowerCase().split(/\s+/),hits=[]
 catalog.forEach((food,i)=>{if(food.token===target||tokens.every(s=>food.token.includes(s)))hits.push(i)})
 hits.sort((a,b)=>Number(catalog[b].token===target)-Number(catalog[a].token===target))
 el('Hint').textContent=hits.length?'候補 '+hits.length+'件（先頭40件）。食べた食品を選んで量を調整してください。':'候補なし。商品名を短くするか、食材ごとに検索してください。'
 hits.slice(0,40).forEach(i=>{
 let f=catalog[i],amount=m&&((m[2]==='食')===(f.unit==='食'))?+m[1]:f.unit==='食'?1:100
 button(box,f.source+' ｜ '+f.name+'　'+f.values[0]+' kcal / '+(f.unit==='食'?1:100)+f.unit,()=>{
 if(!valid(i,amount))return err('量を見直してください。')
 items.push([el('Kind').selectedIndex,i,amount]);dirty=true;box.replaceChildren();el('Query').value='';el('Hint').textContent='食品を追加しました。';draw()
 })
 })
 }
 const valid=(i,a)=>Number.isInteger(i)&&!!catalog[i]&&Number.isFinite(a)&&a>0&&a<=(catalog[i].unit==='食'?50:10000)
 const round=(x,d)=>Math.round((x+Number.EPSILON)*10**d)/10**d
 function calc([,i,a]){let f=catalog[i];return f.values.map((v,j)=>v==null?null:round(v*a/(f.unit==='食'?1:100),digits[j]))}
 function totals(input=items){
 let rows=input.map(calc),s=keys.map((_,i)=>rows.some(r=>r[i]==null)?null:round(rows.reduce((v,r)=>v+r[i],0),digits[i]))
 let [k,p,f,c]=s,den=p*4+f*9+c*4,ratio=s.slice(1,4).includes(null)||!den?null:[p*400/den,f*900/den,c*400/den]
 return {k,s,ratio}
 }
 function draw(){
 err('');el('Rows').replaceChildren()
 items.forEach((row,n)=>{
 let [kind,i,a]=row,food=catalog[i],line=document.createElement('div'),controls=document.createElement('div'),input=document.createElement('input')
 line.textContent=el('Kind').options[kind].text+' ｜ '+food.name
 controls.className='ns';input.type='number';input.step='any';input.inputMode='decimal';input.value=a;input.setAttribute('aria-label',food.name+'の量')
 input.onchange=()=>{if(!valid(i,input.valueAsNumber)){input.value=a;return err('0より大きい適切な量を入力してください。')}row[2]=input.valueAsNumber;dirty=true;draw()}
 controls.append(input,food.unit+'　'+calc(row)[0]+' kcal')
 button(controls,'削除',()=>{items.splice(n,1);dirty=true;draw()})
 line.append(controls);el('Rows').append(line)
 })
 el('Review').innerHTML=mealReview.review(items,totals,opts.targets)
 let {k,s,ratio:r}=totals()
 let split=Array.from(el('Kind').options,(o,j)=>{let rows=items.filter(a=>a[0]===j);return rows.length?o.text+' '+rows.reduce((v,a)=>v+calc(a)[0],0)+' kcal':''}).filter(Boolean).join(' ／ ')
 el('Total').innerHTML=!items.length?'食品を追加すると、食事別と1日分の栄養が表示されます。':`<small>${split}</small><strong>合計 ${k} kcal</strong>
 ${r?`<div class=nsbar style="background:linear-gradient(to right,#83ddc5 ${r[0]}%,#ffbf78 ${r[0]}% ${r[0]+r[1]}%,#cecdfc ${r[0]+r[1]}%)"></div>`:''}
 ${s.slice(1,4).map((v,j)=>labels[j+1]+' '+(v==null?'不明':v+'g')+(r?' ('+r[j].toFixed(1)+'%)':'')).join('　')}
 <p>${s.slice(4).map((v,j)=>labels[j+4]+' '+(v==null?'—':v+units[j+4])).join(' ／ ')}</p>
 <small>${s.includes(null)?'— は一部食品のデータが不足し、合計できない項目です。':''}入力分だけで栄養の過不足は判断できません。</small>`
 }
 function change(d){
 if(!d||d<opts.min||d>opts.today||dirty&&!confirm('保存前の変更を破棄しますか？')){el('Date').value=day;return}
 day=d;el('Date').value=d;dirty=false;items=structuredClone(opts.logs[d]||[]);draw()
 el('History').replaceChildren()
 Object.keys(opts.logs).sort().reverse().slice(0,7).forEach(d=>button(el('History'),d.slice(5),()=>change(d)))
 }
 el('Search').onclick=search;el('Query').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();search()}}
 el('Date').onchange=()=>change(el('Date').value)
 el('Save').onclick=async()=>{
 if(!catalog||!dirty)return err('食品を追加・変更してから保存してください。')
 let {k,s,ratio}=totals()
 if(k>30000)return err('分量・単位をご確認ください。')
 el('Save').disabled=true
 try{
 if(await opts.save(day,structuredClone(items),{k,s,ratio})){dirty=false;dialog.close()}
 }catch(e){err('保存できませんでした。'+e.message)}finally{el('Save').disabled=false}
 }
 el('Export').onclick=()=>{
 if(!items.length)return err('出力する食品がありません。')
 let a=document.createElement('a');a.download='NutriSnap-'+day+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'nutrisnap-web-138',day,items})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 el('Load').onclick=()=>el('File').click()
 el('File').onchange=async e=>{
 const owner=opts
 let f=e.target.files[0];if(!f)return;e.target.value=''
 try{
 if(f.size>100000)throw Error()
 let obj=JSON.parse(await f.text()),d=obj.day;if(opts!==owner)return
 if(obj.format!=='nutrisnap-web-138'||typeof d!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d)||new Date(d).toISOString().slice(0,10)!==d||d<opts.min||d>opts.today||!Array.isArray(obj.items)||!obj.items.length||obj.items.length>500||!obj.items.every(r=>Array.isArray(r)&&r.length===3&&Number.isInteger(r[0])&&r[0]>=0&&r[0]<4&&valid(r[1],r[2])))throw Error()
 if(!confirm(opts.title+' の '+d+' の入力をファイルの内容に置き換えますか？保存前に内容をご確認ください。'))return
 day=d;el('Date').value=d;items=obj.items;dirty=true;draw()
 }catch{err('形式、対象期間または食品データが正しくありません。')}
 }
 dialog.oncancel=e=>{if(dirty&&!confirm('変更を破棄しますか？'))e.preventDefault()}
 el('Close').onclick=()=>{if(!dirty||confirm('変更を破棄しますか？'))dialog.close()}
 dialog.onclose=()=>{el('Photo').querySelector('iframe')?.remove();el('Photo').open=false;el('Rows').replaceChildren();el('Review').replaceChildren();el('Who').textContent='';el('Query').value='';el('Results').replaceChildren();items=[];opts=null}
 el('Photo').ontoggle=()=>{
 if(el('Photo').open&&!el('Photo').querySelector('iframe')){
 let frame=document.createElement('iframe');frame.title='料理写真';frame.sandbox='allow-scripts';frame.src='food/photo.html';el('Photo').append(frame)
 }}
 window.addEventListener('message',e=>{
 if(!dialog.open||!e.source||e.source!==el('Photo').querySelector('iframe')?.contentWindow||typeof e.data!=='string')return
 el('Query').value=e.data.slice(0,80);search()
 })
 return async options=>{
 opts=options;dirty=false;el('Review').replaceChildren();document.getElementById('nutritionSettings').open=false
 mealReview.init(opts.targets,opts.saveGoal,v=>{options.targets=v;if(opts===options)draw()})
 el('Who').textContent=opts.title;el('Date').min=opts.min;el('Date').max=opts.today;el('Kind').selectedIndex=0
 el('Hint').textContent='食品データを準備しています…';el('Total').textContent='';el('History').replaceChildren();err('');dialog.showModal();dialog.scrollTop=0
 try{await (loading??=load());if(opts!==options)return;change(opts.date||opts.today);el('Hint').textContent='食品・市販品・外食 '+catalog.length.toLocaleString()+'件から検索'}
 catch{loading=null;err('データを読み込めません。接続を確認して開き直してください。')}
 }
})()
