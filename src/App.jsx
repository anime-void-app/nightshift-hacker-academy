import React, { useEffect, useRef, useState } from 'react';
import { lessons, missions } from './data/index.js';
import PythonLab from './components/PythonLab.jsx';
import Missions from './components/Missions.jsx';
import { executeTerminalCommand } from './lib/terminalEngine.js';
import { readProgress, saveProgress, readTerminalState, saveTerminalState } from './lib/storage.js';
import {
  Activity, ArrowLeft, ArrowRight, ArrowUpRight, Award, BookOpen, Braces,
  Check, CheckCircle2, ChevronRight, Clock3, Code2, Command, Crosshair,
  Folder, Gauge, GraduationCap, Menu, Network, Play, Rocket, RotateCcw, Shield,
  ShieldCheck, Terminal, Trophy, UserRound, Wifi, X, Zap
} from 'lucide-react';








function Brand(){return <div className="brand"><div className="brand-icon">N<i/></div><div><b>NIGHTSHIFT<span>//</span></b><small>HACKER ACADEMY</small></div></div>}
function NavButton({icon:Icon,label,active,badge,onClick}){return <button className={'nav-button '+(active?'active':'')} onClick={onClick}><Icon size={17}/><span>{label}</span>{badge&&<small>{badge}</small>}</button>}
function Header({title,xp,onProfile,onMenu}){return <header className="topbar"><div className="crumb"><button className="menu-btn" onClick={onMenu}><Menu size={18}/></button><span>WORKSPACE</span><ChevronRight size={13}/>{title}</div><div className="top-right"><span className="online"><i/> SYSTEM ONLINE</span><span className="top-xp"><Zap size={14}/>{xp} XP</span><button className="avatar" onClick={onProfile}>G</button></div></header>}
function Heading({over,title,action,onAction}){return <div className="section-head"><div><small>{over}</small><h2>{title}</h2></div>{action&&<button className="link-btn" onClick={onAction}>{action}<ArrowRight size={14}/></button>}</div>}
function ProgressRing({value}){return <div className="ring" style={{background:'conic-gradient(var(--acid) '+value+'%, #263039 0)'}}><div><b>{value}%</b></div></div>}
function LessonCard({lesson,done,onClick,small=false}){const Icon=lesson.icon;return <button className={'lesson-card '+(small?'small':'')} onClick={onClick}><div className="lesson-top"><span>{lesson.n} / MODULE</span>{done?<CheckCircle2 size={15}/>:<span className="level">{lesson.level}</span>}</div><div className="lesson-icon"><Icon size={19}/></div><small className="category">{lesson.category}</small><h3>{lesson.title}</h3><p>{lesson.desc}</p><div className="lesson-bottom"><span><Clock3 size={13}/>{lesson.time}</span><span><Zap size={13}/>{lesson.xp} XP</span><ArrowUpRight size={16} className="lesson-arrow"/></div></button>}
function TerminalBox({lines,history=[],value,setValue,submit,inputRef,quick,cwdLabel='~',large=false}){
  const body=useRef(null);
  const [historyIndex,setHistoryIndex]=useState(-1);
  const [draftValue,setDraftValue]=useState('');
  useEffect(()=>{
    if(body.current)body.current.scrollTop=body.current.scrollHeight;
    setHistoryIndex(-1);
    setDraftValue('');
  },[lines]);
  const handleKeyDown=event=>{
    if(event.key==='ArrowUp'){
      if(!history.length)return;
      event.preventDefault();
      if(historyIndex===-1)setDraftValue(value);
      const next=historyIndex===-1?history.length-1:Math.max(0,historyIndex-1);
      setHistoryIndex(next);
      setValue(history[next]);
    }else if(event.key==='ArrowDown'){
      if(historyIndex===-1)return;
      event.preventDefault();
      const next=historyIndex+1;
      if(next>=history.length){
        setHistoryIndex(-1);
        setValue(draftValue);
      }else{
        setHistoryIndex(next);
        setValue(history[next]);
      }
    }
  };
  return <div className={'terminal '+(large?'large':'')}>
    <div className="term-bar"><div className="dots"><i/><i/><i/></div><span><Terminal size={13}/> NIGHTSHIFT_TERMINAL <b>—</b> LOCAL LAB</span><small><i/> LIVE</small></div>
    <div className="term-body" ref={body}>
      {lines.map((l,i)=><div key={i} className={'term-line '+l.kind}>{l.kind==='command'?<><b>{l.prompt||'guest@nightshift:~$'}</b> {l.text}</>:l.text}</div>)}
      <form onSubmit={submit} className="term-input"><b>{'guest@nightshift:'+cwdLabel+'$'}</b><input ref={inputRef} value={value} onChange={e=>{setValue(e.target.value);setHistoryIndex(-1)}} onKeyDown={handleKeyDown} placeholder="введи команду..." autoComplete="off" spellCheck="false"/><button><ArrowRight size={15}/></button></form>
    </div>
    <div className="term-foot"><span><i/> SANDBOX ACTIVE</span><span>↑ ↓ HISTORY</span><span>VIRTUAL FILE SYSTEM</span></div>
    {large&&<div className="quick"><small>БЫСТРЫЕ КОМАНДЫ</small>{['help','dir','tree','history','cd projects','type readme.txt','copy readme.txt copy.txt','findstr NIGHTSHIFT readme.txt','ipconfig','python --version','clear'].map(x=><button key={x} onClick={()=>quick(x)}>{x}</button>)}</div>}
  </div>;
}

export default function App(){
  const [view,setView]=useState('home');
  const [lessonId,setLessonId]=useState(null);
  const [mobile,setMobile]=useState(false);
  const [progress,setProgress]=useState(()=>readProgress());
  const {done,passed,pythonPassed}=progress;
  const updateProgress=(key,update)=>setProgress(previous=>({
    ...previous,
    [key]:typeof update==='function'?update(previous[key]):update
  }));
  const [terminalState,setTerminalState]=useState(()=>readTerminalState());
  const {cwd,directories,files:fileMap,lines}=terminalState;
  const [value,setValue]=useState('');
  const [toast,setToast]=useState('');
  const inputRef=useRef(null);
  const current=lessons.find(x=>x.id===lessonId);
  const xp=done.reduce((s,id)=>s+(lessons.find(x=>x.id===id)?.xp||0),0)+passed.reduce((s,id)=>s+(missions.find(x=>x.id===id)?.xp||0),0)+pythonPassed.length*30;
  const rank=xp>=600?'АНАЛИТИК':xp>=240?'ОПЕРАТОР':'НОВИЧОК';
  useEffect(()=>{saveProgress(progress)},[progress]);
  useEffect(()=>{saveTerminalState(terminalState)},[terminalState]);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),2500);return()=>clearTimeout(t)},[toast]);
  const go=v=>{setView(v);setLessonId(null);setMobile(false);window.scrollTo({top:0,behavior:'smooth'})};
  const openLesson=id=>{setLessonId(id);setView('learn');setMobile(false);window.scrollTo({top:0,behavior:'smooth'})};
  const complete=()=>{if(current&&!done.includes(current.id)){updateProgress('done',p=>[...p,current.id]);setToast('Модуль завершён · +'+current.xp+' XP')}};
  const quick=cmd=>{setView('terminal');setLessonId(null);setValue(cmd);setMobile(false);setTimeout(()=>inputRef.current?.focus(),80)};
  const run=raw=>{
    const result=executeTerminalCommand(terminalState,raw);
    if(!result.unchanged)setTerminalState(result);
    setValue('');
  };
  const submit=e=>{e.preventDefault();run(value)};
  const navTitle={home:'OVERVIEW',learn:'LEARNING DATABASE',terminal:'LOCAL TERMINAL',pythonlab:'PYTHON LAB',missions:'FIELD OPERATIONS',profile:'OPERATIVE PROFILE'};
  return <div className="app">
    <div className="noise"/><aside className={'sidebar '+(mobile?'show':'')}><Brand/><div className="side-rule"/><small className="nav-label">MAINFRAME</small><nav>
      <NavButton icon={Gauge} label="Обзор" active={view==='home'} onClick={()=>go('home')}/>
      <NavButton icon={BookOpen} label="Обучение" active={view==='learn'} badge="06" onClick={()=>go('learn')}/>
      <NavButton icon={Terminal} label="Терминал" active={view==='terminal'} onClick={()=>go('terminal')}/>
      <NavButton icon={Code2} label="Python IDE" active={view==='pythonlab'} badge={pythonPassed.length+'/3'} onClick={()=>go('pythonlab')}/>
      <NavButton icon={Crosshair} label="Миссии" active={view==='missions'} badge={passed.length+'/6'} onClick={()=>go('missions')}/>
    </nav><small className="nav-label personal">PERSONAL</small><nav><NavButton icon={UserRound} label="Профиль" active={view==='profile'} onClick={()=>go('profile')}/></nav><div className="side-spacer"/><div className="lab-status"><span><i/> LAB STATUS</span><b>Все системы работают</b><small>Локальная учебная среда активна.</small><div className="equalizer">{Array.from({length:18},(_,i)=><i key={i}/>)}</div></div><div className="side-user"><div>G</div><span><b>GUEST OPERATIVE</b><small>УРОВЕНЬ 01 · {rank}</small></span><i/></div><small className="version">NIGHTSHIFT BUILD 01.4.0 <span>© 2026</span></small><button className="close-menu" onClick={()=>setMobile(false)}><X/></button></aside>
    {mobile&&<button className="backdrop" onClick={()=>setMobile(false)}/>}
    <div className="main"><Header title={navTitle[view]} xp={xp} onProfile={()=>go('profile')} onMenu={()=>setMobile(true)}/>
      <main className="content">
        {view==='home'&&<><div className="welcome"><small>ПОНЕДЕЛЬНИК НЕ НУЖЕН, ЧТОБЫ НАЧАТЬ</small><span><i/> TRAINING SESSION / 001</span></div><section className="hero"><div className="hero-grid"/><div className="hero-glow"/><div className="hero-copy"><small><i/> YOUR TRAINING STARTS HERE</small><h1>Сначала пойми.<br/><em>Потом взломай.</em></h1><p>Путь от первой команды в терминале до уверенного понимания кода, сетей и кибербезопасности. Без магии. Только практика.</p><div className="hero-actions"><button className="primary" onClick={()=>openLesson(lessons.find(x=>!done.includes(x.id))?.id||'cmd')}><Play size={14} fill="currentColor"/>Начать обучение<ArrowUpRight size={16}/></button><button className="secondary" onClick={()=>go('terminal')}>Открыть терминал<Terminal size={15}/></button></div><div className="hero-meta"><span><ShieldCheck size={13}/> LEGAL LAB ONLY</span><span><Activity size={13}/> LEARN BY DOING</span></div></div><div className="hero-art"><div className="orbit o1"/><div className="orbit o2"/><div className="orbit o3"/><div className="core"><Shield size={42}/><b>NS</b></div><span className="art-code top">0x4E 0x53 0x48<br/>ACCESS: LEARNING</span><span className="art-code bottom">SYS.STATUS<br/><b>● OPERATIONAL</b><br/>ENCRYPTION / READY</span><span className="cross c1">+</span><span className="cross c2">+</span></div><div className="hero-index">01 <i/> THE FIRST STEP</div></section>
          <div className="stats"><div><span><Zap size={16}/></span><small>ОПЫТ</small><b>{xp} XP</b><em>Накоплено за обучение</em></div><div><span><BookOpen size={16}/></span><small>УРОКИ</small><b>{done.length} / 6</b><em>Модулей завершено</em></div><div><span><Crosshair size={16}/></span><small>МИССИИ</small><b>{passed.length} / 6</b><em>Практических задач</em></div></div>
          <div className="dashboard"><section><Heading over="01 / LEARNING PATH" title="Твоя траектория" action="Все уроки" onAction={()=>go('learn')}/><div className="lesson-list">{lessons.slice(0,3).map(l=><LessonCard key={l.id} lesson={l} done={done.includes(l.id)} small onClick={()=>openLesson(l.id)}/>)}</div><div className="mission-promo"><div><Crosshair size={20}/></div><section><small>FIELD TRAINING / TODAY</small><b>Теория без практики — просто вкладка в браузере.</b><p>Закрепи знания короткими заданиями в разделе миссий.</p></section><button onClick={()=>go('missions')}><ArrowUpRight size={18}/></button></div></section>
          <aside><div className="progress-card"><small>YOUR PROGRESS <i/></small><div className="progress-main"><ProgressRing value={Math.round(done.length/lessons.length*100)}/><div><b>{done.length?Math.round(done.length/lessons.length*100)+'% пройдено':'Путь начинается'}</b><span>{done.length} из 6 учебных модулей</span></div></div><div className="track"><i style={{width:(done.length/lessons.length*100)+'%'}}/></div><div className="rank"><span>ТЕКУЩИЙ РАНГ</span><b>{rank}</b></div></div><div className="terminal-card"><div className="card-title"><section><small>02 / PRACTICE</small><b>Терминал</b></section><button onClick={()=>go('terminal')}><ArrowUpRight size={16}/></button></div><div className="term-preview"><small><i/><i/><i/> <span>LOCAL SHELL</span></small><p><b>guest@nightshift</b>:~$ <em>help</em></p><p className="muted">Список доступных команд...</p><p>guest@nightshift:~$ <i/></p></div><button className="open-lab" onClick={()=>go('terminal')}>ОТКРЫТЬ ЛАБОРАТОРИЮ <ArrowRight size={13}/></button></div><div className="quote"><b>“</b><p>Не пытайся выглядеть умным. Стань человеком, который понимает, как всё работает.</p><small>— NIGHTSHIFT FIELD NOTE 001</small></div></aside></div></>}
        {view==='learn'&&!current&&<><div className="page-intro"><div><small>KNOWLEDGE DATABASE / 06 MODULES</small><h1>Обучение<span>.</span></h1><p>Шесть ступеней от первой команды до основ безопасной работы с системами.</p></div><div className="counter"><b>{String(done.length).padStart(2,'0')}<i>/06</i></b><small>ЗАВЕРШЕНО</small></div></div><div className="learning-grid">{lessons.map(l=><LessonCard key={l.id} lesson={l} done={done.includes(l.id)} onClick={()=>openLesson(l.id)}/>)}</div><div className="safe-note"><ShieldCheck size={18}/><span><b>Практика в безопасной среде</b><small>Терминальные команды симулируются в браузере. Для реальных экспериментов используй собственные устройства и учебные стенды.</small></span></div></>}
        {view==='learn'&&current&&<><button className="back-link" onClick={()=>setLessonId(null)}><ArrowLeft size={15}/> К списку модулей</button><div className="lesson-hero"><div className="lesson-icon large-icon"><current.icon size={25}/></div><div><small>MODULE {current.n} / {current.category}</small><h1>{current.title}</h1><p>{current.desc}</p><span><Clock3 size={13}/> {current.time}　<Zap size={13}/> {current.xp} XP　<GraduationCap size={13}/> {current.level}</span></div></div><div className="lesson-layout"><article><div className="brief"><small>MISSION BRIEF</small><p>{current.summary}</p></div>{current.sections.map((s,i)=><section className="lesson-section" key={s[0]}><b>0{i+1}</b><div><h2>{s[0]}</h2><p>{s[1]}</p>{i===1&&current.id==='cmd'&&<div className="command-list">{[['dir','Показать файлы и папки'],['cd','Показать или сменить каталог'],['cd ..','Перейти на уровень выше'],['cls','Очистить окно'],['mkdir practice','Создать папку practice'],['type readme.txt','Прочитать текстовый файл']].map(c=><div key={c[0]}><code>{c[0]}</code><span>{c[1]}</span><button onClick={()=>quick(c[0])}><ArrowUpRight size={13}/></button></div>)}</div>}</div></section>)}<div className="task"><small><Crosshair size={15}/> ТВОЁ ЗАДАНИЕ <b>+{current.xp} XP</b></small><p>{current.task}</p><div><button className="secondary" onClick={()=>current.id==='python'?go('pythonlab'):quick(current.command)}>{current.id==='python'?<Code2 size={14}/>:<Terminal size={14}/>} {current.id==='python'?'Открыть Python IDE':'Выполнить в терминале'}</button><button className="primary" disabled={done.includes(current.id)} onClick={complete}>{done.includes(current.id)?<><Check size={14}/> Урок завершён</>:<>Отметить выполненным <ArrowRight size={14}/></>}</button></div></div></article><aside className="checklist"><small>MODULE CHECKLIST</small><b>Что ты освоишь</b>{['Основные понятия','Рабочие команды','Практический пример','Самостоятельное задание'].map(x=><span key={x}><CheckCircle2 size={14}/>{x}</span>)}<hr/><strong><Zap size={15}/> +{current.xp} XP</strong><small>за завершение</small></aside></div></>}
        {view==='terminal'&&<><div className="page-intro"><div><small>PRACTICE ENVIRONMENT / LOCAL INSTANCE</small><h1>Терминал<span>.</span></h1><p>Тренируйся вводить команды и смотри, что они делают. Здесь всё работает в безопасной симуляции.</p></div><div className="sandbox"><i/> SANDBOX ONLINE</div></div><div className="terminal-layout"><TerminalBox lines={lines} history={terminalState.history} value={value} setValue={setValue} submit={submit} inputRef={inputRef} quick={quick} cwdLabel={cwd==='C:\\'?'C:':cwd.replace('C:\\NIGHTSHIFT','~')} large/><aside className="guide"><small>FIELD GUIDE / 001</small><h3>Как пользоваться</h3><ol><li><b>01</b><span>Кликни по строке после символа <code>$</code>.</span></li><li><b>02</b><span>Введи команду, например <code>help</code>.</span></li><li><b>03</b><span>Нажми Enter и изучи ответ системы.</span></li></ol><div className="warning"><ShieldCheck size={16}/><p>Это учебная симуляция. Команды не запускаются на твоём компьютере и не обращаются к чужим системам.</p></div><small className="try">ПОПРОБУЙ</small>{['dir','cd','ipconfig','ping 192.168.56.1','whoami'].map(x=><button className="try-btn" key={x} onClick={()=>quick(x)}><code>{x}</code><ArrowUpRight size={13}/></button>)}</aside></div></>}
        {view==='pythonlab'&&<PythonLab completed={pythonPassed} onPass={id=>{if(!pythonPassed.includes(id)){updateProgress('pythonPassed',p=>[...p,id]);setToast('Python-задание выполнено · +30 XP')}}}/>}
        {view==='missions'&&<Missions passed={passed} onPass={id=>{if(!passed.includes(id)){updateProgress('passed',p=>[...p,id]);setToast('Миссия выполнена · +'+missions.find(m=>m.id===id).xp+' XP')}}}/>}
        {view==='profile'&&<><div className="page-intro"><div><small>IDENTITY / TRAINEE PROFILE</small><h1>Профиль<span>.</span></h1><p>Твой прогресс сохраняется в этом браузере на этом устройстве.</p></div><div className="counter"><b>NS-0001</b><small>OPERATIVE ID</small></div></div><div className="profile-hero"><div className="profile-avatar"><UserRound size={30}/></div><div><small>NIGHTSHIFT OPERATIVE</small><h2>Новичок лаборатории</h2><p>Профиль создан автоматически. Имя и аккаунт пока не требуются.</p></div><div className="rank"><span>ТЕКУЩИЙ РАНГ</span><b>{rank}</b></div></div><div className="stats profile-stats"><div><span><Zap/></span><small>ОПЫТ</small><b>{xp} XP</b><em>До следующего ранга: {Math.max(0,(xp>=600?1000:xp>=240?600:240)-xp)} XP</em></div><div><span><BookOpen/></span><small>УРОКИ</small><b>{done.length} / 6</b><em>Учебные модули</em></div><div><span><Trophy/></span><small>МИССИИ</small><b>{passed.length} / 6</b><em>Практические испытания</em></div></div><Heading over="ACHIEVEMENTS / BADGES" title="Достижения"/><div className="badges">{[[Rocket,'Первый шаг','Заверши первый урок',done.length>0],[Crosshair,'Полевой агент','Пройди первую миссию',passed.length>0],[Code2,'Уже в коде','Заверши три урока',done.length>=3],[Code2,'Python-пилот','Выполни Python-задание',pythonPassed.length>0],[Award,'Чистая работа','Выполни все миссии',passed.length===6]].map(([Icon,name,desc,yes])=><div className={yes?'badge unlocked':'badge'} key={name}><Icon size={20}/><b>{name}</b><small>{desc}</small></div>)}</div></>}
      </main><footer><span>© NIGHTSHIFT ACADEMY</span><span><ShieldCheck size={13}/> LEARN RESPONSIBLY. BUILD SOMETHING REAL.</span><span>BUILD 01.4.0</span></footer>
    </div>{toast&&<div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}








