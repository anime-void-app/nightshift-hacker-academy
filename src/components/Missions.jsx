import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronRight, Zap } from 'lucide-react';
import { missions } from '../data/index.js';

function Missions({passed,onPass}){
  const [active,setActive]=useState('m1'),[answer,setAnswer]=useState({}),[checked,setChecked]=useState({});
  const m=missions.find(x=>x.id===active);
  return <><div className="page-intro"><div><small>FIELD OPERATIONS / TRAINING</small><h1>Миссии<span>.</span></h1><p>Короткие испытания проверяют не память, а понимание принципов.</p></div><div className="counter"><b>{String(passed.length).padStart(2,'0')}<i>/06</i></b><small>ВЫПОЛНЕНО</small></div></div><div className="missions-layout"><div className="mission-list">{missions.map(x=>{const Icon=x.icon;return <button key={x.id} onClick={()=>setActive(x.id)} className={'mission-pick '+(active===x.id?'active ':'')+(passed.includes(x.id)?'done':'')}><span><Icon size={18}/></span><section><small>{x.code} / {x.type}</small><b>{x.title}</b><em>{x.xp} XP</em></section>{passed.includes(x.id)?<CheckCircle2 size={17}/>:<ChevronRight size={17}/>}</button>})}</div><div className="challenge"><div className="challenge-top"><small>{m.code} / ACTIVE CHALLENGE</small><b><Zap size={13}/> +{m.xp} XP</b></div><h2>{m.title}</h2><div className="question"><small>ВОПРОС / 01</small><b>{m.q}</b></div><div className="options">{m.opts.map((o,i)=><button key={o} disabled={passed.includes(m.id)||checked[m.id]} className={(answer[m.id]===o?'chosen ':'')+(checked[m.id]&&o===m.a?'correct ':'')+(checked[m.id]&&answer[m.id]===o&&o!==m.a?'wrong':'')} onClick={()=>setAnswer(p=>({...p,[m.id]:o}))}><i>{String.fromCharCode(65+i)}</i>{o}</button>)}</div>{passed.includes(m.id)?<div className="feedback success"><CheckCircle2 size={18}/><p><b>Миссия выполнена</b><small>{m.why}</small></p></div>:checked[m.id]?<div className="feedback"><p><b>Пока не получилось</b><small>{m.why}</small><button onClick={()=>{setChecked(p=>({...p,[m.id]:false}));setAnswer(p=>({...p,[m.id]:''}))}}>Попробовать ещё раз</button></p></div>:<button className="primary check-answer" disabled={!answer[m.id]} onClick={()=>{setChecked(p=>({...p,[m.id]:true}));if(answer[m.id]===m.a)onPass(m.id)}}>Проверить ответ <ArrowRight size={15}/></button>}</div></div></>;
}


export default Missions;
