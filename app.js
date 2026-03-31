
const STORAGE_KEY='onneon_combined_app_fixed_v5', DRAFT_KEY='onneon_calc_draft_fixed_v5', WORK_STATUSES=['Принят в работу','Готов к отправке','Отправлен','Выдан'];
const COLORS=[{name:"Холодный белый",hex:"#f2fbff"},{name:"Теплый белый",hex:"#fff0c7"},{name:"Розовый",hex:"#ff74d4"},{name:"Зеленый",hex:"#7dff7b"},{name:"Синий",hex:"#3b7cff"},{name:"Голубой",hex:"#5fe7ff"},{name:"Красный",hex:"#ff4c4c"},{name:"Золотисто-желтый",hex:"#ffd24d"},{name:"Лимонно-желтый",hex:"#f7ff4d"},{name:"Оранжевый",hex:"#ff9b3d"},{name:"Фиолетовый",hex:"#a668ff"}];
const COLOR_HEX=Object.fromEntries(COLORS.map(c=>[c.name,c.hex]));
const PS_RULES_AUTO=[{max:1.5,name:"2A",display:"2A",realW:24,price:470},{max:2.5,name:"3A",display:"3A",realW:36,price:590},{max:4.5,name:"6A",display:"6A",realW:72,price:700},{max:6,name:"8A",display:"8A",realW:96,price:800},{max:10,name:"150W",display:"150W",realW:110,price:500},{max:13,name:"200W",display:"200W",realW:150,price:750},{max:16.5,name:"300W",display:"300W",realW:195,price:850},{max:25,name:"400W",display:"400W",realW:340,price:1150}];
const OUTDOOR_PS=[{max:4,name:"Уличный 60W",display:"Уличный 60W",realW:45,price:750},{max:6.8,name:"Уличный 100W",display:"Уличный 100W",realW:75,price:950},{max:10,name:"Уличный 150W",display:"Уличный 150W",realW:110,price:1150}];
const defaultState={warehouse:{neon:Object.fromEntries(COLORS.map(c=>[c.name,{qty:8,min:3}])),acrylic:{qty:205*305,min:70*70,baseW:205,baseH:305,price:0},ps:Object.fromEntries([...PS_RULES_AUTO.map(x=>x.name),...OUTDOOR_PS.map(x=>x.name)].map(n=>[n,{qty:2,min:1}])),wires:{"Провод питающий 2×0.5":{qty:20,min:4,price:0},"Провод питающий 2×0.26":{qty:10,min:2,price:0},"Провод 220W":{qty:10,min:2,price:0}},mounts:{"Держатели":{qty:24,min:8,price:0},"Подвесы":{qty:6,min:2,price:0}}},archive:[]};

const $=id=>document.getElementById(id), fmt=n=>(Math.round(Number(n||0)*100)/100).toLocaleString('ru-RU'), money=n=>Math.round(Number(n||0)).toLocaleString('ru-RU')+' ₽', meters=n=>fmt(n)+' м', numVal=v=>parseFloat((v||'0').toString().replace(',','.'))||0;
const deepClone=obj=>JSON.parse(JSON.stringify(obj));
let state=loadState();
function loadState(){const raw=localStorage.getItem(STORAGE_KEY); if(raw){try{return JSON.parse(raw)}catch(e){}} const seed=deepClone(defaultState); localStorage.setItem(STORAGE_KEY,JSON.stringify(seed)); return seed;}
function saveState(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}
function saveDraft(){localStorage.setItem(DRAFT_KEY,JSON.stringify(currentDraft()));}
function clearDraft(){localStorage.removeItem(DRAFT_KEY);}
function syncFromStorage(){state=loadState(); renderArchive(); renderWork(); renderWarehouse();}
window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY) syncFromStorage();});

function makeEmptySign(idx=1){return {title:`Вывеска ${idx}`, neonRows:[{color:'',meters:''}], extras:[{name:'',price:''}], widthCm:'', heightCm:'', millingM:'', elements:'', mountType:'Держатели', psMode:'auto', isOutdoor:false, psName:'', psPower:'', psPrice:'', packaging:'190', manualPackaging:'', sealing:'0', deliveryToMe:'0', deliveryToClient:'0'};}
function currentDraft(){return {clientName:$('clientName').value, clientCity:$('clientCity').value, projectName:$('projectName').value, deadline:$('deadline').value, commentText:$('commentText').value, signs:[...document.querySelectorAll('.signCard')].map(extractSignDraft)};}
function extractSignDraft(card){
  return {
    title: card.querySelector('.signTitleInput').value || '',
    neonRows:[...card.querySelectorAll('.neonRow')].map(r=>({color:r.querySelector('.neonColor').value, meters:r.querySelector('.neonMeters').value})),
    extras:[...card.querySelectorAll('.extraRow')].map(r=>({name:r.querySelector('.extraName').value, price:r.querySelector('.extraPrice').value})),
    widthCm: card.querySelector('.widthCm').value, heightCm: card.querySelector('.heightCm').value, millingM: card.querySelector('.millingM').value, elements: card.querySelector('.elements').value,
    mountType: card.querySelector('.mountType').value, psMode: card.querySelector('.psMode:checked').value, isOutdoor: card.querySelector('.isOutdoor').checked,
    psName: card.querySelector('.psName').value, psPower: card.querySelector('.psPower').value, psPrice: card.querySelector('.psPrice').value,
    packaging: card.querySelector('.packaging').value, manualPackaging: card.querySelector('.manualPackaging').value, sealing: card.querySelector('.sealing').value,
    deliveryToMe: card.querySelector('.deliveryToMe').value, deliveryToClient: card.querySelector('.deliveryToClient').value
  };
}
function applyDraft(d){
  $('clientName').value=d.clientName||''; $('clientCity').value=d.clientCity||''; $('projectName').value=d.projectName||''; $('deadline').value=d.deadline||''; $('commentText').value=d.commentText||'';
  $('signsList').innerHTML='';
  const signs=(d.signs&&d.signs.length)?d.signs:[makeEmptySign(1)];
  signs.forEach((sign,idx)=>addSignCard(sign,idx));
}
function loadDraft(){const raw=localStorage.getItem(DRAFT_KEY); if(raw){try{applyDraft(JSON.parse(raw)); return;}catch(e){}} applyDraft({signs:[makeEmptySign(1)]});}
function bindGlobalDraftInputs(){['clientName','clientCity','projectName','deadline','commentText'].forEach(id=>{$(id).addEventListener('input',()=>{saveDraft(); renderCalc();});});}

