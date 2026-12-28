const number=(v,n,min,max,e)=>{const x=Number(v);if(v===null||v===undefined||String(v).trim()===''||!Number.isFinite(x)||x<min||x>max){e[n]=`Enter a value from ${min} to ${max}.`;return 0;}return x;};
const money=v=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(v);
const requirePositive=(values,errors)=>{for(const [name,value] of values)if(value<=0)errors[name]='Enter a value greater than 0.';};
export function calculateCost(kind,input){const errors={};const a=number(input.a,'a',0,10000000,errors),b=number(input.b,'b',0,10000000,errors),c=number(input.c,'c',0,10000000,errors),d=number(input.d,'d',0,10000000,errors),e=number(input.e,'e',0,10000000,errors),f=kind==='reserve'?number(input.f,'f',0,100,errors):0;
if(kind==='nascloud')requirePositive([['a',a],['b',b],['d',d]],errors);
else if(kind==='dasnas'){requirePositive([['a',a],['b',b],['c',c],['d',d]],errors);if(!errors.d&&(d<1||!Number.isInteger(d)))errors.d='Enter a whole number of copies, 1 or more.';}
else if(kind==='drive'){
  requirePositive([['a',a],['b',b],['c',c]],errors);
  if(!errors.c&&!Number.isInteger(c))errors.c='Enter a whole number of drives.';
  if(!errors.c&&!errors.d&&d>=c)errors.d='Protection/spare drive equivalents must be less than the drive count.';
}
else if(kind==='electricity'){requirePositive([['d',d],['e',e]],errors);if(a<=0&&b<=0){errors.a='Enter an active or idle watt measurement greater than 0.';errors.b='Enter an active or idle watt measurement greater than 0.';}if(c>24)errors.c='Enter active hours from 0 to 24.';}
else if(kind==='reserve')requirePositive([['a',a],['b',b],['d',d],['f',f]],errors);
else if(kind==='ups'){requirePositive([['a',a],['c',c],['d',d],['e',e]],errors);if(c<.1||c>1)errors.c='Enter power factor from 0.1 to 1.';if(e<1||e>100)errors.e='Enter efficiency from 1 to 100.';}
else if(a+b+c+d<=0)errors.a='Enter at least one initial system cost greater than 0.';
if(Object.keys(errors).length)return{errors};let title,summary,metrics,rows,note;
if(kind==='nascloud'){const nas5=a+b+c*5,cloud5=d*60+e;title=nas5<=cloud5?'NAS is lower in entered five-year cost':'Cloud is lower in entered five-year cost';summary=`Your totals: ${money(nas5)} NAS and ${money(cloud5)} cloud over five years.`;metrics=[['NAS five-year',money(nas5)],['Cloud five-year',money(cloud5)],['Difference',money(Math.abs(nas5-cloud5))]];rows=[['Owned system',money(a+b),'Initial hardware and protection'],['Operating allowance',money(c*5),'Five-year electricity and replacement'],['Cloud path',money(cloud5),'Subscription plus entered egress']];note='Cost alone does not decide privacy, recovery speed, maintenance responsibility, or backup topology.';
}else if(kind==='dasnas'){const das=a+b*d,nas=c+b*(d-1)+e;title=das<=nas?'DAS is lower in entered initial cost':'NAS is lower in entered initial cost';summary=`Equivalent protected configurations total ${money(das)} for DAS and ${money(nas)} for NAS.`;metrics=[['DAS total',money(das)],['NAS total',money(nas)],['Difference',money(Math.abs(das-nas))]];rows=[['DAS base',money(a),'Enclosure and connection'],['DAS storage',money(b*d),`${d} complete copies`],['NAS system and network',money(c+e),'Holds the primary copy'],['NAS backup copies',money(b*(d-1)),`${d-1} more at the same per-copy cost`]];note='Compare equal capacity and independent backup protection; DAS and NAS solve different sharing needs.';
}else if(kind==='drive'){
  const raw=b*c,usable=b*(c-d),total=a*c*(1+e/100),perTb=total/usable;
  if(usable<=0||!Number.isFinite(usable)||perTb<=0||!Number.isFinite(perTb))return{errors:{b:'Use price and capacity values that produce a finite positive usable capacity and cost per TB.'}};
  const capacity=value=>value>0&&value<.1?String(Number(value.toPrecision(3))):value.toFixed(1);
  title=`${money(perTb)} per usable TB`;
  summary=`${c} drives provide ${capacity(usable)} TB after setting aside the capacity of ${d} drive${d===1?'':'s'} for protection or spares.`;
  metrics=[['Raw capacity',`${capacity(raw)} TB`],['Usable capacity',`${capacity(usable)} TB`],['Drive budget with reserve',money(total)]];
  rows=[['Drive price',money(a),`${b} TB each`],['Protection overhead',`${capacity(d*b)} TB`,'Not usable data capacity'],['Comparison reserve',`${e}%`,money(a*c*e/100)],['Usable cost',money(perTb),'Compare like-for-like layouts']];
  note='This is generic same-size-drive math; confirm the exact layout and binary displayed capacity.';
}else if(kind==='electricity'){const avg=(a*c+b*(24-c))/24,annualKwh=avg*24*365/1000,annual=annualKwh*d,total=annual*e;title=`About ${money(annual)} per year`;summary=`Average load ${avg.toFixed(1)} W uses about ${annualKwh.toFixed(0)} kWh annually at the entered rate.`;metrics=[['Average load',`${avg.toFixed(1)} W`],['Annual energy',`${annualKwh.toFixed(0)} kWh`],['Plan total',money(total)]];rows=[['Active profile',`${a} W × ${c} h/day`,'Entered assumption'],['Idle profile',`${b} W × ${24-c} h/day`,'Entered assumption'],['Planning horizon',`${e} years`,money(total)]];note='Use measured watts when available; utility tariffs, taxes, and rate changes vary.';
}else if(kind==='reserve'){const replacements=Math.ceil(a*d/f-1e-9),future=b*Math.pow(1+c/100,d),target=replacements*future*(1+e/100);title=`Reserve ${money(target/d)} per year`;summary=`Replacing ${a} drives every ${f} years means ${replacements} purchase(s) over ${d} years, plus ${e}% contingency.`;metrics=[['Total reserve',money(target)],['Monthly reserve',money(target/d/12)],['Future drive price',money(future)]];rows=[['Installed drives',a,'Does not predict failures'],['Scheduled replacements',replacements,`${a} drives × ${d} years ÷ ${f}-year replacement age`],['Contingency',`${e}%`,'Unexpected timing or shipping']];note='This reserve is a budgeting policy, not a drive-failure forecast.';
}else if(kind==='ups'){const watts=a*(1+b/100),va=watts/c,energy=watts*(d/60)/(e/100);if(!Number.isFinite(energy)||energy<=0)return{errors:{d:'Use load and runtime values that produce a finite positive energy estimate.'}};title=`Specify at least ${Math.ceil(va/50)*50} VA and ${Math.ceil(watts/25)*25} W`;summary=`Approximate battery energy for ${d} minutes is ${energy.toFixed(0)} Wh before vendor-curve validation.`;metrics=[['Headroom load',`${watts.toFixed(0)} W`],['VA floor',`${va.toFixed(0)} VA`],['Energy estimate',`${energy.toFixed(0)} Wh`]];rows=[['Connected load',`${a} W`,`${b}% startup/headroom`],['Power factor',c,'VA conversion assumption'],['Runtime target',`${d} minutes`,`${e}% efficiency`]];note='UPS runtime is approximate. Confirm the chosen unit against the manufacturer load/runtime curve and configure safe shutdown.';
}else{const initial=a+b+c+d,annual=e,total3=initial+annual*3,total5=initial+annual*5;title=`Target initial budget: ${money(initial)}`;summary=`The entered system reaches ${money(total5)} over five years before taxes or contingency not entered.`;metrics=[['Initial system',money(initial)],['Three-year total',money(total3)],['Five-year total',money(total5)]];rows=[['Primary storage',money(a),'NAS or DAS'],['Drives and backup',money(b+c),'Include independent copies'],['Network and UPS',money(d),'Supporting infrastructure'],['Annual services/power',money(annual),'Recurring allowance']];note='Use personal current prices and verify compatibility; no embedded catalog or live price feed is used.';}return{errors,result:{title,summary,metrics,rows,note}};}
function render(r){document.querySelector('[data-result-title]').textContent=r.title;document.querySelector('[data-result-summary]').textContent=r.summary;document.querySelector('[data-result-metrics]').innerHTML=r.metrics.map(x=>`<div class="metric"><span>${x[0]}</span><strong>${x[1]}</strong></div>`).join('');document.querySelector('[data-result-rows]').innerHTML=r.rows.map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td></tr>`).join('');document.querySelector('[data-result-note]').textContent=r.note;document.querySelector('[data-tool-results]').hidden=false;}
const configs={nascloud:[['a','NAS and enclosure price (USD)',900],['b','Drives, backup, and UPS (USD)',1800],['c','Annual power and replacement allowance (USD)',180],['d','Cloud subscription per month (USD)',45],['e','Five-year egress allowance (USD)',250]],dasnas:[['a','DAS enclosure price (USD)',300],['b','Drives for one complete copy (USD)',500],['c','NAS system with its drives (USD)',1400],['d','Total copies, including the primary',2],['e','Network upgrade (USD)',250]],drive:[['a','Price per drive (USD)',480],['b','Capacity per drive (TB)',12],['c','Drive count',4],['d','Protection/spare drive equivalents',1],['e','Comparison reserve (%)',10]],electricity:[['a','Active watts',75],['b','Idle watts',42],['c','Active hours per day',8],['d','Electricity rate per kWh (USD)',.18],['e','Planning years',5]],reserve:[['a','Installed drive count',4],['b','Current replacement price (USD)',480],['c','Annual price change (%)',2],['d','Planning years',10],['f','Replace each drive after (years)',5],['e','Contingency (%)',20]],ups:[['a','Connected device watts',120],['b','Startup and headroom (%)',30],['c','Power factor',.7],['d','Desired runtime (minutes)',15],['e','UPS efficiency (%)',80]],budget:[['a','Primary storage system (USD)',900],['b','Drives (USD)',1900],['c','Backup targets (USD)',700],['d','Network and UPS (USD)',450],['e','Annual services and power (USD)',240]]};
const shell=typeof document==='undefined'?null:document.querySelector('[data-cost-shell]');if(shell){const kind=shell.dataset.tool;const fields=configs[kind].map(([name,label,value])=>`<div class="field"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="number" value="${value}" step="any"><p class="error" data-error="${name}"></p></div>`).join('');shell.innerHTML=`<div class="tool-layout"><form class="form-card" data-cost-form data-tool="${kind}"><h2>Planning assumptions</h2><p class="form-intro">Use your own current prices, rates, measurements, and planning horizon.</p><div class="field-grid">${fields}</div><div class="button-row form-actions"><button class="button">Calculate plan</button><button class="button ghost" type="button" data-reset-tool>Start over</button></div></form><div class="results" data-tool-results hidden><section class="result-card primary"><p class="result-kicker">Decision summary</p><h2 data-result-title></h2><p data-result-summary></p><div class="metric-grid" data-result-metrics></div></section><section class="result-card"><div class="table-wrap"><table><tbody data-result-rows></tbody></table></div><p data-result-note></p></section><div class="button-row no-print"><button class="button" type="button" data-copy-results>Copy results</button><button class="button secondary" type="button" data-print-results>Print results</button></div></div></div>`;}
const form=typeof document==='undefined'?null:document.querySelector('[data-cost-form]');
if(form){
  const results=document.querySelector('[data-tool-results]');
  let calculated=false;
  const clearErrors=()=>{
    form.querySelectorAll('[data-error]').forEach(node=>{node.textContent='';});
    form.querySelectorAll('[aria-invalid]').forEach(node=>node.removeAttribute('aria-invalid'));
  };
  form.querySelectorAll('[data-error]').forEach(node=>{
    node.id=`cost-error-${node.dataset.error}`;
    node.setAttribute('aria-live','polite');
    form.elements.namedItem(node.dataset.error)?.setAttribute('aria-describedby',node.id);
  });
  const recalculate=()=>{
    const output=calculateCost(form.dataset.tool,Object.fromEntries(new FormData(form)));
    clearErrors();
    if(Object.keys(output.errors).length){
      results.hidden=true;
      Object.entries(output.errors).forEach(([name,message])=>{
        const node=form.querySelector(`[data-error="${name}"]`);
        if(node)node.textContent=message;
        form.elements.namedItem(name)?.setAttribute('aria-invalid','true');
      });
      return;
    }
    render(output.result);
  };
  form.addEventListener('submit',event=>{event.preventDefault();calculated=true;recalculate();});
  for(const event of ['input','change'])form.addEventListener(event,()=>{if(calculated)recalculate();});
  document.querySelector('[data-reset-tool]')?.addEventListener('click',()=>{
    form.reset();calculated=false;results.hidden=true;clearErrors();
  });
  const inputSummary=()=>[...form.querySelectorAll('.field')].map(field=>
    `${field.querySelector('label').textContent.trim()}: ${field.querySelector('input').value}`
  ).join('; ');
  const printContext=document.createElement('section');
  printContext.className='result-card';printContext.dataset.costPrintContext='';printContext.hidden=true;results.prepend(printContext);
  window.addEventListener('beforeprint',()=>{
    if(results.hidden)return;
    printContext.replaceChildren();
    for(const [tag,text] of [['h2',document.querySelector('h1').textContent],['p',inputSummary()],['p',location.href]]){
      const node=document.createElement(tag);node.textContent=text;printContext.append(node);
    }
    printContext.hidden=false;
  });
  window.addEventListener('afterprint',()=>{printContext.hidden=true;});
  const copyStatus=document.createElement('p');copyStatus.className='no-print';copyStatus.setAttribute('role','status');results.append(copyStatus);
  for(const event of ['input','change'])form.addEventListener(event,()=>{copyStatus.textContent='';});
  document.querySelector('[data-reset-tool]')?.addEventListener('click',()=>{copyStatus.textContent='';});
  document.querySelector('[data-copy-results]')?.addEventListener('click',async()=>{
    if(results.hidden)return;
    const output=[...results.querySelectorAll('.result-card')].filter(node=>!node.hidden).map(node=>node.innerText).join('\n');
    try{
      await navigator.clipboard.writeText(`${document.title}\nInputs: ${inputSummary()}\n${output}\n${location.href}`);
      copyStatus.textContent='Results copied.';
    }catch{copyStatus.textContent='Copy was unavailable; select the results to copy.';}
  });
  document.querySelector('[data-print-results]')?.addEventListener('click',()=>{if(!results.hidden)print();});
}
