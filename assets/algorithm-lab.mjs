import {runAlgorithm} from './cycle-core.mjs';
const algorithmNames={floyd:'Флойд',brent:'Брент',hash:'Хеширование'};
document.querySelectorAll('[data-algorithm-lab]').forEach(box=>{
 const method=box.dataset.algorithmLab,form=box.querySelector('form'),mode=form.elements.mode;
 const output=box.querySelector('[data-lab-output]'),save=box.querySelector('[data-lab-save]');let last=null;
 function layout(){const finite=mode.value==='finite';box.querySelector('[data-cycle-inputs]').hidden=finite;box.querySelector('[data-length-input]').hidden=!finite;form.elements.mu.disabled=finite;form.elements.lambda.disabled=finite;form.elements.namedItem('length').disabled=!finite;}
 function run(event){event?.preventDefault();if(!form.reportValidity())return;
  try{const finite=mode.value==='finite',params={mu:finite?0:Number(form.elements.mu.value),lambda:finite?1:Number(form.elements.lambda.value),length:finite?Number(form.elements.namedItem('length').value):null};
   const result=runAlgorithm(method,params);last={algorithm:method,input:params,result};save.disabled=false;
   output.replaceChildren();const heading=document.createElement('strong');heading.className='lab-verdict';heading.textContent=result.status==='cycle'?'Цикл найден':result.status==='terminated'?'Цепочка завершилась без цикла':'Достигнут лимит переходов';output.append(heading);
   const input=document.createElement('p');input.textContent=finite?`Вычислено для конечной цепочки из ${params.length} состояний.`:`Вычислено для хвоста μ = ${params.mu} и цикла λ = ${params.lambda}.`;output.append(input);
   const dl=document.createElement('dl');dl.className='lab-metrics';
   for(const [label,value] of [['Начало цикла μ',result.mu??'—'],['Длина цикла λ',result.lam??'—'],['Первое состояние цикла',result.entry??'—'],['Вызовы перехода',result.calls],['Сравнения состояний',result.comparisons??'Не считаются'],['Память',method==='hash'?`${result.stored_states} состояний`:'Постоянное число указателей']]){const pair=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;pair.append(dt,dd);dl.append(pair);}output.append(dl);
   const total=finite?params.length:params.mu+params.lambda,seq=[];for(let i=0;i<Math.min(total,16);i++)seq.push(String(i));
   const sequence=document.createElement('p');sequence.className='lab-sequence';sequence.textContent='Переходы последовательности: '+(total===0?'пустая цепочка':seq.join(' → ')+(total>16?' → …':finite?' → завершение':` → ${params.mu} (повтор)`));output.append(sequence);
   const explanation=document.createElement('p');explanation.className='note';explanation.textContent=result.status!=='cycle'?'Возвращено завершение последовательности: значений μ и λ нет.':method==='floyd'?'Медленный и быстрый указатели встретились. Затем алгоритм отдельно определил вход в цикл и его длину.':method==='brent'?'Опорное состояние меняется на границах блоков 1, 2, 4, 8… После обнаружения повтора алгоритм восстановил начало цикла.':'Таблица хранит номер первого появления состояния. Номер повторившегося состояния даёт μ, а разность номеров — λ.';output.append(explanation);
   const details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');summary.textContent='Данные последнего расчёта · JSON';pre.textContent=JSON.stringify(last,null,2);details.append(summary,pre);output.append(details);const edit=document.createElement('button');edit.type='button';edit.className='secondary';edit.textContent='Изменить параметры и запустить снова';edit.onclick=()=>{form.scrollIntoView({behavior:'smooth',block:'center'});form.elements.namedItem(form.elements.mode.value==='finite'?'length':'mu').focus();};output.append(edit);
  }catch(error){last=null;save.disabled=true;output.textContent=error.message;}
 }
 mode.addEventListener('change',layout);form.addEventListener('submit',run);
 box.querySelector('[data-lab-preset]').addEventListener('click',()=>{mode.value='cycle';form.elements.mu.value=3;form.elements.lambda.value=4;layout();run();});
 save.addEventListener('click',()=>{if(!last)return;const url=URL.createObjectURL(new Blob([JSON.stringify(last,null,2)],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='Результат — '+algorithmNames[method]+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);});
 layout();run();
});