function addSignCard(signData=null, idx=null){
  const sign=signData||makeEmptySign(document.querySelectorAll('.signCard').length+1);
  const index=idx ?? document.querySelectorAll('.signCard').length;
  const card=document.createElement('div'); card.className='signCard';
  card.innerHTML=`
    <div class="signHead">
      <div class="name">Вывеска <span class="signNumber">${index+1}</span></div>
      <div class="actions">
        <input class="signTitleInput" type="text" placeholder="Название вывески" value="${sign.title||''}">
        <button class="btn-danger removeSignBtn" type="button">Удалить вывеску</button>
      </div>
    </div>

    <div class="sectionTitle">Неон</div>
    <div class="neonList"></div>
    <div class="actions"><button class="btn-secondary addColorInnerBtn" type="button">Добавить цвет</button></div>
    <div class="small">К каждому цвету автоматически добавляется запас 10%.</div>

    <div class="sectionTitle">Подложка и фрезеровка</div>
    <div class="grid2"><div class="field"><label>Ширина, см</label><input class="widthCm" type="number" step="0.1" value="${sign.widthCm||''}"></div><div class="field"><label>Высота, см</label><input class="heightCm" type="number" step="0.1" value="${sign.heightCm||''}"></div></div>
    <div class="grid2"><div class="field"><label>Метры фрезеровки</label><input class="millingM" type="number" step="0.1" value="${sign.millingM||''}"></div><div class="field"><label>Количество элементов</label><input class="elements" type="number" step="1" value="${sign.elements||''}"></div></div>

    <div class="sectionTitle">Крепление</div>
    <div class="grid2"><div class="field"><label>Тип крепления</label><select class="mountType"><option value="Держатели">Держатели</option><option value="Подвесы">Подвесы</option></select></div><div class="field"><label>Стоимость крепления</label><input value="200 ₽" disabled></div></div>

    <div class="sectionTitle">Блок питания</div>
    <div class="switches">
      <label class="toggle"><input type="radio" name="psMode_${index}" class="psMode" value="auto" checked> Авто</label>
      <label class="toggle"><input type="radio" name="psMode_${index}" class="psMode" value="manual"> Вручную</label>
      <label class="toggle"><input class="isOutdoor" type="checkbox"> Уличный БП</label>
    </div>
    <div class="manualPsBlock hidden" style="margin-top:12px"><div class="grid3">
      <div class="field"><label>Название БП</label><input class="psName" type="text" value="${sign.psName||''}"></div>
      <div class="field"><label>Мощность БП</label><input class="psPower" type="text" value="${sign.psPower||''}"></div>
      <div class="field"><label>Цена БП</label><input class="psPrice" type="number" step="1" value="${sign.psPrice||''}"></div>
    </div></div>

    <div class="sectionTitle">Упаковка и герметизация</div>
    <div class="grid2"><div class="field"><label>Упаковка</label><select class="packaging"><option value="190">Стандарт — 190 ₽</option><option value="250">Крупная — 250 ₽</option><option value="manual">Сложная — вручную</option></select></div><div class="field manualPackagingWrap hidden"><label>Стоимость сложной упаковки</label><input class="manualPackaging" type="number" step="1" value="${sign.manualPackaging||''}"></div></div>
    <div class="field"><label>Герметизация</label><select class="sealing"><option value="0">Нет</option><option value="700">Малая — 700 ₽</option><option value="1200">Средняя — 1200 ₽</option><option value="2000">Большая — 2000 ₽</option></select></div>

    <div class="sectionTitle">Логистика</div>
    <div class="grid2"><div class="field"><label>Доставка до меня</label><input class="deliveryToMe" type="number" step="1" value="${sign.deliveryToMe||'0'}"></div><div class="field"><label>Доставка до клиента</label><input class="deliveryToClient" type="number" step="1" value="${sign.deliveryToClient||'0'}"></div></div>

    <div class="sectionTitle">Допы</div>
    <div class="extrasList"></div>
    <div class="actions"><button class="btn-secondary addExtraBtn" type="button">Еще доп</button></div>
  `;
  $('signsList').appendChild(card);
  card.querySelector('.mountType').value=sign.mountType||'Держатели';
  card.querySelector('.packaging').value=sign.packaging||'190';
  card.querySelector('.sealing').value=sign.sealing||'0';
  card.querySelector(`input.psMode[value="${sign.psMode||'auto'}"]`).checked=true;
  card.querySelector('.manualPsBlock').classList.toggle('hidden',(sign.psMode||'auto')!=='manual');
  card.querySelector('.manualPackagingWrap').classList.toggle('hidden',(sign.packaging||'190')!=='manual');
  card.querySelector('.isOutdoor').checked=!!sign.isOutdoor;

  const neonRows=(sign.neonRows&&sign.neonRows.length)?sign.neonRows:[{color:'',meters:''}];
  neonRows.forEach(r=>addNeonRowToCard(card,r.color,r.meters));
  const extras=(sign.extras&&sign.extras.length)?sign.extras:[{name:'',price:''}];
  extras.forEach(r=>addExtraRowToCard(card,r.name,r.price));

  card.querySelector('.addColorInnerBtn').addEventListener('click',()=>{addNeonRowToCard(card,'',''); saveDraft();});
  card.querySelector('.addExtraBtn').addEventListener('click',()=>{addExtraRowToCard(card,'',''); saveDraft();});
  card.querySelector('.removeSignBtn').addEventListener('click',()=>{if(document.querySelectorAll('.signCard').length===1) return alert('Нужно оставить хотя бы одну вывеску'); card.remove(); renumberSigns(); saveDraft(); renderCalc();});
  card.querySelectorAll('input,select,textarea').forEach(el=>{
    el.addEventListener('input',()=>{if(el.classList.contains('packaging')) return; saveDraft(); renderCalc();});
    el.addEventListener('change',()=>{
      if(el.classList.contains('psMode')) card.querySelector('.manualPsBlock').classList.toggle('hidden',card.querySelector('.psMode:checked').value!=='manual');
      if(el.classList.contains('packaging')) card.querySelector('.manualPackagingWrap').classList.toggle('hidden',card.querySelector('.packaging').value!=='manual');
      saveDraft(); renderCalc();
    });
  });
}
function renumberSigns(){
  document.querySelectorAll('.signCard').forEach((card,idx)=>{
    card.querySelector('.signNumber').textContent=idx+1;
    card.querySelectorAll('.psMode').forEach(r=>r.name=`psMode_${idx}`);
    if(!card.querySelector('.signTitleInput').value.trim()) card.querySelector('.signTitleInput').placeholder=`Название вывески ${idx+1}`;
  });
}
function addNeonRowToCard(card,color="",meters=""){
  const row=document.createElement('div'); row.className='neonRow';
  row.innerHTML=`<div class="colorWrap"><span class="dot" style="background:${COLOR_HEX[color]||'#fff'}"></span><select class="neonColor">${color?colorOptions(color):`<option value="">Выберите цвет</option>${colorOptions()}`}</select></div><input class="neonMeters" type="number" step="0.1" min="0" value="${meters}"><button class="btn-secondary removeNeon" type="button">Удалить</button>`;
  row.querySelector('.neonColor').addEventListener('change',e=>{row.querySelector('.dot').style.background=COLOR_HEX[e.target.value]||'#fff'; saveDraft(); renderCalc();});
  row.querySelector('.neonMeters').addEventListener('input',()=>{saveDraft(); renderCalc();});
  row.querySelector('.removeNeon').addEventListener('click',()=>{row.remove(); if(!card.querySelector('.neonRow')) addNeonRowToCard(card,'',''); saveDraft(); renderCalc();});
  card.querySelector('.neonList').appendChild(row);
}
function addExtraRowToCard(card,name="",price=""){
  const row=document.createElement('div'); row.className='extraRow';
  row.innerHTML=`<input class="extraName" type="text" placeholder="Название допа" value="${name}"><input class="extraPrice" type="number" step="1" placeholder="Стоимость" value="${price}"><button class="btn-secondary removeExtra" type="button">Удалить</button>`;
  row.querySelector('.extraName').addEventListener('input',()=>{saveDraft(); renderCalc();});
  row.querySelector('.extraPrice').addEventListener('input',()=>{saveDraft(); renderCalc();});
  row.querySelector('.removeExtra').addEventListener('click',()=>{row.remove(); if(!card.querySelector('.extraRow')) addExtraRowToCard(card,'',''); saveDraft(); renderCalc();});
  card.querySelector('.extrasList').appendChild(row);
}
function colorOptions(selected=""){return COLORS.map(c=>`<option value="${c.name}" ${c.name===selected?'selected':''}>${c.name}</option>`).join('');}

