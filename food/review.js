'use strict'
window.mealReview=(()=>{
const names=['熱量','たんぱく質','脂質','炭水化物','食物繊維','食塩相当量','カルシウム','鉄','ビタミンC','ビタミンD','カリウム','P比率','F比率','C比率']
const unit=['kcal','g','g','g','g','g','mg','mg','mg','µg','mg','%','%','%']
const kinds=['朝食','昼食','夕食','間食']
const fmt=n=>Math.round(n*100)/100
const fields=()=>`<details id=nutritionSettings><summary>1日の栄養目標・食事別の配分を設定</summary>
<small>ご自身と担当者で決めた数値を入力してください。未設定は判定しません。食塩は上限、食物繊維は下限、その他は比較の目安です。PFC比率は3項目の合計を100%にしてください。未入力ならPFCの目標gから算出します。</small>
<div class=ngrid>${names.map((n,i)=>'<label>'+n+' '+unit[i]+'<input type=number min=0.01 step=any max="'+(i>=11?100:30000)+'" inputmode=decimal></label>').join('')}</div>
<h3>日目標の配分（%）</h3><small>初期値は比較用の例です。配分は自由に変更できます。間食を分けない場合は0にしてください。</small><div class=ngrid>${kinds.map(n=>'<label>'+n+'<input required type=number min=0 max=100 step=any inputmode=decimal></label>').join('')}</div>
<button id=applyGoal>この目標を保存</button><span id=goalMsg role=status></span></details><div id=nsReview></div>`
function init(target,save,refresh){
 const all=[...document.querySelectorAll('#nutritionSettings input')],msg=document.getElementById('goalMsg')
 msg.textContent=''
 all.forEach((e,i)=>e.value=target?.[i]??(i<14?'':[25,35,30,10][i-14]))
 const button=document.getElementById('applyGoal')
 button.onclick=async()=>{
 if(all.some(e=>!e.reportValidity()))return
 let v=all.map(e=>e.value===''?null:e.valueAsNumber)
 const hundred=a=>Math.abs(a.reduce((s,x)=>s+x,0)-100)<.001
 let r=v.slice(11,14)
 if(r.some(Boolean)&&(!r.every(Boolean)||!hundred(r)))return msg.textContent='PFC比率は3項目で100%にしてください。'
 if(!hundred(v.slice(14)))return msg.textContent='食事配分の合計を100%にしてください。'
 button.disabled=true
 try{await save(v);refresh(v);msg.textContent=' 保存しました。全記録を現在の目標で比較します。'}catch{msg.textContent=' 保存できませんでした。'}finally{button.disabled=false}
 }
}
function review(rows,calc,target){
 if(!rows.length)return ''
 const t=target?.slice(0,14)||Array(14).fill(null)
 if(!t[11]&&t.slice(1,4).every(Boolean)){
 let en=[t[1]*4,t[2]*9,t[3]*4],sum=en.reduce((a,b)=>a+b,0)
 en.forEach((v,i)=>t[11+i]=100*v/sum)
 }
 const blocks=[-1,0,1,2,3].map(kind=>{
 let group=kind===-1?rows:rows.filter(r=>r[0]===kind)
 if(!group.length)return ''
 let {s,ratio}=calc(group),values=[...s,...(ratio||[null,null,null])],share=kind===-1?1:(target?.[14+kind]??[25,35,30,10][kind])/100
 let good=[],watch=[],unknown=[]
 let table=values.map((value,i)=>{
 let goal=t[i]&&share?t[i]*(i>=11?1:share):null,diff=goal&&value!=null?fmt(value-goal):null
 let label='—',color=''
 if(diff!==null){
 let near=i===5?diff<=0:i===4?diff>=0:Math.abs(diff)<=goal*.1
 label=(diff>0?'+':'')+diff+(i>=11?'pt':'')
 color=near?'#116852':'#98451e'
 if(near)good.push(names[i]);else watch.push({i,diff,score:Math.abs(diff/goal)})
 }else if(goal)unknown.push(names[i])
 return '<tr><th>'+names[i]+'<small>'+unit[i]+'</small></th><td>'+(value==null?'—':fmt(value))+'</td><td>'+(goal?fmt(goal):'—')+'</td><td style="color:'+color+'">'+label+'</td></tr>'
 }).join('')
 watch.sort((a,b)=>b.score-a.score)
 let tips=watch.filter(w=>w.i<11||!watch.some(a=>a.i===w.i-10)).slice(0,3).map(({i,diff})=>{
 const action=['飲み物・間食・調理油と分量','主菜の量','揚げ物やドレッシングの量','主食の分量','野菜、きのこ、豆類の記録','汁物・たれ・加工食品の量','乳製品や豆腐の記録','肉・魚・豆類の記録','果物や野菜の記録','魚やきのこの記録','野菜やいもの記録','主菜と主食の割合','調理油や脂の多い料理の割合','主食とおかずの割合'][i]
 if(diff<0&&i===2)return '脂質は目安より少なめです。調理に使った油の記録漏れを確認しましょう。'
 return names[i]+'が目安より'+(diff>0?'高め':'低め')+'です。'+action+'を確認しましょう。'
 })
 let feedback=!t.some(Boolean)?'目標を設定すると良かった点と見直す点を表示します。':!share?'この食事の配分は0%です。日合計に含めています。':(good.length?'<p><b>目標に沿った点</b>　'+good.join('・')+'</p>':'')+(tips.length?'<p><b>見直す点</b>　'+tips.join(' ' )+'</p>':'')+(unknown.length?'<small>データ不足で比較できない項目　'+unknown.join('・')+'</small>':'')
 return `<details class=mealBlock ${kind===-1?'open':''}><summary>${kind===-1?'1日合計':kinds[kind]}　${s[0]} kcal</summary><p>${ratio?ratio.map((v,i)=>'PFC'[i]+' '+s[i+1]+'g ('+fmt(v)+'%)').join(' ／ '):'PFC比率は算出できません'}</p>
 ${ratio?`<div class=nsbar style="background:linear-gradient(to right,#208575 ${ratio[0]}%,#eeaa57 ${ratio[0]}% ${ratio[0]+ratio[1]}%,#9792d2 ${ratio[0]+ratio[1]}%)"></div>`:''}
 ${feedback}<table><thead><tr><th>栄養</th><th>実績</th><th>目標</th><th>差</th></tr></thead><tbody>${table}</tbody></table></details>`
 }).join('')
 return '<h3>食事別の振り返り</h3><small>記録した分だけの集計です。食事別は日目標を配分し、PFC比率は共通で比較します。食塩と食物繊維以外は目標±10%を目安に表示します。未記録の食事を不足と判断しないでください。医療上の制限がある場合は主治医の指示を優先してください。</small>'+blocks
}
return {fields,init,review}
})()
