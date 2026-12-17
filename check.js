'use strict'
window.checkup=(()=>{
const q=window.bodyQuestions,ids=Array.from({length:14},(_,i)=>32+i*2),by=id=>document.getElementById(id)
const title=i=>q[i][0].replace(/^\d+\. /,'')
const field=(k,n,max=300)=>'<label>'+n+'<input name="'+k+'" type=number min=1 max='+max+' step=any></label>'
const group=i=>'<details><summary>'+title(i)+' <span></span></summary>'+q[i][1].map((s,j)=>'<label><input type=checkbox name="q'+i+'" value="'+j+'"> '+s+'</label>').join('')+'</details>'
const select=i=>'<label>'+title(i)+'<select name="q'+i+'"><option value="">未回答</option>'+q[i][1].map((s,j)=>'<option value="'+j+'">'+s+'</option>').join('')+'</select></label>'
const panel=by('checkForm')
panel.innerHTML=`<h2>登録時の体調チェック</h2><small>FU体調チェックに基づく本人用の記録です。回答は任意です。Googleフォームには送信されません。体調や服薬に関する回答もこのブラウザに保存され、健康記録の書き出しに含まれます。共用端末では入力をお控えください。</small>
<div class=grid>${select(7)}${select(6)}${field('height','身長 cm')}${field('sys','血圧 上 mmHg')}${field('dia','血圧 下 mmHg')}${select(28)}</div>
<div id=adult>${select(9)}${group(10)}</div><div id=child hidden><label><input name=guardian type=checkbox> 保護者と一緒に確認しました</label>${group(16)}</div>
${group(26)}<details><summary>既往歴・服薬・アレルギーの補足</summary>${['既往歴・手術歴','薬の名前','食物アレルギー','困っていること'].map((n,i)=>'<label>'+n+'<input name="note'+i+'" maxlength=150></label>').join('')}</details>
${lifeGuide.fields()}<h3>最近1か月の様子</h3><small>見出しをタップし、当てはまるものをすべて選択してください。未回答と「該当なし」は区別します。</small>${ids.map(group).join('')}`
const controls=()=>[...panel.querySelectorAll('input,select')]
function update(){
 let minor=panel.querySelector('[name=q7]').value==='1'
 by('adult').hidden=minor;by('child').hidden=!minor
 by('goals').hidden=minor;by('goals').previousElementSibling.hidden=minor
 for(let d of panel.querySelectorAll('details')){
 let span=d.querySelector('span');if(!span)continue
 let selected=d.querySelectorAll(':checked')
 span.textContent=selected.length?selected.length+'件選択':'未回答'
 }
}
panel.onchange=e=>{
 let a=e.target
 if(a.checked&&Number(a.name.slice(1))>=26){
 let group=[...panel.querySelectorAll('[name='+a.name+']')],none=group.at(-1)
 if(a===none)group.slice(0,-1).forEach(b=>b.checked=false);else none.checked=false
 }
 update()
}
function load(c={}){
 for(let el of controls()){
 let v=c[el.name]||[]
 if(el.type==='checkbox')el.checked=v.includes(el.value);else el.value=v[0]||''
 }
 panel.querySelectorAll('details').forEach(d=>d.open=false);update()
}
function read(){
 let c={}
 for(let el of controls())if(el.value&&(el.type!=='checkbox'||el.checked)&&!el.closest('[hidden]'))(c[el.name]??=[]).push(el.value)
 return c
}
function report(data){
 const box=by('bodyReport');box.replaceChildren()
 if(!data)return
 const c=data.check||{},minor=c.q7?.[0]==='1',get=i=>(c['q'+i]||[]).map(v=>q[i][1][+v]).filter(Boolean),yes=i=>get(i).filter(x=>!['該当なし','あてはまるものはない'].includes(x))
 let count=ids.filter(i=>get(i).length).length
 let safe=minor||yes(26).length||get(28)[0]==='はい'||c.note0||c.note1
 let areas=[['頭・感覚',46,[40,42,46]],['胸まわり',100,[44]],['お腹',156,[50,52,54,56]],['筋肉',229,[48]]]
 let svg=`<svg viewBox="0 0 300 295" role=img aria-label="回答した項目に関連する部位の模式図"><circle cx="115" cy="145" r="104" fill="#e5eee8"/><g fill="#397672"><circle cx="115" cy="37" r="20"/><path d="M105 53Q105 63 85 65Q76 66 74 95L58 162Q63 173 70 164L90 100L94 137Q83 163 92 195L98 266L91 276H110L115 182L120 276H139L132 266L138 195Q147 163 136 137L140 100L160 164Q167 173 172 162L156 95Q154 66 145 65Q125 63 125 53Z"/></g>${areas.map(([name,y,idx])=>{let n=idx.flatMap(yes).length;return '<path stroke="#798c85" d="M'+(y===229?128:115)+' '+y+'H184"/><circle cx="'+(y===229?128:115)+'" cy="'+y+'" r="8" fill="'+(n?'#ffbd68':'#d6e4dc')+'"/><text x="190" y="'+(y+5)+'" font-size="13">'+name+' '+(n?n+'件':idx.every(i=>get(i).length)?'0件':'—')+'</text>'}).join('')}</svg>`
 let h=Number(c.height?.[0]),b=data.base,goal=get(minor?16:10).join('・')
 let advice=[]
 if(yes(44).length||c.q32?.includes('11'))advice.push('めまい・動悸の欄や息切れの回答を医療機関で相談しましょう。今、動悸と胸痛・息苦しさ・失神が重なる場合は119へ。')
 if(safe)advice.push('食事や運動の変更は、主治医や専門家に相談して決めましょう。'+(minor?'保護者と一緒に体調を振り返ってください。':''))
 if(c.q32?.some(v=>['0','1','2','3'].includes(v))||c.q34?.includes('12'))advice.push('1週間、就寝・起床時刻と朝の疲れをセットで記録しましょう。')
 if([50,52,54,56].some(i=>yes(i).length))advice.push('食べたものと違和感が出た時間を記録しましょう。回答だけでアレルギーや不耐症は判定できません。')
 if(yes(34).length)advice.push('「'+yes(34)[0]+'」が当てはまる日を食事記録で確認しましょう。')
 if(yes(36).length)advice.push('測定した血圧と食塩相当量を日付ごとに控えて、健診時に見せましょう。')
 if(!advice.length)advice.push('気になる項目を一つ選び、起こる時間や頻度を記録しましょう。')
 box.innerHTML=`<summary>体調チェック結果　${count} / 14分野</summary>
 <h2>からだと生活の振り返り</h2><small>${data.checkDate||'未登録'}　未回答の項目は「開始値・目標」から追加できます。</small><p>${goal||'目指す変化は未設定です。'}</p>
 <div class=duo><div>${svg}<small>回答を部位別に抜粋した図です。色は回答の有無を示し、病気や重症度を表しません。</small></div>
 <div><h3>開始時の計測</h3><table>${[['体重',b[0],'kg'],['体脂肪率',b[1],'%'],['腹囲',b[2],'cm'],['基礎代謝',b[3],'kcal'],['身長',h,'cm'],['血圧',[c.sys,c.dia].map(v=>Number(v?.[0])||'—').join(' / '),'mmHg'],['BMI',!minor&&h?(b[0]/(h/100)**2).toFixed(1):null,'']].map(([n,v,u])=>'<tr><th>'+n+'</th><td>'+(v?v+' '+u:'—')+'</td></tr>').join('')}</table></div></div>
 <h3>優先して確認すること</h3><ol>${advice.map(a=>'<li>'+a+'</li>').join('')}</ol>
 <h3 class=checkPage>14分野の回答</h3><small>棒は選んだ項目数の割合です。未回答は「—」で表示します。</small>
 <table>${ids.map(i=>`<tr><th>${title(i)}${get(i).length?'<progress max="'+(q[i][1].length-1)+'" value="'+yes(i).length+'"></progress>':''}</th><td>${get(i).join('、')||'—'}</td></tr>`).join('')}</table>
 <h3>2週間後の見直し</h3><p>1週目の記録と2週目を比べ、気になる項目の頻度や朝の調子を振り返りましょう。症状が続く場合は医療機関に相談してください。</p><small>生活を振り返るための資料です。医学的診断ではありません。</small><button type=button onclick="print()">印刷・PDF保存</button>`
}
return {read,load,report}
})()