function calculateSign(signDraft, idx){
  const neonRows=(signDraft.neonRows||[]).map(r=>({color:r.color, metersBase:numVal(r.meters)})).filter(x=>x.color&&x.metersBase>0);
  const neonReserve=Object.fromEntries(neonRows.map(x=>[x.color,x.metersBase*1.1]));
  const totalBase=neonRows.reduce((s,x)=>s+x.metersBase,0), totalReserve=Object.values(neonReserve).reduce((s,x)=>s+x,0);
  const width=numVal(signDraft.widthCm), height=numVal(signDraft.heightCm), milling=numVal(signDraft.millingM), elements=numVal(signDraft.elements);
  const mountType=signDraft.mountType||'Держатели', mountQty=mountType==='Держатели'?4:1, mountCost=200;
  const acrylicArea=width*height, backingCost=acrylicArea*0.33, millingCost=Math.max(milling>0?milling*80:0,milling>0?500:0), neonCost=totalReserve*180;
  let ps;
  if((signDraft.psMode||'auto')==='manual'){
    const manualName=(signDraft.psName||'').trim()||'Ручной БП', manualPower=(signDraft.psPower||'').trim()||'—';
    ps={name:manualName, display:`${manualName} · ${manualPower}`, power:manualPower, price:numVal(signDraft.psPrice), mode:'manual'};
  } else {
    const arr=signDraft.isOutdoor?OUTDOOR_PS:PS_RULES_AUTO;
    ps={name:"БП не найден",display:"—",realW:0,price:0,mode:'auto'};
    for(const item of arr){if(totalBase<=item.max){ps={...item, mode:'auto'}; break;}}
    ps.power=ps.display||ps.name;
  }
  const neededW=totalBase*9, current=neededW/12, points=Math.max(1,Math.ceil(totalBase/5));
  let comment="До 5 м — одной точки обычно достаточно"; if(totalBase>5&&totalBase<=10) comment="5–10 м: лучше подавать питание в 2 точки"; if(totalBase>10) comment="Большие вывески: питание лучше распределить по нескольким точкам";
  const wire05Qty=points, wire026Qty=totalBase>6?1:0, wire220Qty=1;
  const wire05Cost=wire05Qty*32, wire026Cost=wire026Qty*32, wire220Cost=wire220Qty*130;
  const packagingCost=(signDraft.packaging||'190')==='manual'?numVal(signDraft.manualPackaging):numVal(signDraft.packaging||'0');
  const packagingLabel=(signDraft.packaging||'190')==='190'?'Стандарт':(signDraft.packaging||'190')==='250'?'Крупная':'Сложная';
  const sealingCost=numVal(signDraft.sealing||'0'), sealingLabel=sealingCost===0?'Нет':sealingCost===700?'Малая':sealingCost===1200?'Средняя':'Большая';
  const deliveryMe=numVal(signDraft.deliveryToMe), deliveryClient=numVal(signDraft.deliveryToClient);
  const ads = idx===0 ? 300 : 0;
  const gas = idx===0 ? 260 : 0;
  const extras=(signDraft.extras||[]).map(x=>({name:(x.name||'').trim(),price:numVal(x.price)})).filter(x=>x.name||x.price>0);
  const extrasCost=extras.reduce((s,x)=>s+x.price,0);
  const work=totalBase*250+elements*65;
  const costBase=neonCost+backingCost+millingCost+ps.price+wire05Cost+wire026Cost+wire220Cost+mountCost+packagingCost+sealingCost+ads+gas+200+deliveryMe+deliveryClient+extrasCost;
  const profit=(costBase+work)*0.30, sbp=costBase+work+profit, legal=sbp*1.06;
  return {title:(signDraft.title||'').trim()||`Вывеска ${idx+1}`, neonReserve, acrylicArea, milling, elements, mount:{type:mountType,qty:mountQty,cost:mountCost}, ps, power:{neededW,current,points,comment}, wires:{"Провод питающий 2×0.5":wire05Qty,"Провод питающий 2×0.26":wire026Qty,"Провод 220W":wire220Qty}, packaging:{label:packagingLabel,cost:packagingCost}, sealing:{label:sealingLabel,cost:sealingCost}, extra:{deliveryMe,deliveryClient,ads,gas,design:200,extras}, totals:{totalBase,totalReserve,costBase,work,profit,sbp,legal}, raw:signDraft};
}

