export function predictRow(model,row){
  if(row.length!==model.features.length)throw Error('Ожидается девять признаков.');
  const values=row.map((v,i)=>{if(v===null||v===undefined||String(v).trim()==='')return null;
    const s=String(v).trim();if(!/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s))throw Error(`Некорректное число в столбце «${model.features[i]}».`);
    const n=Number(s);if(!Number.isFinite(n)||n<0)throw Error(`Нужно конечное неотрицательное число: «${model.features[i]}».`);return n;});
  const x=values.slice(0,7).map((v,i)=>((v??model.numeric_medians[i])-model.numeric_means[i])/model.numeric_scales[i]);
  for(let j=0;j<2;j++){const v=values[7+j]??model.category_defaults[j];for(const c of model.categories[j])x.push(v===c?1:0);}
  let score=model.baseline;
  for(const tree of model.trees){let i=0;while(!tree[i][6]){const n=tree[i],v=x[n[1]];i=Number.isNaN(v)?(n[3]?n[4]:n[5]):(v<=n[2]?n[4]:n[5]);}score+=tree[i][0];}
  return score>=0?1/(1+Math.exp(-score)):Math.exp(score)/(1+Math.exp(score));
}
export function parseCSV(text){
  text=text.replace(/^\uFEFF/,'');let rows=[],row=[],cell='',quoted=false,closed=false;
  const push=()=>{row.push(cell);cell='';closed=false;};
  for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
    if(c==='"'){if(cell||closed)throw Error('Некорректные кавычки в CSV.');quoted=true;}
    else if(c===',')push();else if(c==='\n'||c==='\r'){push();rows.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++;}
    else{if(closed)throw Error('После закрывающей кавычки ожидается разделитель.');cell+=c;}}
  if(quoted)throw Error('Незакрытые кавычки в CSV.');if(cell||closed||row.length){push();rows.push(row);}return rows.filter(r=>r.some(c=>c.trim()!==''));
}
export function inputRows(text,features,maxRows=10000){
  const rows=parseCSV(text);if(!rows.length)throw Error('Файл пуст.');
  const header=rows.shift().map(s=>s.trim().replace(/\s+/g,' '));
  if(new Set(header).size!==header.length)throw Error('Названия столбцов повторяются.');
  const missing=features.filter(f=>!header.includes(f));if(missing.length)throw Error('Нет обязательных столбцов: '+missing.join(', '));
  if(rows.length===0)throw Error('В файле нет записей для прогноза.');if(rows.length>maxRows)throw Error(`В браузере допускается не более ${maxRows.toLocaleString('ru-RU')} записей. Для больших файлов используйте локальную программу.`);
  const indexes=features.map(f=>header.indexOf(f));
  return rows.map((r,i)=>{if(r.length!==header.length)throw Error(`Запись ${i+1}: число полей не совпадает с заголовком.`);return indexes.map(j=>r[j]);});
}
export function predictBatch(model,rows){return rows.map((r,i)=>{try{return predictRow(model,r);}catch(e){throw Error(`Запись ${i+1}: ${e.message}`);}});}
export function resultsCSV(probabilities,threshold){return '\uFEFFrow_id,probability,risk_flag\r\n'+probabilities.map((p,i)=>`${i},${p},${Number(p>=threshold)}`).join('\r\n')+'\r\n';}
