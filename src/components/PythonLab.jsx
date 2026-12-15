import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Code2, Play, RotateCcw, ShieldCheck, Terminal } from 'lucide-react';
import { pythonExamples, pythonChallenges } from '../data/index.js';
import { readString, writeString } from '../lib/storage.js';

function PythonLab({completed=[],onPass=()=>{}}){
  const [example,setExample]=useState('hello');
  const [challengeId,setChallengeId]=useState('py1');
  const [challengeFeedback,setChallengeFeedback]=useState('');
  const [code,setCode]=useState(()=>readString('nightshift-python-code-v1',pythonExamples[0].code));
  const [output,setOutput]=useState('Здесь появится результат выполнения программы.');
  const [status,setStatus]=useState('idle');
  const [busy,setBusy]=useState(false);
  const workerRef=useRef(null);
  const runIdRef=useRef(0);
  const timerRef=useRef(null);
  const challengeRef=useRef(null);
  const completedRef=useRef(completed);
  const onPassRef=useRef(onPass);
  const activeChallenge=pythonChallenges.find(x=>x.id===challengeId)||null;
  challengeRef.current=activeChallenge;
  completedRef.current=completed;
  onPassRef.current=onPass;

  useEffect(()=>{writeString('nightshift-python-code-v1',code)},[code]);
  useEffect(()=>()=>{if(timerRef.current)clearTimeout(timerRef.current);workerRef.current?.terminate()},[]);

  const stopWorker=()=>{
    if(workerRef.current){workerRef.current.terminate();workerRef.current=null}
  };
  const createWorker=()=>{
    const worker=new Worker(import.meta.env.BASE_URL+'python-worker.js',{type:'module'});
    worker.onmessage=event=>{
      const data=event.data||{};
      if(data.id!==runIdRef.current)return;
      if(data.type==='status'){
        setStatus(data.status||'loading');
        if(data.status==='running'){
          if(timerRef.current)clearTimeout(timerRef.current);
          timerRef.current=setTimeout(()=>{
            if(runIdRef.current===data.id){
              stopWorker();
              setBusy(false);
              setStatus('error');
              setOutput('Превышено время выполнения (12 секунд). Проверь цикл: возможно, он никогда не завершается.');
            }
          },12000);
        }
        return;
      }
      if(data.type==='result'){
        if(timerRef.current)clearTimeout(timerRef.current);
        const parts=[];
        if(data.output)parts.push(data.output);
        if(data.errors)parts.push('STDERR:\n'+data.errors);
        if(data.error)parts.push(data.error);
        setOutput(parts.join('\n\n')||'Программа завершилась без вывода. Добавь print(...), чтобы увидеть результат.');
        const challenge=challengeRef.current;
        if(challenge){
          const actual=(data.output||'').replace(/\r\n/g,'\n').trim();
          if(!data.error&&actual===challenge.expected){
            if(!completedRef.current.includes(challenge.id)){
              onPassRef.current(challenge.id);
              setChallengeFeedback('Проверка пройдена. Награда добавлена в профиль.');
            }else setChallengeFeedback('Это задание уже засчитано. Можешь продолжать экспериментировать.');
          }else if(data.error)setChallengeFeedback('В коде есть ошибка. Исправь её и запусти программу ещё раз.');
          else setChallengeFeedback('Результат пока не совпадает с заданием. Проверь вывод и попробуй снова.');
        }
        setStatus(data.error?'error':'ready');
        setBusy(false);
      }
    };
    worker.onerror=()=>{
      if(timerRef.current)clearTimeout(timerRef.current);
      stopWorker();
      setBusy(false);
      setStatus('error');
      setOutput('Не удалось запустить Python Worker. Проверь подключение к CDN и обнови страницу.');
    };
    workerRef.current=worker;
    return worker;
  };
  const run=()=>{
    if(busy)return;
    const id=++runIdRef.current;
    setBusy(true);
    setStatus('loading');
    setOutput('Запускаю Python WebAssembly. Первый запуск может занять несколько секунд...');
    if(timerRef.current)clearTimeout(timerRef.current);
    const worker=workerRef.current||createWorker();
    timerRef.current=setTimeout(()=>{
      if(runIdRef.current===id){
        stopWorker();
        setBusy(false);
        setStatus('error');
        setOutput('Среда Python не загрузилась за 60 секунд. Проверь подключение к интернету и попробуй ещё раз.');
      }
    },60000);
    worker.postMessage({type:'run',id,code});
  };
  const chooseExample=item=>{
    setExample(item.id);
    setChallengeId(null);
    setChallengeFeedback('');
    setCode(item.code);
    setOutput('Пример загружен. Запусти его, чтобы увидеть результат.');
    setStatus('idle');
  };
  const chooseChallenge=item=>{
    setChallengeId(item.id);
    setChallengeFeedback('');
    setCode(item.starter);
    setOutput('Задание загружено. Напиши решение и запусти код для автоматической проверки.');
    setStatus('idle');
  };
  const reset=()=>{
    if(activeChallenge){
      setCode(activeChallenge.starter);
      setOutput('Шаблон задания восстановлен.');
    }else{
      const item=pythonExamples.find(x=>x.id===example)||pythonExamples[0];
      setCode(item.code);
      setOutput('Код восстановлен до исходного примера.');
    }
    setChallengeFeedback('');
    setStatus('idle');
  };
  const statusLabel={idle:'PYTHON IDLE',loading:'ЗАГРУЗКА PYTHON',running:'ВЫПОЛНЕНИЕ КОДА',ready:'ГОТОВ К РАБОТЕ',error:'ТРЕБУЕТСЯ ПРОВЕРКА'}[status];

  return <>
    <div className="page-intro">
      <div><small>CODE ENVIRONMENT / WEBASSEMBLY RUNTIME</small><h1>Python IDE<span>.</span></h1><p>Пиши настоящий Python-код и запускай его прямо в браузере. Без установки Python на компьютер.</p></div>
      <div className="sandbox"><i/> BROWSER RUNTIME</div>
    </div>
    <div className="python-layout">
      <section className="python-main">
        <div className="python-editor">
          <div className="python-editor-head">
            <span><Code2 size={14}/> main.py <i>•</i></span>
            <small>PYTHON 3 · WEBASSEMBLY</small>
          </div>
          <div className="python-edit-area">
            <div className="python-lines" aria-hidden="true">{code.split('\n').map((_,i)=><span key={i}>{String(i+1).padStart(2,'0')}</span>)}</div>
            <textarea value={code} onChange={e=>setCode(e.target.value)} onKeyDown={e=>{if(e.key==='Tab'){e.preventDefault();const el=e.currentTarget;const start=el.selectionStart;const end=el.selectionEnd;const next=code.slice(0,start)+'    '+code.slice(end);setCode(next);requestAnimationFrame(()=>{el.selectionStart=el.selectionEnd=start+4})}}} spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label="Python code editor" />
          </div>
          <div className="python-toolbar">
            <span className={'python-state '+status}><i/>{statusLabel}</span>
            <div><button className="secondary" onClick={reset} disabled={busy}><RotateCcw size={13}/> Сбросить</button><button className="primary" onClick={run} disabled={busy}><Play size={13} fill="currentColor"/>{busy?'Выполняется...':'Запустить код'}</button></div>
          </div>
        </div>
        <div className="python-output">
          <div className="python-output-head"><span><Terminal size={13}/> OUTPUT / CONSOLE</span><small>{status==='ready'?'EXECUTION FINISHED':status==='error'?'EXECUTION ERROR':'AWAITING EXECUTION'}</small></div>
          <pre>{output}</pre>
        </div>
      </section>
      <aside className="python-aside">
        <div className="python-examples">
          <small>CODE SNIPPETS / 05</small><h3>Примеры кода</h3><p>Выбери пример, изучи его и измени самостоятельно.</p>
          {pythonExamples.map(item=><button key={item.id} className={example===item.id?'selected':''} onClick={()=>chooseExample(item)}><span><b>{item.name}</b><small>{item.label}</small></span><ArrowUpRight size={14}/></button>)}
        </div>
        <div className="python-hint"><ShieldCheck size={17}/><div><b>Локальная среда</b><p>Python запускается в WebAssembly внутри отдельного Worker. Код не отправляется на сервер NIGHTSHIFT. Для загрузки среды нужен интернет.</p></div></div>
        <div className="python-challenges">
          <small>FIELD TASKS / 03</small><h3>Практика с проверкой</h3><p>Реши небольшие задачи. За каждую правильно выполненную получишь 30 XP.</p>
          {pythonChallenges.map(item=><button key={item.id} className={challengeId===item.id?'selected':''} onClick={()=>chooseChallenge(item)}><span><b>{item.name}</b><small>{completed.includes(item.id)?'ВЫПОЛНЕНО':'+30 XP'}</small></span>{completed.includes(item.id)?<CheckCircle2 size={15}/>:<ArrowUpRight size={14}/>}</button>)}
          <div className="python-challenge-info"><small>ACTIVE TASK</small><b>{activeChallenge?activeChallenge.name:'Сначала выбери задание'}</b><p>{activeChallenge?activeChallenge.task:'Выбери одно из трёх заданий выше, чтобы загрузить стартовый шаблон.'}</p><em>{challengeFeedback||'Проверка запускается автоматически после выполнения кода.'}</em></div>
        </div>
      </aside>
    </div>
  </>;
}

export default PythonLab;