function collectBundle(){
  const signs=[...document.querySelectorAll('.signCard')].map(extractSignDraft).map((s,idx)=>calculateSign(s,idx));
  const totals=signs.reduce((acc,s)=>{acc.totalReserve+=s.totals.totalReserve; acc.costBase+=s.totals.costBase; acc.work+=s.totals.work; acc.profit+=s.totals.profit; acc.sbp+=s.totals.sbp; acc.legal+=s.totals.legal; return acc;},{totalReserve:0,costBase:0,work:0,profit:0,sbp:0,legal:0});
  return {id:Date.now(), createdAt:new Date().toLocaleString('ru-RU'), client:$('clientName').value.trim(), city:$('clientCity').value.trim(), project:$('projectName').value.trim(), deadline:$('deadline').value.trim(), comment:$('commentText').value.trim(), signs, totals, status:'Черновик', deducted:false};
}

function calcShortages(bundle){
  const neonNeed={}, wireNeed={"Провод питающий 2×0.5":0,"Провод питающий 2×0.26":0,"Провод 220W":0}, mountNeed={"Держатели":0,"Подвесы":0}; let acrylicNeed=0;
  for(const sign of bundle.signs){
    Object.entries(sign.neonReserve).forEach(([k,v])=>neonNeed[k]=(neonNeed[k]||0)+v);
    acrylicNeed+=sign.acrylicArea;
    Object.entries(sign.wires).forEach(([k,v])=>wireNeed[k]=(wireNeed[k]||0)+v);
    mountNeed[sign.mount.type]=(mountNeed[sign.mount.type]||0)+sign.mount.qty;
  }
  const out=[];
  Object.entries(neonNeed).forEach(([k,v])=>{const have=state.warehouse.neon[k]?.qty||0; if(have<v) out.push({name:`Неон ${k}`,lack:v-have,unit:'м'});});
  if(state.warehouse.acrylic.qty<acrylicNeed) out.push({name:'Акрил',lack:acrylicNeed-state.warehouse.acrylic.qty,unit:'см²'});
  bundle.signs.forEach(sign=>{if(sign.ps.mode!=='manual'){const have=state.warehouse.ps[sign.ps.name]?.qty||0; if(have<1) out.push({name:`БП ${sign.ps.name}`,lack:1-have,unit:'шт'});}});
  Object.entries(wireNeed).forEach(([k,v])=>{const have=state.warehouse.wires[k]?.qty||0; if(have<v) out.push({name:k,lack:v-have,unit:k.includes('220W')?'шт':'м'});});
  Object.entries(mountNeed).forEach(([k,v])=>{if(v>0){const have=state.warehouse.mounts[k]?.qty||0; if(have<v) out.push({name:k,lack:v-have,unit:'шт'});}});
  return out;
}

function renderCalc(){
  const bundle=collectBundle(), shortages=calcShortages(bundle);
  $('outNeonTotal').textContent=meters(bundle.totals.totalReserve);
  $('outCostBase').textContent=money(bundle.totals.costBase);
  $('outWork').textContent=money(bundle.totals.work);
  $('outProfit').textContent=money(bundle.totals.profit);
  $('outSbp').textContent=money(bundle.totals.sbp);
  $('outLegal').textContent=money(bundle.totals.legal);
  $('signTotals').innerHTML=bundle.signs.map((s,idx)=>`<tr><td>${s.title}</td><td class="right">${money(s.totals.sbp)}</td><td class="right">${money(s.totals.legal)}</td></tr>`).join('')+`<tr><td><b>Совместно</b></td><td class="right"><b>${money(bundle.totals.sbp)}</b></td><td class="right"><b>${money(bundle.totals.legal)}</b></td></tr>`;
  $('shortageBox').innerHTML=shortages.length?shortages.map(x=>`<div class="redText">Не хватает: ${x.name} — ${fmt(x.lack)} ${x.unit}</div>`).join(''):`<span class="badge ok">Материалов хватает</span>`;
  $('estimateText').value=makeEstimateText(bundle,shortages);
  saveDraft();
  return bundle;
}

