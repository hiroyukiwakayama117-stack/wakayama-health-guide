const get=id=>document.getElementById(id)
const tests=['なぜ痩せない？　15問・約2分','トータルヘルス','ストレス食い','ねむり負債','やせブロッカー','ダイエット比較','職業別診断','肥満遺伝子チェック']
function closeTest(){get('viewer').hidden=true;get('hub').scrollIntoView()}
tests.forEach((title,i)=>{
 const btn=document.createElement('button')
 btn.textContent=title+'　↗'
 btn.onclick=()=>{
 const url=i?'https://fitness-university.jp/?fuep_check='+['','total','stress','sleep','blocker','compare','work','gene'][i]:'https://princessdiet-method.com/naze-yasenai/'
 for(const el of get('tests').children)el.classList.toggle('active',el===btn)
 let frame=get('frame'+i)
 if(!frame){frame=document.createElement('iframe');frame.id='frame'+i;frame.title=title;frame.src=url;frame.referrerPolicy='no-referrer';get('frames').append(frame)}
 for(const el of get('frames').children)el.hidden=el!==frame
 get('outside').href=url;get('viewer').hidden=false;get('viewer').scrollIntoView()
 }
 get('tests').append(btn)
})
const groups=[
['食事','主食だけの食事がある','野菜を食べない食事がある','主食だけになる食事を一つ選び、食べられる主菜や野菜を一品添える。','主食だけになった回数'],
['活動','長い時間座り続ける','移動や歩行が少ない','昼休みの最初に、体調に合わせて少し歩くか姿勢を変える。','座りっぱなしを中断した日数'],
['睡眠','寝る時間が日によって違う','朝に疲れが残る','起床時刻を記録し、起きたらカーテンを開ける。','朝すっきり起きた日数'],
['ストレス','疲れると甘い物が欲しい','気分で食べる量が変わる','食べたいと感じた時の気分を一言メモし、3分ゆっくり呼吸する。','気分と食欲を記録できた日数'],
['お腹の調子','お腹の張りが気になる','お通じのリズムが乱れる','食後の張りとお通じを記録する。症状が続く時は医療機関に相談する。','違和感があった日数'],
['水分','仕事中に水分補給を忘れる','甘い飲み物をよく選ぶ','飲み物の種類とタイミングを記録する。水分制限がある場合は主治医の指示を優先する。','飲み物を記録した日数'],
['続け方','一度休むと再開しづらい','目標を一度に増やしすぎる','忙しい日にもできる行動を一つだけ決め、できた日に丸をつける。','小さな目標を実行した日数']]
groups.forEach((g,i)=>g.slice(1,3).forEach((q,j)=>{
 get('checks').insertAdjacentHTML('beforeend','<label>'+q+'<select id=q'+i+j+'><option value="">未回答</option><option value="0">なし</option><option value="1">1〜3日</option><option value="2">4〜7日</option></select></label>')
}))
function body(h,w,f,waist,area){
let dot=[[150,98],[150,145],[150,190],[136,260]][area-1]
return `<svg viewBox="0 0 300 345" role="img" aria-label="自己申告の計測値と気になる部分の模式図">
<circle cx="150" cy="158" r="116" fill="#dce9de"/><g stroke="#b9cec5" stroke-dasharray="3 4"><path d="M15 55H285M15 145H285M15 235H285M15 316H285"/></g>
<g fill="#4a817d"><ellipse cx="150" cy="44" rx="18" ry="23"/>
<path d="M141 59 Q142 73 123 77 Q108 78 105 99 L96 149 L88 192 Q92 207 99 194 L112 151 L122 112 Q134 137 120 168 Q112 187 119 222 L123 251 Q120 268 131 302 L123 314 Q124 318 143 315 L145 261 L148 198 H152 L155 261 L157 315 Q176 318 177 314 L169 302 Q180 268 177 251 L181 222 Q188 187 180 168 Q166 137 178 112 L188 151 L201 194 Q208 207 212 192 L204 149 L195 99 Q192 78 177 77 Q158 73 159 59Z"/></g>
<path stroke="#e6f1e8" fill="none" d="M123 87Q150 103 177 87M125 142Q150 151 175 142M119 174Q150 184 181 174"/>
${dot?'<circle cx="'+dot[0]+'" cy="'+dot[1]+'" r="22" fill="#ffbd66" opacity=".7"/><circle cx="'+dot[0]+'" cy="'+dot[1]+'" r="6" fill="#fff"/>':''}
${[['身長',h+' cm',26,47,132],['体重',w+' kg',222,105,183],['腹囲',waist?waist+' cm':'—',14,155,126],['体脂肪',f?f+' %':'—',219,239,176]].map(([n,v,x,y,z])=>`<path d="M${x} ${y}H${z}" stroke="#af8048"/><text x="${x}" y="${y-6}" font-size="12" fill="#345552">${n}</text><text x="${x}" y="${y+17}" font-size="14" font-weight="bold" fill="#133942">${v}</text>`).join('')}</svg>`
}
function forecast(w,t){
let d=w-t,fast=Math.ceil(2*d),slow=Math.ceil(4*d)
return `<div class=forecast><h3>目標まで 約${fast}〜${slow}週間</h3><svg class=chart viewBox="0 0 340 190" role="img" aria-label="週0.5kgと0.25kgでの体重推移の比較">
<path d="M48 28H314M48 84H314M48 140H314" stroke="#c6d3cd" stroke-dasharray="3 3"/>
<path d="M48 28L181 140H314Z" fill="#d9e7df"/>
<path d="M48 28L181 140" stroke="#13665f" stroke-width="3"/><path d="M48 28L314 140" stroke="#b66a35" stroke-width="3"/>
<g font-size="12" fill="#173f45"><text x="6" y="15">kg</text><text x="6" y="33">${w}</text><text x="6" y="88">${((w+t)/2).toFixed(1)}</text><text x="6" y="145">${t}</text><text x="36" y="165">現在</text><text x="181" y="165" text-anchor="middle">${fast}週</text><text x="315" y="165" text-anchor="end">${slow}週</text><text x="209" y="61" fill="#954821">週 −0.25 kg</text><text x="56" y="122">週 −0.5 kg</text></g></svg><small>一定ペースで変化した場合の比較です。週数は切り上げ。実測や達成予測ではありません。</small></div>`
}
function visualize({h,w,t,f,ok,age,B,s}){
let waist=Number(get('waist').value),area=get('area'),eligible=age>=18&&get('safe').checked&&B>=18.5
let scores=groups.map(([name,a,b,action,metric],i)=>{
let vals=[get('q'+i+0).value,get('q'+i+1).value]
let score=vals.includes('')?null:Number(vals[0])+Number(vals[1])
return {name,score,action,metric,reason:[a,b].filter((_,j)=>Number(vals[j])>0).join('・')}
})
let priority=[0,2,1,3,6][get('goal').selectedIndex]
let ranked=scores.filter(r=>r.score>0).sort((a,b)=>b.score-a.score||Number(b===scores[priority])-Number(a===scores[priority])).slice(0,3)
let complete=scores.filter(r=>r.score!==null).length
let goal=get('goal').value
get('visual').innerHTML=`<p>目指す変化　<strong>${goal}</strong></p><p id=reflection></p><div class=spread><div class=bodymap>${body(h,w,f,waist,area.selectedIndex)}<small>気になる部分　${area.value}<br>位置を示す模式図です。体形の推定ではありません。</small></div>
<div><h3>この7日間の傾向</h3>${scores.map(r=>`<div class=row>${r.name}<span>${r.score===null?'未集計':r.score+' / 4'}</span><div class=track><div style="width:${r.score*25}%;background:${r.score>=3?'#c17b44':'#297873'}"></div></div></div>`).join('')}
<small>各2問。なし＝0、1〜3日＝1、4〜7日＝2。長い棒ほど気になる場面が多いという自己評価です。両方の回答がある${complete}領域を集計。同点なら目標に関係する領域を優先します。</small></div></div>
${ok?forecast(w,t):'<h3>まずは7日間、変化を記録</h3><p>今回は減量期間を表示しません。体調と生活のリズムを振り返りましょう。</p>'}
<div class=page2><h3>${ranked.length?'まず見直すのは「'+ranked[0].name+'」':complete===7?'今のリズムを維持しましょう':'まず生活を記録しましょう'}</h3>
${!eligible?'体調の記録を専門家に見せ、個別の対応を相談してください。':ranked.map(r=>`<div class=plan><strong>${r.name} ｜ ${r.reason}</strong><br>${r.action}<br><small>7日後に比べる項目　${r.metric}</small></div>`).join('')||'7領域の質問で、気になる場面を確認してください。'}
${get('quality').selectedIndex===2?'<strong>強い眠気やいびきは睡眠外来で相談してください。</strong>':''}
<h3>30日間の進め方</h3><div class=plan>
<p>1〜7日　${ranked[0]?.metric||'起床時の気分'}を記録。</p>
<p>8〜14日　${eligible?(ranked[0]?.action||'食事の時間と内容を記録する。'):'体調の変化を相談する。'}</p>
<p>15〜21日　${s<7?'睡眠時間と朝の疲れを見比べる。':'活動した日と休んだ日の眠りを比べる。'}</p>
<p>22〜30日　同じ14問に再回答し、続けやすかった行動を残す。</p>
<p>3か月後　「${goal}」に近づいたか振り返り、次の目標を決める。</p></div>
<small>確認の時期を示しています。体調が変わる時期には個人差があります。</small></div><h3>食事と計測の記録</h3>`
let note=get('insight').value.trim()
get('reflection').textContent=note?'診断の振り返り　'+note:''
}
