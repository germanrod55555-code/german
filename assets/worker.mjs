import {compare} from './cycle-core.mjs';
import {inputRows,predictBatch} from './churn-core.mjs';
let model;
self.onmessage=async({data})=>{try{let value;if(data.type==='compare')value=compare(data.params);else if(data.type==='predict'){
  model??=await fetch('./model.json').then(r=>{if(!r.ok)throw Error('Не удалось загрузить модель.');return r.json();});const rows=inputRows(data.text,model.features);value={probabilities:predictBatch(model,rows),missing:rows.reduce((s,r)=>s+r.filter(v=>v.trim()==='').length,0)};
}else throw Error('Неизвестная команда.');self.postMessage({id:data.id,value});}catch(e){self.postMessage({id:data.id,error:e.message});}};