function makeEstimateText(bundle, shortages=[]){
  const lines=[`Клиент: ${bundle.client||'—'}`,`Город: ${bundle.city||'—'}`,`Проект: ${bundle.project||'—'}`,`Дедлайн: ${bundle.deadline||'—'}`,`Комментарий: ${bundle.comment||'—'}`,'','ЦЕНА ПО КАЖДОЙ ВЫВЕСКЕ:'];
  bundle.signs.forEach((s,idx)=>{
    lines.push(`${idx+1}. ${s.title}`);
    lines.push(`- Себестоимость: ${money(s.totals.costBase)}`);
    lines.push(`- Работа: ${money(s.totals.work)}`);
    lines.push(`- Прибыль: ${money(s.totals.profit)}`);
    lines.push(`- Итог через СБП: ${money(s.totals.sbp)}`);
    lines.push(`- Итог с налогом 6%: ${money(s.totals.legal)}`);
    if(s.extra.extras.length){lines.push(`- Допы: ${s.extra.extras.map(x=>`${x.name} (${money(x.price)})`).join(', ')}`);}
    lines.push('');
  });
  lines.push('ИТОГО СОВМЕСТНО:');
  lines.push(`- Себестоимость: ${money(bundle.totals.costBase)}`);
  lines.push(`- Работа: ${money(bundle.totals.work)}`);
  lines.push(`- Прибыль: ${money(bundle.totals.profit)}`);
  lines.push(`- Итог через СБП: ${money(bundle.totals.sbp)}`);
  lines.push(`- Итог с налогом 6%: ${money(bundle.totals.legal)}`);
  lines.push('','ЧЕК-ЛИСТ:');
  bundle.signs.forEach((s,idx)=>{
    lines.push(`${idx+1}. ${s.title}`);
    Object.entries(s.neonReserve).forEach(([k,v])=>lines.push(`- Неон ${k}: ${fmt(v)} м`));
    lines.push(`- Блок питания: ${s.ps.name}`);
    lines.push(`- Мощность БП: ${s.ps.power || s.ps.display || '—'}`);
    lines.push(`- Цена БП: ${money(s.ps.price)}`);
    lines.push(`- Точки питания: ${s.power.points}`);
    Object.entries(s.wires).filter(([,v])=>v>0).forEach(([k,v])=>lines.push(`- ${k}: ${fmt(v)} ${k.includes('220W')?'шт':'м'}`));
    lines.push(`- Крепление: ${s.mount.type}, ${s.mount.qty} шт`);
    if(s.extra.extras.length) s.extra.extras.forEach(x=>lines.push(`- Доп: ${x.name} — ${money(x.price)}`));
    lines.push('');
  });
  if(shortages.length){lines.push('НЕ ХВАТАЕТ НА СКЛАДЕ:'); shortages.forEach(x=>lines.push(`- ${x.name}: ${fmt(x.lack)} ${x.unit}`));}
  return lines.join('\n');
}

function deductFromWarehouse(bundle){
  bundle.signs.forEach(sign=>{
    Object.entries(sign.neonReserve).forEach(([k,v])=>state.warehouse.neon[k].qty-=v);
    state.warehouse.acrylic.qty-=sign.acrylicArea;
    if(sign.ps.mode!=='manual'&&state.warehouse.ps[sign.ps.name]) state.warehouse.ps[sign.ps.name].qty-=1;
    Object.entries(sign.wires).forEach(([k,v])=>{if(state.warehouse.wires[k]) state.warehouse.wires[k].qty-=v;});
    state.warehouse.mounts[sign.mount.type].qty-=sign.mount.qty;
  });
}
function returnToWarehouse(bundle){
  bundle.signs.forEach(sign=>{
    Object.entries(sign.neonReserve).forEach(([k,v])=>state.warehouse.neon[k].qty+=v);
    state.warehouse.acrylic.qty+=sign.acrylicArea;
    if(sign.ps.mode!=='manual'){if(!state.warehouse.ps[sign.ps.name]) state.warehouse.ps[sign.ps.name]={qty:0,min:1}; state.warehouse.ps[sign.ps.name].qty+=1;}
    Object.entries(sign.wires).forEach(([k,v])=>{if(state.warehouse.wires[k]) state.warehouse.wires[k].qty+=v;});
    state.warehouse.mounts[sign.mount.type].qty+=sign.mount.qty;
  });
}

const moneySummaryHtml=bundle=>`<div class="card moneyGrid"><div class="item"><span>Себестоимость</span><b>${money(bundle.totals.costBase)}</b></div><div class="item"><span>Работа</span><b>${money(bundle.totals.work)}</b></div><div class="item"><span>Прибыль</span><b>${money(bundle.totals.profit)}</b></div><div class="item"><span>Итог через СБП</span><b class="greenText">${money(bundle.totals.sbp)}</b></div><div class="item"><span>Итог с налогом 6%</span><b>${money(bundle.totals.legal)}</b></div></div>`;
function perSignTable(bundle){return `<table class="summaryTable"><thead><tr><th>Вывеска</th><th class="right">СБП</th><th class="right">Юр. лицо</th></tr></thead><tbody>${bundle.signs.map(s=>`<tr><td>${s.title}</td><td class="right">${money(s.totals.sbp)}</td><td class="right">${money(s.totals.legal)}</td></tr>`).join('')}<tr><td><b>Совместно</b></td><td class="right"><b>${money(bundle.totals.sbp)}</b></td><td class="right"><b>${money(bundle.totals.legal)}</b></td></tr></tbody></table>`;}

