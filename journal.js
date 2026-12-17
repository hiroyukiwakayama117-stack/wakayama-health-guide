'use strict'
const journal=(()=>{
const get=id=>document.getElementById(id)
const meals=['朝食','昼食','夕食','間食']
const db=()=>new Promise((ok,no)=>{
 const r=indexedDB.open('waka.pictures',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('photos')
 r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)
})
async function tx(fn,write=false){
 const d=await db()
 try{return await new Promise((ok,no)=>{
 const t=d.transaction('photos',write?'readwrite':'readonly'),r=fn(t.objectStore('photos'))
 t.oncomplete=()=>ok(r?.result);t.onabort=()=>no(t.error)
 })}finally{d.close()}
}
let groups,revision=0,pending=0
function reset(){
 revision++;groups=[];get('photos').replaceChildren();get('exercise').replaceChildren();get('change').value=''
}
function preview(box,group,id,src){
 let wrap=document.createElement('div'),img=new Image(),remove=document.createElement('button')
 img.alt='食事写真';if(src)img.src=src
 remove.type='button';remove.textContent='外す'
 remove.onclick=()=>{group.images=group.images.filter(x=>x.id!==id);wrap.remove()}
 wrap.append(img,remove);box.append(wrap)
}
async function compress(file){
 let url=URL.createObjectURL(file),img=new Image()
 try{
 img.src=url;await img.decode()
 const canvas=document.createElement('canvas'),scale=Math.min(1,1100/Math.max(img.width,img.height))
 canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
 return canvas.toDataURL('image/jpeg',.78)
 }finally{URL.revokeObjectURL(url)}
}
function exercise(name='',minutes=''){
 let box=document.createElement('div')
 box.innerHTML='<input list="sports" placeholder="運動の種類" aria-label="運動の種類" maxlength=35 required><input type=number min=1 max=1440 inputmode=numeric required placeholder="分" aria-label="運動時間">分 <button type=button>削除</button>'
 box.children[0].value=name;box.children[1].value=minutes
 box.oninput=sum;box.lastChild.onclick=()=>{box.remove();sum()}
 get('exercise').append(box);sum()
}
function sum(){
 let rows=[...get('exercise').children],total=inputs('life')[1]
 total.readOnly=!!rows.length
 total.value=rows.length?rows.reduce((v,b)=>v+Number(b.children[1].value),0):''
 get('sumTime').textContent=rows.length?'合計 '+total.value+' 分':'運動しなかった日は、運動の合計に0分と入力できます。'
}
get('plusSport').onclick=()=>{
 let t=inputs('life')[1]
 if(!get('exercise').children.length&&+t.value)exercise('',t.value)
 else exercise()
}
function edit(row){
 reset()
 const rev=revision
 get('change').value=row?.change||''
 inputs('life')[1].readOnly=false
 get('sumTime').textContent='種目を追加すると運動時間は自動で合計します。'
 for(let e of row?.sport||[])exercise(e.name,e.min)
 meals.forEach((n,i)=>{
 let group={images:[]},box=document.createElement('div')
 groups.push(group)
 box.innerHTML='<b>'+n+'</b><div class=thumbs></div><label class=addPic>＋ 写真を選ぶ・撮る<input hidden type=file multiple accept="image/*"></label><input type=text maxlength=250 placeholder="食べたもの・量など" aria-label="'+n+'メモ">'
 let area=box.children[1],file=box.querySelector('input')
 group.note=box.lastChild;group.note.value=row?.plates?.[i]?.note||''
 for(let id of row?.plates?.[i]?.ids||[]){
 group.images.push({id})
 tx(s=>s.get(id)).then(src=>{if(rev===revision&&group.images.some(o=>o.id===id))preview(area,group,id,src)}).catch(()=>area.append('写真を読み込めません'))
 }
 file.onchange=async()=>{
 const files=[...file.files];file.value=''
 pending++;get('photoState').textContent='写真を準備中…'
 try{for(let f of files){
 let src=await compress(f);if(revision!==rev)return
 let id=crypto.randomUUID();group.images.push({id,src});preview(area,group,id,src)
 }}catch{alert('読み込めない画像があります。JPEGまたはPNGでお試しください。')}
 finally{pending--;if(!pending)get('photoState').textContent=''}
 }
 get('photos').append(box)
 })
}
const ids=r=>r?.plates?.flatMap(x=>x.ids)||[]
async function erase(list){if(list.length)await tx(s=>list.forEach(id=>s.delete(id)),true)}
async function commit(d,row){
 if(pending)return alert('写真の準備が終わるまでお待ちください。')
 const existing=ids(data.records[d]),extra=groups.flatMap(g=>g.images.filter(img=>img.src))
 row.plates=groups.map(g=>({note:g.note.value.trim(),ids:g.images.map(o=>o.id)}))
 row.sport=[...get('exercise').children].map(b=>({name:b.children[0].value.trim(),min:+b.children[1].value}))
 row.change=get('change').value.trim()
 if(row.sport.some(a=>!a.name)||row.h[1]>1440)return alert('運動名と合計時間を確認してください。')
 if(![...row.m,...row.h].some(x=>x!=null)&&!row.note&&!row.tags.length&&!row.change&&!row.plates.some(x=>x.note||x.ids.length)&&!row.reviewed)return alert('記録する項目を一つ以上入力してください。')
 let submit=get('savebar').querySelector('button');submit.disabled=true
 try{
 if(extra.length)await tx(s=>extra.forEach(o=>s.put(o.src,o.id)),true)
 if(save({...data,records:{...data.records,[d]:row}})){
 reset();await erase(existing.filter(x=>!ids(row).includes(x)))
 }else await erase(extra.map(o=>o.id))
 }catch{alert('写真の保存または整理ができません。保存履歴と端末の空き容量をご確認ください。')}
 finally{submit.disabled=false}
}
function compare(anchor,experiment=false){
 let records=data.records,dates=Object.keys(records).sort()
 const win=experiment?14:7,split=experiment?anchor:shift(anchor,1-win),start=shift(split,-win),end=shift(split,win-1)
 const items=[...metrics,...habits,['たんぱく質','g'],['脂質','g'],['炭水化物','g']]
 const avg=(v)=>v.reduce((a,b)=>a+b,0)/v.length
 let change=[],html=items.map(([name,u],i)=>{
 let pairs=i<4?series(i):dates.map(d=>[d,i<8?records[d].h[i-4]:records[d].nutrients?.[i-7]])
 let a=[],b=[]
 for(let [d,v] of pairs)if(d>=start&&d<=end&&v!=null)(d<split?a:b).push(v)
 if(!a.length&&!b.length&&i>7)return ''
 let enough=Math.min(a.length,b.length)>=(i===2?1:3),dif=avg(b)-avg(a)
 if(enough&&fmt(dif)!==0)change.push({name,i,text:name+' '+delta(dif)+(i===1?'pt':u)})
 const cell=v=>v.length?fmt(avg(v))+'<small>'+v.length+'日</small>':'—'
 return '<tr><th>'+name+'<small>'+u+'</small></th><td>'+cell(a)+'</td><td>'+cell(b)+'</td><td>'+(enough?delta(dif):'—')+'</td></tr>'
 }).join('')
 let body=change.filter(x=>x.i<3),life=change.filter(x=>x.i>=4)
 let phrase=body.length&&life.length?life.map(x=>x.text).join('、')+' の時期に、'+body.map(x=>x.text).join('、')+' の変化がありました。':'変化は両期間に記録がそろった項目で比較します。'
 get('comparison').innerHTML='<p>'+phrase+'</p><small>前　'+start+' 〜 '+shift(split,-1)+'<br>後　'+split+' 〜 '+(end>now()?now()+'（途中）':end)+'</small><table><thead><tr><th>平均</th><th>前</th><th>後</th><th>差</th></tr></thead><tbody>'+html+'</tbody></table><small>差は各期間3日以上、腹囲は各1日以上で表示。体脂肪率の差はポイント。空欄は集計せず、食事は入力分のみです。日数が少ない場合や記録の抜けに注意してください。前後の差だけで原因は確定できません。</small>'
}
function render(){
 const select=get('trial'),box=get('pattern')
 select.replaceChildren();box.replaceChildren();get('comparison').replaceChildren()
 if(!data)return
 const ds=Object.keys(data.records).sort(),last=series(2).at(-1)?.[0]
 get('waistMsg').textContent=!last||shift(last,7)<=now()?'腹囲の記録の目安です。週1回、同じ条件で測りましょう。':'腹囲の次の目安 '+shift(last,7)
 get('entryCount').textContent=ds.length+'日分の記録　｜　食事写真 '+ds.reduce((n,d)=>n+ids(data.records[d]).length,0)+'枚'
 select.add(new Option('直近7日とその前の7日を比較',''))
 for(let d of ds.slice().reverse())if(data.records[d].change)select.add(new Option(d+'　'+data.records[d].change,d))
 select.onchange=()=>compare(select.value||now(),!!select.value)
 select.onchange()
 let names=[...new Set(ds.flatMap(d=>data.records[d].sport?.map(s=>s.name)||[]))]
 const map=new Map(series(0))
 const pairs=[...map.keys()].filter(d=>map.has(shift(d,1)))
 const mean=rows=>delta(rows.reduce((v,d)=>v+map.get(shift(d,1))-map.get(d),0)/rows.length)
 function show(label,fn,yes,no,overnight=false){
 let a=pairs.filter(d=>(data.records[d]||overnight)&&fn(d)===true),b=pairs.filter(d=>(data.records[d]||overnight)&&fn(d)===false)
 let p=document.createElement('p');p.textContent=label+'　'+(a.length>=3&&b.length>=3?yes+' '+mean(a)+'kg（'+a.length+'日）／ '+no+' '+mean(b)+'kg（'+b.length+'日）':'比較待ち　'+yes+' '+a.length+'日 ／ '+no+' '+b.length+'日')
 box.append(p)
 }
 show('運動',d=>{let v=data.records[d].h[1];return v!=null?v>0:null},'あり','なし')
 names.forEach(n=>show(n,d=>{let r=data.records[d];return r.sport?.length?r.sport.some(e=>e.name===n):r.h[1]===0?false:null},'実施','非実施'))
 let sleeps=ds.map(d=>data.records[d].h[2]).filter(x=>x!=null)
 if(sleeps.length){
 let avg=fmt(sleeps.reduce((x,y)=>x+y,0)/sleeps.length)
 show('睡眠 '+avg+'時間を境に比較',d=>{let v=data.records[shift(d,1)]?.h[2];return v!=null?v>=avg:null},'平均以上','平均未満',true)
 }
 show('遅い夕食',d=>data.records[d].reviewed?data.records[d].tags.includes(1):null,'あり','なし')
}
async function download(){
 if(!data)return alert('まだ記録がありません。')
 let snapshot=data,pictures={}
 try{
 for(let id of Object.values(snapshot.records).flatMap(ids)){
 pictures[id]=await tx(s=>s.get(id));if(!pictures[id])throw Error()
 }
 let a=document.createElement('a');a.download='健康記録-'+now()+'.json'
 a.href=URL.createObjectURL(new Blob([JSON.stringify({metrics,habits,tags,data:snapshot,pictures})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }catch{alert('写真を含む書き出しに失敗しました。空き容量を確認してください。')}
}
return {reset,edit,commit,render,download,erase,ids,clear:()=>tx(s=>s.clear(),true)}
})()
