// Браузерная реализация алгоритмов исходного проекта. Счётчики совпадают с Python.
export class HashTable {
  constructor(capacity=16) { this.capacity=capacity;this.size=0;this.buckets=Array(capacity).fill(null); }
  code(key) { if(typeof key==='number')return key|0;let h=2166136261;for(const c of key){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h; }
  remember(key,index) {
    const code=this.code(key);let slot=code&(this.capacity-1);
    for(let n=this.buckets[slot];n;n=n.next)if(n.code===code&&n.key===key)return n.index;
    if((this.size+1)*4>this.capacity*3){const old=this.buckets;this.capacity*=2;this.buckets=Array(this.capacity).fill(null);for(let n of old)while(n){const next=n.next;const s=n.code&(this.capacity-1);n.next=this.buckets[s];this.buckets[s]=n;n=next;}slot=code&(this.capacity-1);}
    this.buckets[slot]={key,index,code,next:this.buckets[slot]};this.size++;return null;
  }
}
const BUDGET=Symbol('budget');
class Runner{
  constructor(next,limit){this.next=next;this.limit=limit;this.calls=0;this.comparisons=0;}
  step(s){if(s===null)return null;if(this.calls>=this.limit)throw BUDGET;this.calls++;return this.next(s);}
  equal(a,b){this.comparisons++;return a===b;}
  result(status,mu=null,lam=null,entry=null){return{status,mu,lam,entry,calls:this.calls,comparisons:this.comparisons,stored_states:0};}
}
function floyd(start,next,limit){
  const r=new Runner(next,limit);if(start===null)return r.result('terminated');
  try{let slow=r.step(start),fast=r.step(r.step(start));while(slow!==null&&fast!==null){if(r.equal(slow,fast))break;slow=r.step(slow);fast=r.step(r.step(fast));}if(slow===null||fast===null)return r.result('terminated');
    let mu=0;slow=start;while(!r.equal(slow,fast)){slow=r.step(slow);fast=r.step(fast);mu++;}const entry=slow;let lam=1;fast=r.step(entry);while(!r.equal(entry,fast)){fast=r.step(fast);lam++;}return r.result('cycle',mu,lam,entry);
  }catch(e){if(e===BUDGET)return r.result('limit');throw e;}
}
function brent(start,next,limit){
  const r=new Runner(next,limit);if(start===null)return r.result('terminated');
  try{let power=1,lam=1,anchor=start,current=r.step(start);while(current!==null){if(r.equal(anchor,current))break;if(power===lam){anchor=current;power*=2;lam=0;}current=r.step(current);lam++;}if(current===null)return r.result('terminated');
    let slow=start,fast=start;for(let i=0;i<lam;i++)fast=r.step(fast);let mu=0;while(!r.equal(slow,fast)){slow=r.step(slow);fast=r.step(fast);mu++;}return r.result('cycle',mu,lam,slow);
  }catch(e){if(e===BUDGET)return r.result('limit');throw e;}
}
function hashing(start,next,limit,useMap=false){
  const r=new Runner(next,limit),table=useMap?new Map():new HashTable();let current=start,index=0;
  const result=(status,mu=null,lam=null,entry=null)=>({status,mu,lam,entry,calls:r.calls,comparisons:null,stored_states:table.size});
  try{while(current!==null){let first;if(useMap){first=table.has(current)?table.get(current):null;if(first===null)table.set(current,index);}else first=table.remember(current,index);
      if(first!==null)return result('cycle',first,index-first,current);current=r.step(current);index++;}return result('terminated');
  }catch(e){if(e===BUDGET)return result('limit');throw e;}
}
export function compare({mu=3,lambda:lam=4,length=null,limit=2000000}={}){
  for(const [v,min,max]of[[mu,0,100000],[lam,1,100000],[limit,0,2000000]])if(!Number.isInteger(v)||v<min||v>max)throw Error('Параметры должны быть целыми числами в указанном диапазоне.');
  if(length!==null&&(!Number.isInteger(length)||length<0||length>100000))throw Error('Длина цепочки: от 0 до 100 000.');
  const next=s=>length!==null?(s+1===length?null:s+1):(s+1===mu+lam?mu:s+1),start=length===0?null:0;
  return {floyd:floyd(start,next,limit),brent:brent(start,next,limit),hash:hashing(start,next,limit),dict:hashing(start,next,limit,true)};
}
export function runAgent(scenario='loop',maxActions=100,maxStates=10000){
  if(!['loop','success','retry'].includes(scenario))throw Error('Неизвестный сценарий.');
  if(!Number.isInteger(maxActions)||maxActions<0||!Number.isInteger(maxStates)||maxStates<1)throw Error('Некорректный лимит агента.');
  const make=(phase,data_ready=false,retries=0)=>({phase,data_ready,retries});
  const next=s=>{switch(s.phase){case'START':return make('FETCH');case'FETCH':if(scenario==='loop')return make('PLAN');if(scenario==='retry'&&s.retries<2)return make('FETCH',false,s.retries+1);return make('PLAN',true,s.retries);case'PLAN':return s.data_ready?make('VALIDATE',true,s.retries):make('FETCH');case'VALIDATE':return make('WRITE',true,s.retries);case'WRITE':return make('DONE',true,s.retries);case'DONE':return null;default:throw Error('Неизвестная фаза.');}};
  const seen=new HashTable(),trace=[];let state=make('START'),actions=0;
  while(state!==null){const first=seen.remember(JSON.stringify(state),actions);trace.push({step:actions,...state});if(first!==null)return{status:'cycle',actions,mu:first,lambda:actions-first,trace};if(seen.size>=maxStates||actions>=maxActions)return{status:'limit',actions,trace};state=next(state);actions++;}
  return{status:'terminated',actions,trace};
}

export function runAlgorithm(method,params={}){
 const {mu=3,lambda:lam=4,length=null,limit=2000000}=params;
 for(const [value,min,max] of [[mu,0,100000],[lam,1,100000],[limit,0,2000000]])if(!Number.isInteger(value)||value<min||value>max)throw Error('Параметры должны быть целыми числами в указанном диапазоне.');
 if(length!==null&&(!Number.isInteger(length)||length<0||length>100000))throw Error('Длина цепочки: от 0 до 100 000.');
 const next=s=>length!==null?(s+1===length?null:s+1):(s+1===mu+lam?mu:s+1),start=length===0?null:0;
 const methods={floyd,brent,hash:hashing};if(!Object.hasOwn(methods,method))throw Error('Неизвестный алгоритм.');
 return methods[method](start,next,limit);
}