function renderArchive(selectedId=null){
  const archiveOnly=state.archive.filter(x=>!WORK_STATUSES.includes(x.status));
  $('archiveList').innerHTML=archiveOnly.length?archiveOnly.map(calc=>`<div class="calcItem"><div class="calcHead"><div><div class="calcTitle">${calc.project||'Без названия'}</div><div class="calcMeta">${calc.client||'—'} · ${calc.createdAt}</div></div><div><span class="badge ${calc.status==='Отменено'?'bad':'muted'}">${calc.status}</span><div class="small">${calc.deducted?'Материалы списаны':'Не списано'}</div></div></div><div class="small">Вывесок в комплекте: ${calc.signs.length}</div><div class="actions" style="margin-top:10px"><button class="btn-secondary openCalc" data-id="${calc.id}" type="button">Открыть</button>${calc.status!=='Отменено'?`<button class="btn-primary toWork" data-id="${calc.id}" type="button">В работу</button><button class="btn-danger cancelCalc" data-id="${calc.id}" type="button">Отменить</button>`:''}</div></div>`).join(''):'<div class="small">Архив пока пуст.</div>';
  document.querySelectorAll('.openCalc').forEach(btn=>btn.addEventListener('click',()=>showArchiveCalc(Number(btn.dataset.id))));
  document.querySelectorAll('.toWork').forEach(btn=>btn.addEventListener('click',()=>moveCalcToWork(Number(btn.dataset.id))));
  document.querySelectorAll('.cancelCalc').forEach(btn=>btn.addEventListener('click',()=>cancelCalc(Number(btn.dataset.id))));
  if(selectedId) showArchiveCalc(selectedId);
}

function showArchiveCalc(id){
  const calc=state.archive.find(x=>x.id===id); if(!calc) return;
  const signBlocks=calc.signs.map((s,idx)=>`<div class="card" style="margin-bottom:10px"><div class="calcHead"><div class="name">${s.title}</div>${calc.status!=='Отменено' && !calc.deducted && calc.signs.length>1 ? `<button class="btn-danger deleteSignFromArchive" data-calc="${calc.id}" data-sign="${idx}" type="button">Удалить вывеску</button>`:''}</div><div class="small">СБП: ${money(s.totals.sbp)} · Юр. лицо: ${money(s.totals.legal)}</div>${s.extra.extras.length?`<div class="small">Допы: ${s.extra.extras.map(x=>`${x.name} (${money(x.price)})`).join(', ')}</div>`:''}</div>`).join('');
  $('archiveDetail').innerHTML=`<div class="card"><div class="name">${calc.project||'Без названия'}</div><div class="small">${calc.client||'—'} · ${calc.createdAt}</div><div class="sectionTitle">Финансы</div>${moneySummaryHtml(calc)}<div class="sectionTitle">Цена по вывескам и совместно</div>${perSignTable(calc)}<div class="sectionTitle">Комплект</div>${signBlocks}<div class="sectionTitle">Комментарий</div><div>${calc.comment||'—'}</div></div>`;
  document.querySelectorAll('.deleteSignFromArchive').forEach(btn=>btn.addEventListener('click',()=>deleteSignFromArchive(Number(btn.dataset.calc), Number(btn.dataset.sign))));
}

function recalcBundleAfterEdit(calc){
  calc.totals=calc.signs.reduce((acc,s)=>{acc.totalReserve+=s.totals.totalReserve; acc.costBase+=s.totals.costBase; acc.work+=s.totals.work; acc.profit+=s.totals.profit; acc.sbp+=s.totals.sbp; acc.legal+=s.totals.legal; return acc;},{totalReserve:0,costBase:0,work:0,profit:0,sbp:0,legal:0});
}
function deleteSignFromArchive(calcId, signIndex){
  const calc=state.archive.find(x=>x.id===calcId); if(!calc || calc.signs.length<=1) return;
  calc.signs.splice(signIndex,1);
  recalcBundleAfterEdit(calc);
  saveState(); renderArchive(calcId); showArchiveCalc(calcId);
}

