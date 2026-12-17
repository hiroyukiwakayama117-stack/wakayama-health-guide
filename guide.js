'use strict'
window.lifeGuide=(()=>{
const links=["https://www.who.int/news-room/fact-sheets/detail/healthy-diet","https://www.who.int/news-room/fact-sheets/detail/physical-activity","https://www.cdc.gov/sleep/about/index.html","https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/anger/","https://www.niddk.nih.gov/health-information/digestive-diseases/constipation/eating-diet-nutrition","https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/","https://www.nhs.uk/symptoms/heart-palpitations/","https://www.nhs.uk/symptoms/bloating/","https://www.mayoclinic.org/diseases-conditions/autonomic-neuropathy/diagnosis-treatment/drc-20369836"]
const names=['WHO｜食生活','WHO｜身体活動','CDC｜睡眠','NHS｜怒りへの対応','NIDDK｜便秘と食事','NHS｜呼吸法','NHS｜動悸','NHS｜お腹の張り','Mayo Clinic｜自律神経の検査']
const refs=ids=>ids.map(i=>'<a target="_blank" rel="noopener noreferrer" href="'+links[i]+'">'+names[i]+' ↗</a>').join('　')
function progress(data,values){
 let first=data.base[0],target=data.goals[0],[d,v]=values.at(-1),diff=+(v-first).toFixed(2),to=+(target-v).toFixed(2),ratio=target==null||target===first?null:100*diff/(target-first)
 let risk=data.check?.q7?.[0]==='1'||data.check?.q26?.some(x=>['4','8'].includes(x))||data.check?.height?.[0]&&Math.min(first,target)/(data.check.height[0]/100)**2<18.5
 let note=target==null?'目標体重は未設定です':risk?'目標は医療専門職と確認しましょう':!to?'目標と同じ体重です':ratio===null?'維持目標との差 '+Math.abs(to)+' kg':ratio>100?'目標を通過しました。体調と目標を再確認しましょう':ratio<0?'目標と逆方向に変化しています。週平均も確認しましょう':'目標まで '+Math.abs(to)+' kg'
 return `<div class=trio><div>開始 ${short(data.start)}<b>${first} kg</b></div><div>最新 ${short(d)}<b>${v} kg</b></div><div>目標<b>${target??'—'} ${target==null?'':'kg'}</b></div></div>
 <div class=line><span>開始比 ${diff>0?'+':''}${diff} kg</span><span>${note}</span></div>
 ${ratio===null||risk?'':'<div class=goalbar><i style="width:'+Math.min(100,Math.max(0,ratio))+'%"></i></div><small>開始から目標までの進捗 '+Math.max(0,Math.min(100,+ratio.toFixed(1)))+'%　｜　最新の実測値で計算</small>'}`
}
const extra=['野菜を食べない食事があった','長く座り続けた','歩行など体を動かした','寝ても疲れが残った','ストレスを強く感じた','強く言い返しそうになった','便通やお腹の張りが気になった','動悸や立ちくらみがあった']
function fields(){return '<h3>直近7日間の生活（任意）</h3><small>日数を選ぶと生活アドバイスに反映します。体調の質問は下に続きます。</small><div class="grid week">'+extra.map((v,i)=>'<label>'+v+'<select name="week'+i+'"><option value="">未回答</option><option>0日</option><option>1〜3日</option><option>4〜7日</option></select></label>').join('')+'</div>'}
function advice(data){
 let box=document.getElementById('guide');box.replaceChildren();if(!data)return
 let c=data.check||{},has=(i,...ix)=>ix.some(j=>c['q'+i]?.includes(''+j)),week=i=>c['week'+i]?.[0],some=i=>week(i)&&week(i)!=='0日'
 let warn=has(44,0,1)||has(32,11)||some(7),minor=has(7,1),care=minor||warn||c.q26?.some(x=>x!=='10')||has(28,0)||c.note0||c.note1
 let allergy=c.note2?.[0]?.trim()&&!['なし','無し','特になし'].includes(c.note2[0].trim())
 let gut=has(54,0,1,2)||has(38,4,6)||has(50,0,1,2,3)||has(52,1,2,3)||some(6)
 let sections=[]
 function card(title,signals,indices,tip,action,source,docs){
 let found=signals.flatMap(([i,...opts])=>opts.filter(j=>has(i,j)).map(j=>bodyQuestions[i][1][j]))
 let personal=found.length||indices.some(i=>some(i)||i===2&&week(i)==='0日')
 let days=indices.filter(i=>week(i)).map(i=>extra[i]+' '+week(i))
 let reported=days.concat(found)
 let reason=reported.length?reported.join(' ／ '):signals.some(([i])=>c['q'+i])?'回答した項目に該当するサインはありません。未回答の項目は除いています。':'この分野の回答はまだありません。'
 sections.push({title,personal,html:`<details><summary><span>${title}</span><em>${personal?'回答からの提案':days.length?'記録あり':'一般のヒント'}</em></summary><p class=why>${reason}</p><p>${tip}</p><div class=try><b>試すこと</b><br>${action}</div><small>実践例の参考　${source}</small><div class=refs>${refs(docs)}</div></details>`})
 }
 let food=[]
 if(has(34,1)||some(0))food.push('野菜を食べる機会が少ない日は、副菜を一つ加えるところから始めましょう。')
 if(has(34,3,5))food.push('丼や麺だけになる日は、主菜と野菜のどちらが足りないかを確認しましょう。')
 if(has(34,6,7)||has(36,0,1))food.push('揚げ物や加工食品が続いたら、調理法と栄養表示の食塩相当量を比べましょう。')
 if(has(34,8)||has(32,8))food.push('甘い飲み物を選ぶ場面では、無糖の飲み物も選択肢に。')
 if(has(34,0,9))food.push('忙しい日に食事が遅れたり急いだりする時間帯を確認しましょう。')
 card('食事',[[34,0,1,2,3,4,5,6,7,8,9,10,11],[32,8],[36,0,1]],[0],allergy?'アレルギーの記入があります。食材や調味料の原材料と混入の可能性を確認し、食べられるものを専門家と選んでください。':food.join('')||'主食・主菜・副菜を組み合わせ、野菜や豆類など食材の種類を増やしましょう。',care||allergy?'食事写真を1食分残し、食べられる主菜・副菜の選択肢を担当者と確認。医師から制限の指示があれば優先してください。':'例として、ご飯に焼き魚または豆腐、青菜の副菜を組み合わせてみましょう。アレルギーのある食材は避け、食べ慣れたものを選んでください。','若山メソッド HOW ／ 食事の組み合わせ',[0])
 card('運動・座り時間',[[34,13],[32,9,11]],[1,2],care?'運動を増やす前に体調や治療上の制限を主治医と確認しましょう。痛みやめまい、息苦しさがある時は中止してください。':some(1)?'座り続ける時間を区切り、短い移動を増やしてみましょう。':'少しの活動にも意味があります。歩行と筋力を使う活動を無理なく組み合わせましょう。',care?'症状や疲れが出る動作と時間を記録し、無理なく続けられる活動を相談します。':has(34,13)||week(2)==='0日'||some(1)?'昼休みに会話できる速さで5分歩き、翌日の疲れを記録。時間は体調に合わせて短くして構いません。':'散歩に加え、安定した椅子からゆっくり立ち座りするなど、痛みのない範囲で脚を使う機会を作りましょう。','若山メソッド HOW ／ 小さな行動を選ぶ',[1])
 card('睡眠',[[32,0,1,2,3],[34,12],[56,0]],[3],(has(34,12)?'勤務に合わせて起床時刻をできるだけそろえましょう。':'眠る部屋を暗く静かにして、就寝前の飲酒や遅い時間のカフェインを控えましょう。')+(has(32,2,3)||some(3)?'強い眠気や眠れない状態が続く場合は医療機関に相談してください。':''),'寝る30分前に画面を閉じる日を作り、2週間、睡眠時間と起床時の疲れを一緒に記録しましょう。','記事1 睡眠とダイエット',[2])
 card('ストレス・気持ちの切り替え',[[32,4,5,6,7,8]],[4],has(32,8)?'甘いものが欲しくなった時は、空腹、疲れ、気分を別々にメモしましょう。食欲とストレスの因果はこの回答だけでは分かりません。':'焦りや緊張に気づいたら少し間をとり、話せる人に状況を伝えてみましょう。不調が続き日常に支障があれば専門家に相談してください。','今日うまくいったことを一つ書き、明日助けを頼みたいことも一つ決めましょう。','記事2 夜の甘いものとストレス食い',[3,5])
 card('お腹・腸内環境',[[38,4,5,6],[48,3],[50,0,1,2,3],[52,1,2,3],[54,0,1,2]],[6],(gut?'食後の張りや便通の変化が続く場合は医療機関へ。特定の食品を原因と決めたり、自己判断でまとめて除いたりしないでください。':'便秘が気になる時は、水分と食物繊維の取り方を振り返りましょう。')+'腸内細菌の構成はこの回答では分かりません。',gut||care||allergy?'食事時刻、食べたもの、張りや便通の変化が起きた時刻を一緒に記録します。':'水分や食事の制限がなければ、野菜や豆類などの食物繊維を少しずつ増やし、水分もこまめにとりましょう。','若山式ダイエットバイブル ／ お腹の調子',[4,7])
 card('自律神経に関わる体調',[[44,0,1],[38,0,1],[32,11]],[7],'動悸・立ちくらみ・冷えにはさまざまな原因があり、質問票から自律神経の乱れの程度は測定できません。'+(warn?'繰り返す時は医療機関に相談してください。':'休息と生活リズムを振り返りましょう。'),warn?'いつ、どんな姿勢や動作で、どれだけ症状が続いたかを記録し、受診時に見せましょう。':'体調がよい時に椅子に座り、足裏を床につけて、無理なくゆっくり呼吸する時間を作りましょう。苦しくなったら中止します。','アンガーマネジメントセミナー ／ 呼吸の練習',[8,5,6])
 card('アンガーマネジメント',[[32,4,7],[56,2]],[5],'怒りに気づいたら、安全を確保してから言い返す前に少し間を置きます。緊急の対応は待たずに行ってください。',some(5)||has(32,4,7)?'「返事がない」という事実と「無視された」という解釈を分けてから、「今、話せますか」と確かめてみましょう。':'気になった場面を一つ選び、何が起きたか、どうあるべきと思ったか、次は何と伝えるかを書きます。','アンガーマネジメントセミナー ／ べき思考と行動の選択',[3])
 const chosen=sections.find(s=>s.personal)
 box.innerHTML=`<h2>わたしの生活ガイド</h2><small>${data.checkDate||'初回チェック'} の回答に基づく振り返り。日々の変化は下のフィードバックで確認できます。</small>
 ${warn?'<p class=urgent>動悸が今も続いて治まらない、または動悸に胸痛・息苦しさ・失神しそうな感じを伴う時は119へ。'+refs([6])+'</p>':''}
 ${care?'<p>体調・治療や年齢に配慮し、食事や運動を変える前に専門家と相談してください。</p>':''}
 <p>${chosen?'「'+chosen.title+'」から、試せそうなことを一つ選びましょう。':'各項目を開くと、生活のヒントと出典を確認できます。'}</p>
 ${sections.map(s=>s.html).join('')}<small>公的機関・医療機関の資料に基づく一般情報と、若山式の実践例です。表示順は医学的な優先度を示しません。</small>`
 if(chosen)box.querySelectorAll('details')[sections.indexOf(chosen)].open=true
}
return {fields,progress,advice}
})()