function renderWork(selectedId=null){
  const inWork=state.archive.filter(x=>WORK_STATUSES.includes(x.status));
  $('workList').innerHTML=inWork.length?inWork.map(calc=>`<div class="calcItem"><div class="calcHead"><div><div class="calcTitle">${calc.project||'Без названия'}</div><div class="calcMeta">${calc.client||'—'} · ${calc.city||'—'} · ${calc.createdAt}</div></div><div><span class="badge ok">${calc.status}</span><div class="small">${calc.signs.length} вывесок</div></div></div><div class="small">СБП: ${money(calc.totals.sbp)} · Юр. лицо: ${money(calc.totals.legal)}</div><div class="actions" style="margin-top:10px"><button class="btn-secondary openWork" data-id="${calc.id}" type="button">Открыть</button><button class="btn-secondary nextStatus" data-id="${calc.id}" type="button">Следующий статус</button><button class="btn-danger cancelCalc" data-id="${calc.id}" type="button">Отменить</button></div></div>`).join(''):'<div class="small">Пока нет расчётов в работе.</div>';
  document.querySelectorAll('.openWork').forEach(btn=>btn.addEventListener('click',()=>showWorkCalc(Number(btn.dataset.id))));
  document.querySelectorAll('.nextStatus').forEach(btn=>btn.addEventListener('click',()=>advanceWorkStatus(Number(btn.dataset.id))));
  document.querySelectorAll('#workList .cancelCalc').forEach(btn=>btn.addEventListener('click',()=>cancelCalc(Number(btn.dataset.id))));
  if(selectedId) showWorkCalc(selectedId);
}
function showWorkCalc(id){
  const calc=state.archive.find(x=>x.id===id); if(!calc) return;
  const statusButtons=WORK_STATUSES.map(status=>`<button class="${calc.status===status?'btn-primary':'btn-secondary'} setStatus" data-id="${calc.id}" data-status="${status}" type="button">${status}</button>`).join('');
  const signBlocks=calc.signs.map(s=>`<div class="card" style="margin-bottom:10px"><div class="name">${s.title}</div><div class="small">СБП: ${money(s.totals.sbp)} · Юр. лицо: ${money(s.totals.legal)}</div>${Object.entries(s.neonReserve).map(([k,v])=>`<div><span class="dot" style="background:${COLOR_HEX[k]||'#fff'}"></span> ${k} — ${fmt(v)} м</div>`).join('')}<div>БП: ${s.ps.name}</div>${s.extra.extras.length?`<div>Допы: ${s.extra.extras.map(x=>`${x.name} (${money(x.price)})`).join(', ')}</div>`:''}</div>`).join('');
  $('workDetail').innerHTML=`<div class="card"><div class="name">${calc.project||'Без названия'}</div><div class="small">${calc.client||'—'} · ${calc.city||'—'} · ${calc.createdAt}</div><div class="sectionTitle">Статус</div><div class="statusBar">${statusButtons}</div><div class="sectionTitle">Финансы</div>${moneySummaryHtml(calc)}<div class="sectionTitle">Цена по вывескам и совместно</div>${perSignTable(calc)}<div class="sectionTitle">Вывески</div>${signBlocks}<div class="sectionTitle">Комментарий</div><div>${calc.comment||'—'}</div><div class="actions" style="margin-top:12px"><button class="btn-danger cancelCalc" data-id="${calc.id}" type="button">Отменить заказ</button></div></div>`;
  document.querySelectorAll('.setStatus').forEach(btn=>btn.addEventListener('click',()=>{const c=state.archive.find(x=>x.id===Number(btn.dataset.id)); if(!c) return; c.status=btn.dataset.status; saveState(); renderArchive(); renderWork(c.id);}));
  $('workDetail').querySelector('.cancelCalc').addEventListener('click',()=>cancelCalc(calc.id));
}
function advanceWorkStatus(id){const calc=state.archive.find(x=>x.id===id); if(!calc) return; const i=WORK_STATUSES.indexOf(calc.status); calc.status=WORK_STATUSES[Math.min(i+1,WORK_STATUSES.length-1)]; saveState(); renderArchive(); renderWork(id);}
function moveCalcToWork(id){const calc=state.archive.find(x=>x.id===id); if(!calc) return; if(!calc.deducted){const lacks=calcShortages(calc); if(lacks.length){const msg=lacks.map(x=>`• ${x.name}: не хватает ${fmt(x.lack)} ${x.unit}`).join('\n'); if(!confirm(`Не хватает материалов:\n\n${msg}\n\nНажми OK, чтобы списать всё равно.`)) return;} deductFromWarehouse(calc); calc.deducted=true;} calc.status='Принят в работу'; saveState(); renderArchive(); renderWork(id); renderWarehouse();}
function cancelCalc(id){const calc=state.archive.find(x=>x.id===id); if(!calc) return; if(calc.deducted){returnToWarehouse(calc); calc.deducted=false;} calc.status='Отменено'; saveState(); renderArchive(id); renderWork(); renderWarehouse(); if($('workDetail')) $('workDetail').innerHTML='Заказ отменён. Комплектующие возвращены на склад.';}

function getWarehouseDraft(){
  const draft=deepClone(state.warehouse);
  document.querySelectorAll('[data-path]').forEach(inp=>{const p=inp.dataset.path.split('|'); const value=numVal(inp.value); if(p[0]==='acrylic') draft.acrylic[p[1]]=value; else draft[p[0]][p[1]][p[2]]=value;});
  return draft;
}
function saveWarehouseEdits(){state.warehouse=getWarehouseDraft(); saveState(); renderWarehouse(); alert('Склад сохранён');}
function reloadWarehouse(){syncFromStorage(); alert('Склад обновлён');}
const badgeFor=item=>item.qty<item.min?'<span class="badge bad">Ниже минимума</span>':item.qty<=item.min*1.2?'<span class="badge warn">Близко к минимуму</span>':'<span class="badge ok">ОК</span>';
const approxRect=(area,baseW=205)=>`${Math.max(0,Math.round(baseW))} × ${Math.max(0,Math.round(area/baseW))} см`;
function lowItems(){const out=[]; Object.entries(state.warehouse.neon).forEach(([name,it])=>{if(it.qty<it.min) out.push(`${name}: осталось ${fmt(it.qty)} м`);}); const a=state.warehouse.acrylic; if(a.qty<a.min) out.push(`Акрил: осталось ${fmt(a.qty)} см²`); Object.entries(state.warehouse.ps).forEach(([name,it])=>{if(it.qty<it.min) out.push(`${name}: осталось ${fmt(it.qty)} шт`);}); Object.entries(state.warehouse.wires).forEach(([name,it])=>{if(it.qty<it.min) out.push(`${name}: осталось ${fmt(it.qty)} ${name.includes('220W')?'шт':'м'}`);}); Object.entries(state.warehouse.mounts).forEach(([name,it])=>{if(it.qty<it.min) out.push(`${name}: осталось ${fmt(it.qty)} шт`);}); return out;}
function populateReceiptItems(){const opts=[]; Object.keys(state.warehouse.neon).forEach(k=>opts.push({path:`neon|${k}`,label:`Неон — ${k}`})); opts.push({path:`acrylic|Акрил`,label:`Акрил`}); Object.keys(state.warehouse.ps).forEach(k=>opts.push({path:`ps|${k}`,label:`БП — ${k}`})); Object.keys(state.warehouse.wires).forEach(k=>opts.push({path:`wires|${k}`,label:`Провод — ${k}`})); Object.keys(state.warehouse.mounts).forEach(k=>opts.push({path:`mounts|${k}`,label:`Крепление — ${k}`})); $('receiptItem').innerHTML=opts.map(o=>`<option value="${o.path}">${o.label}</option>`).join('');}
function renderWarehouse(){
  $('neonItems').innerHTML=Object.entries(state.warehouse.neon).map(([name,item])=>`<div class="card"><div class="rowSimple"><div><div class="name"><span class="dot" style="background:${COLOR_HEX[name]||'#fff'}"></span>${name}</div><div class="small">Единица: м</div></div><div><label>Остаток</label><input data-path="neon|${name}|qty" type="number" step="0.1" value="${item.qty}"></div><div><label>Мин. остаток</label><input data-path="neon|${name}|min" type="number" step="0.1" value="${item.min}"></div><div class="right">${badgeFor(item)}</div></div></div>`).join('');
  const a=state.warehouse.acrylic; $('acrylicItems').innerHTML=`<div class="card"><div class="row"><div><div class="name">Акрил (лист 205×305 см)</div><div class="small">Остаток: ${fmt(a.qty)} см² · примерно осталось ${approxRect(a.qty,a.baseW)}</div></div><div><label>Остаток</label><input data-path="acrylic|qty" type="number" step="1" value="${a.qty}"></div><div><label>Мин. остаток</label><input data-path="acrylic|min" type="number" step="1" value="${a.min}"></div><div><label>Закуп. цена</label><input data-path="acrylic|price" type="number" step="0.01" value="${a.price||0}"></div><div class="right">${badgeFor(a)}</div></div></div>`;
  $('psItems').innerHTML=Object.entries(state.warehouse.ps).map(([name,item])=>`<div class="card"><div class="rowSimple"><div><div class="name">${name}</div><div class="small">Единица: шт</div></div><div><label>Остаток</label><input data-path="ps|${name}|qty" type="number" step="1" value="${item.qty}"></div><div><label>Мин. остаток</label><input data-path="ps|${name}|min" type="number" step="1" value="${item.min}"></div><div class="right">${badgeFor(item)}</div></div></div>`).join('');
  $('wireItems').innerHTML=Object.entries(state.warehouse.wires).map(([name,item])=>`<div class="card"><div class="row"><div><div class="name">${name}</div><div class="small">Единица: ${name.includes('220W')?'шт':'м'}</div></div><div><label>Остаток</label><input data-path="wires|${name}|qty" type="number" step="0.1" value="${item.qty}"></div><div><label>Мин. остаток</label><input data-path="wires|${name}|min" type="number" step="0.1" value="${item.min}"></div><div><label>Закуп. цена</label><input data-path="wires|${name}|price" type="number" step="0.01" value="${item.price||0}"></div><div class="right">${badgeFor(item)}</div></div></div>`).join('');
  $('mountItems').innerHTML=Object.entries(state.warehouse.mounts).map(([name,item])=>`<div class="card"><div class="row"><div><div class="name">${name}</div><div class="small">Единица: шт</div></div><div><label>Остаток</label><input data-path="mounts|${name}|qty" type="number" step="1" value="${item.qty}"></div><div><label>Мин. остаток</label><input data-path="mounts|${name}|min" type="number" step="1" value="${item.min}"></div><div><label>Закуп. цена</label><input data-path="mounts|${name}|price" type="number" step="0.01" value="${item.price||0}"></div><div class="right">${badgeFor(item)}</div></div></div>`).join('');
  const lows=lowItems(); $('lowCount').textContent=lows.length; $('itemCount').textContent=COLORS.length+1+Object.keys(state.warehouse.ps).length+Object.keys(state.warehouse.wires).length+Object.keys(state.warehouse.mounts).length; $('lowList').innerHTML=lows.length?lows.map(x=>`<div class="card"><span class="badge bad">⚠</span> ${x}</div>`).join(''):`<div class="card"><span class="badge ok">Всё в норме</span></div>`; populateReceiptItems();
}

$('calcBtn').addEventListener('click',renderCalc);
$('shareBtn').addEventListener('click',async()=>{renderCalc(); const text=$('estimateText').value; if(navigator.share){try{await navigator.share({title:'OnNeon — смета',text})}catch(e){}} else {try{await navigator.clipboard.writeText(text); alert('Смета скопирована')}catch(e){}}});
$('copyBtn').addEventListener('click',async()=>{renderCalc(); try{await navigator.clipboard.writeText($('estimateText').value); alert('Смета скопирована')}catch(e){}});
$('saveCalcBtn').addEventListener('click',()=>{const calc=renderCalc(); state.archive.unshift(deepClone(calc)); saveState(); renderArchive(); renderWork(); alert('Расчёт сохранён в архив');});
$('addSignBtn').addEventListener('click',()=>{addSignCard(makeEmptySign(document.querySelectorAll('.signCard').length+1)); renumberSigns(); saveDraft(); renderCalc();});
$('resetCalcBtn').addEventListener('click',()=>{if(!confirm('Сбросить текущий расчёт?')) return; clearDraft(); applyDraft({signs:[makeEmptySign(1)]}); renderCalc();});

$('warehouseSaveBtn').addEventListener('click',saveWarehouseEdits);
$('warehouseReloadBtn').addEventListener('click',reloadWarehouse);
$('receiptSave').addEventListener('click',()=>{
  const path=$('receiptItem').value.split('|'), qty=numVal($('receiptQty').value), price=numVal($('receiptPrice').value); if(!qty) return alert('Введите количество');
  state.warehouse=getWarehouseDraft();
  if(path[0]==='acrylic'){state.warehouse.acrylic.qty+=qty; if(price) state.warehouse.acrylic.price=price;}
  else if(path[0]==='neon'){state.warehouse.neon[path[1]].qty+=qty;}
  else if(path[0]==='ps'){state.warehouse.ps[path[1]].qty+=qty;}
  else if(path[0]==='wires'){state.warehouse.wires[path[1]].qty+=qty; if(price) state.warehouse.wires[path[1]].price=price;}
  else if(path[0]==='mounts'){state.warehouse.mounts[path[1]].qty+=qty; if(price) state.warehouse.mounts[path[1]].price=price;}
  $('receiptQty').value=''; $('receiptPrice').value=''; saveState(); renderWarehouse(); alert('Поступление сохранено');
});

document.querySelectorAll('.tab').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); ['calc','archive','work','warehouse'].forEach(name=>$('tab-'+name).classList.toggle('hidden',name!==btn.dataset.tab));}));

loadDraft();
bindGlobalDraftInputs();
renderCalc();
renderArchive();
renderWork();
renderWarehouse();

if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));}
