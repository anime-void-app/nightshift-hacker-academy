import React, { useEffect, useRef, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, ArrowUpRight, Award, BookOpen, Braces,
  Check, CheckCircle2, ChevronRight, Clock3, Code2, Command, Crosshair,
  Folder, Gauge, GraduationCap, Menu, Network, Play, Rocket, RotateCcw, Shield,
  ShieldCheck, Terminal, Trophy, UserRound, Wifi, X, Zap
} from 'lucide-react';

const lessons = [
  {id:'cmd',n:'01',category:'WINDOWS / CMD',title:'Командная строка без страха',desc:'Освой первые команды Windows и научись уверенно перемещаться по папкам.',time:'18 МИН',xp:120,icon:Command,level:'С НУЛЯ',summary:'CMD — командный интерпретатор Windows. Он позволяет управлять системой текстовыми командами, а не только кликами мыши.',sections:[['Что такое CMD','Командная строка принимает текстовую команду, разбирает её и запускает соответствующее действие. Это не магия и не взлом, а ещё один способ взаимодействовать с операционной системой.'],['Первые команды','dir показывает файлы и папки. cd показывает или меняет текущий каталог. cd .. поднимает на уровень выше. cls очищает окно. mkdir practice создаёт папку.'],['Как читать приглашение','Строка C:\\Users\\Student> показывает текущий путь. Символ > отделяет путь от места ввода команды. Если потерялся, введи cd или cd .. .']],task:'Введи команду dir в учебном терминале и изучи список файлов.',command:'dir'},
  {id:'files',n:'02',category:'ФАЙЛОВАЯ СИСТЕМА',title:'Файлы, папки и пути',desc:'Разберись, как компьютер хранит данные и находит нужные файлы.',time:'22 МИН',xp:140,icon:Folder,level:'БАЗА',summary:'Файловая система хранит данные в виде файлов и каталогов. Путь — адрес, по которому операционная система находит объект.',sections:[['Абсолютный и относительный путь','Абсолютный путь начинается от корня диска, например C:\\Users\\Student\\Documents. Относительный путь задаётся от текущей папки, например Documents\\notes.txt.'],['Расширения файлов','Расширение подсказывает тип файла: .txt — текст, .py — Python, .html — веб-страница. Простое переименование расширения не превращает файл в другой формат.'],['Практика навигации','Используй dir, cd и cd .., чтобы исследовать учебную структуру. Не удаляй незнакомые файлы, сначала выясни, что это.']],task:'Посмотри содержимое папки лаборатории и перейди в projects.',command:'cd projects'},
  {id:'net',n:'03',category:'КОМПЬЮТЕРНЫЕ СЕТИ',title:'Как работает интернет',desc:'IP-адреса, DNS, порты и путь данных между устройствами.',time:'30 МИН',xp:180,icon:Network,level:'БАЗА',summary:'Сеть — устройства, которые обмениваются данными по общим правилам. Интернет объединяет множество таких сетей.',sections:[['IP-адрес','IP-адрес помогает доставить пакет нужному сетевому интерфейсу. IPv4 выглядит как четыре числа, например 192.168.1.10.'],['DNS','DNS сопоставляет доменные имена с IP-адресами. Благодаря этому проще запомнить example.com, чем числовой адрес сервера.'],['Порты и протоколы','Порт помогает операционной системе направить данные нужному приложению. TCP обеспечивает надёжную доставку потока, UDP передаёт датаграммы без такого механизма подтверждения.']],task:'Введи ipconfig и найди строку IPv4 Address.',command:'ipconfig'},
  {id:'python',n:'04',category:'PYTHON',title:'Первый код на Python',desc:'Переменные, типы данных, условия и первые небольшие программы.',time:'35 МИН',xp:220,icon:Braces,level:'СТАРТ',summary:'Python — язык программирования с понятным синтаксисом. На нём автоматизируют рутину, анализируют данные и создают приложения.',sections:[['Первая программа','Команда print() выводит данные. Например: print("Hello, world!"). Текстовые значения записываются в кавычках.'],['Переменные','Переменная связывает имя со значением: username = "operator". Числа можно хранить без кавычек: level = 1.'],['Условия','Конструкция if выполняет код, только если условие истинно. Отступы в Python имеют значение.']],task:'Посмотри, как выглядит команда проверки версии Python.',command:'python --version'},
  {id:'linux',n:'05',category:'LINUX',title:'Знакомство с Linux',desc:'Терминал, структура каталогов и базовые команды Linux.',time:'28 МИН',xp:190,icon:Terminal,level:'СРЕДНИЙ',summary:'Linux — семейство операционных систем, широко используемых на серверах, в облаках и разработке.',sections:[['Терминал и оболочка','Терминал — окно для ввода команд, оболочка (например, Bash) интерпретирует их. Это разные части рабочей среды.'],['Базовые команды','pwd показывает текущий каталог, ls перечисляет содержимое, cd меняет каталог, cat выводит содержимое файла.'],['Права доступа','Linux использует модель прав для владельца, группы и остальных пользователей. Перед изменением прав важно понимать последствия.']],task:'Сравни dir и ls: обе команды показывают содержимое каталога, но относятся к разным средам.',command:'help'},
  {id:'security',n:'06',category:'КИБЕРБЕЗОПАСНОСТЬ',title:'Мышление специалиста',desc:'Модель угроз, разрешения, безопасная лаборатория и ответственное раскрытие.',time:'25 МИН',xp:200,icon:ShieldCheck,level:'ОСНОВА',summary:'Специалист по безопасности ищет слабые места, чтобы их исправить. Любая проверка начинается с разрешения владельца и чётких границ.',sections:[['Правило разрешения','Проверять можно только свои системы или системы, на тестирование которых есть явное разрешение. Публичная доступность сайта не означает разрешение на проверку.'],['Лабораторная среда','Для практики используй локальные виртуальные машины, учебные стенды и специально созданные задания.'],['Отчёт важнее эффекта','Хороший специалист описывает условия, шаги воспроизведения, влияние и рекомендации по исправлению. Цель — снизить риск, а не навредить.']],task:'Сформулируй, кто владелец системы, что разрешено тестировать и где заканчивается область работ.',command:'mission'}
];

const missions = [
  {id:'m1',code:'NS-001',title:'Следопыт файловой системы',type:'CMD / НАВИГАЦИЯ',xp:80,icon:Folder,q:'Какая команда Windows CMD показывает список файлов и папок в текущем каталоге?',opts:['cd','dir','cls','ping'],a:'dir',why:'dir выводит содержимое текущего каталога. cd меняет каталог, cls очищает экран, ping проверяет доступность узла.'},
  {id:'m2',code:'NS-002',title:'Переводчик интернета',type:'СЕТИ / DNS',xp:100,icon:Network,q:'Для чего в первую очередь нужен DNS?',opts:['Шифрует весь трафик','Сопоставляет доменные имена с IP-адресами','Ускоряет процессор','Удаляет вирусы'],a:'Сопоставляет доменные имена с IP-адресами',why:'DNS помогает находить сетевые адреса по доменным именам. Он не является антивирусом и сам по себе не шифрует весь трафик.'},
  {id:'m3',code:'NS-003',title:'Белая шляпа',type:'ЭТИКА / БЕЗОПАСНОСТЬ',xp:120,icon:ShieldCheck,q:'Что нужно сделать до проверки чужого сайта на уязвимости?',opts:['Найти открытый порт','Сменить IP-адрес','Получить явное разрешение и согласовать границы','Запустить сканер'],a:'Получить явное разрешение и согласовать границы',why:'Проверка безопасности проводится только с разрешения владельца и в заранее согласованных границах.'},
  {id:'m4',code:'NS-004',title:'Архитектор каталогов',type:'CMD / ФАЙЛЫ',xp:90,icon:Folder,q:'Какая команда создаёт новую папку в Windows CMD?',opts:['mkdir','dir','cd','type'],a:'mkdir',why:'mkdir (make directory) создаёт каталог. dir показывает содержимое, cd меняет текущий каталог, type выводит текстовый файл.'},
  {id:'m5',code:'NS-005',title:'Диспетчер протоколов',type:'СЕТИ / TCP',xp:100,icon:Network,q:'Какая особенность характерна для TCP?',opts:['Не требует соединения и подтверждений','Обеспечивает надёжную упорядоченную доставку потока','Работает только внутри локальной сети','Сопоставляет имена с IP'],a:'Обеспечивает надёжную упорядоченную доставку потока',why:'TCP устанавливает соединение и использует подтверждения и повторную передачу, чтобы обеспечить надёжную упорядоченную доставку байтового потока.'},
  {id:'m6',code:'NS-006',title:'Минимальные привилегии',type:'БЕЗОПАСНОСТЬ / ДОСТУП',xp:120,icon:ShieldCheck,q:'Что означает принцип наименьших привилегий?',opts:['Каждый пользователь получает права администратора','Разрешения выдаются только на время теста','Пользователь получает только минимальные права, необходимые для работы','Все приложения используют одну учётную запись'],a:'Пользователь получает только минимальные права, необходимые для работы',why:'Принцип наименьших привилегий ограничивает последствия ошибок и компрометации: пользователю или процессу выдают только необходимые права.'}
];
const KEY='nightshift-progress-v1';
const initialLines=[
  {kind:'system',text:'NIGHTSHIFT SHELL  v1.1.0'},
  {kind:'muted',text:'Изолированная учебная среда • файловая система виртуальная'},
  {kind:'success',text:'Соединение с локальной лабораторией установлено.'},
  {kind:'muted',text:'Введи help, чтобы увидеть доступные команды.'}
];

const BASE_DIRS = ['C:\\', 'C:\\NIGHTSHIFT', 'C:\\NIGHTSHIFT\\LAB', 'C:\\NIGHTSHIFT\\LAB\\projects', 'C:\\NIGHTSHIFT\\LAB\\notes'];
const BASE_FILES = {
  'C:\\NIGHTSHIFT\\LAB\\readme.txt': 'WELCOME TO NIGHTSHIFT.\nLearn the system. Understand the code. Protect what matters.',
  'C:\\NIGHTSHIFT\\LAB\\first_script.py': 'print("Hello, NIGHTSHIFT!")',
  'C:\\NIGHTSHIFT\\LAB\\projects\\todo.txt': '1. Learn CMD\n2. Understand Python\n3. Build something useful',
  'C:\\NIGHTSHIFT\\LAB\\notes\\commands.txt': 'dir  — list files\ncd   — change directory\npwd  — print working directory\ntype — read a text file'
};
function parentPath(path) {
  const index = path.lastIndexOf('\\');
  return index <= 2 ? path.slice(0, 3) : path.slice(0, index);
}
function baseName(path) {
  return path.slice(path.lastIndexOf('\\') + 1);
}
function joinPath(base, name) {
  return (base.endsWith('\\') ? base : base + '\\') + name;
}

function Brand(){return <div className="brand"><div className="brand-icon">N<i/></div><div><b>NIGHTSHIFT<span>//</span></b><small>HACKER ACADEMY</small></div></div>}
function NavButton({icon:Icon,label,active,badge,onClick}){return <button className={'nav-button '+(active?'active':'')} onClick={onClick}><Icon size={17}/><span>{label}</span>{badge&&<small>{badge}</small>}</button>}
function Header({title,xp,onProfile,onMenu}){return <header className="topbar"><div className="crumb"><button className="menu-btn" onClick={onMenu}><Menu size={18}/></button><span>WORKSPACE</span><ChevronRight size={13}/>{title}</div><div className="top-right"><span className="online"><i/> SYSTEM ONLINE</span><span className="top-xp"><Zap size={14}/>{xp} XP</span><button className="avatar" onClick={onProfile}>G</button></div></header>}
function Heading({over,title,action,onAction}){return <div className="section-head"><div><small>{over}</small><h2>{title}</h2></div>{action&&<button className="link-btn" onClick={onAction}>{action}<ArrowRight size={14}/></button>}</div>}
function ProgressRing({value}){return <div className="ring" style={{background:'conic-gradient(var(--acid) '+value+'%, #263039 0)'}}><div><b>{value}%</b></div></div>}
function LessonCard({lesson,done,onClick,small=false}){const Icon=lesson.icon;return <button className={'lesson-card '+(small?'small':'')} onClick={onClick}><div className="lesson-top"><span>{lesson.n} / MODULE</span>{done?<CheckCircle2 size={15}/>:<span className="level">{lesson.level}</span>}</div><div className="lesson-icon"><Icon size={19}/></div><small className="category">{lesson.category}</small><h3>{lesson.title}</h3><p>{lesson.desc}</p><div className="lesson-bottom"><span><Clock3 size={13}/>{lesson.time}</span><span><Zap size={13}/>{lesson.xp} XP</span><ArrowUpRight size={16} className="lesson-arrow"/></div></button>}
function TerminalBox({lines,value,setValue,submit,inputRef,quick,cwdLabel='~',large=false}){
  const body=useRef(null);
  useEffect(()=>{if(body.current)body.current.scrollTop=body.current.scrollHeight},[lines]);
  return <div className={'terminal '+(large?'large':'')}>
    <div className="term-bar"><div className="dots"><i/><i/><i/></div><span><Terminal size={13}/> NIGHTSHIFT_TERMINAL <b>—</b> LOCAL LAB</span><small><i/> LIVE</small></div>
    <div className="term-body" ref={body}>
      {lines.map((l,i)=><div key={i} className={'term-line '+l.kind}>{l.kind==='command'?<><b>{l.prompt||'guest@nightshift:~$'}</b> {l.text}</>:l.text}</div>)}
      <form onSubmit={submit} className="term-input"><b>{'guest@nightshift:'+cwdLabel+'$'}</b><input ref={inputRef} value={value} onChange={e=>setValue(e.target.value)} placeholder="введи команду..." autoComplete="off" spellCheck="false"/><button><ArrowRight size={15}/></button></form>
    </div>
    <div className="term-foot"><span><i/> SANDBOX ACTIVE</span><span>VIRTUAL FILE SYSTEM</span></div>
    {large&&<div className="quick"><small>БЫСТРЫЕ КОМАНДЫ</small>{['help','dir','cd projects','type readme.txt','mkdir practice','ipconfig','python --version','clear'].map(x=><button key={x} onClick={()=>quick(x)}>{x}</button>)}</div>}
  </div>;
}

export default function App(){
  const [view,setView]=useState('home');
  const [lessonId,setLessonId]=useState(null);
  const [mobile,setMobile]=useState(false);
  const [done,setDone]=useState(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}').done||[]}catch{return[]}});
  const [passed,setPassed]=useState(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}').passed||[]}catch{return[]}});
  const [pythonPassed,setPythonPassed]=useState(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}').pythonPassed||[]}catch{return[]}});
  const [lines,setLines]=useState(initialLines);
  const [cwd,setCwd]=useState('C:\\NIGHTSHIFT\\LAB');
  const [directories,setDirectories]=useState(BASE_DIRS);
  const [fileMap,setFileMap]=useState(BASE_FILES);
  const [value,setValue]=useState('');
  const [toast,setToast]=useState('');
  const inputRef=useRef(null);
  const current=lessons.find(x=>x.id===lessonId);
  const xp=done.reduce((s,id)=>s+(lessons.find(x=>x.id===id)?.xp||0),0)+passed.reduce((s,id)=>s+(missions.find(x=>x.id===id)?.xp||0),0)+pythonPassed.length*30;
  const rank=xp>=600?'АНАЛИТИК':xp>=240?'ОПЕРАТОР':'НОВИЧОК';
  useEffect(()=>localStorage.setItem(KEY,JSON.stringify({done,passed,pythonPassed})),[done,passed,pythonPassed]);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),2500);return()=>clearTimeout(t)},[toast]);
  const go=v=>{setView(v);setLessonId(null);setMobile(false);window.scrollTo({top:0,behavior:'smooth'})};
  const openLesson=id=>{setLessonId(id);setView('learn');setMobile(false);window.scrollTo({top:0,behavior:'smooth'})};
  const complete=()=>{if(current&&!done.includes(current.id)){setDone(p=>[...p,current.id]);setToast('Модуль завершён · +'+current.xp+' XP')}};
  const quick=cmd=>{setView('terminal');setLessonId(null);setValue(cmd);setMobile(false);setTimeout(()=>inputRef.current?.focus(),80)};
  const run=raw=>{
    const input=raw.trim();
    if(!input)return;
    const cmd=input.toLowerCase().split(/\s+/)[0];
    const args=input.slice(cmd.length).trim();
    const cwdLabel=cwd==='C:\\'?'C:':cwd.replace('C:\\NIGHTSHIFT','~');
    const prompt='guest@nightshift:'+cwdLabel+'$';
    if(cmd==='clear'||cmd==='cls'){setLines([]);setValue('');return}
    let out=[];
    if(cmd==='help')out=[
      'ДОСТУПНЫЕ КОМАНДЫ',
      'help                 — список команд',
      'dir / ls             — содержимое каталога',
      'cd FOLDER / cd ..    — сменить каталог',
      'pwd                  — текущий путь',
      'mkdir NAME           — создать папку',
      'type FILE            — прочитать текстовый файл',
      'echo TEXT > FILE     — создать или перезаписать файл',
      'whoami               — текущий пользователь',
      'ipconfig             — учебная сетевая конфигурация',
      'ping HOST            — симуляция проверки доступности',
      'python --version     — версия Python',
      'resetlab             — восстановить лабораторию',
      'clear / cls          — очистить экран'
    ].map((text,i)=>({kind:i?'muted':'success',text}));
    else if(cmd==='whoami')out=[{kind:'success',text:'nightshift\\guest'},{kind:'muted',text:'Роль: trainee · права: sandbox-only'}];
    else if(cmd==='pwd')out=[{kind:'success',text:cwd}];
    else if(cmd==='cd'){
      if(!args)out=[{kind:'success',text:cwd}];
      else{
        const normalized=args.replaceAll('/','\\');
        const target=normalized==='..'?parentPath(cwd):normalized==='.'?cwd:normalized==='\\'||normalized==='C:\\'?'C:\\':joinPath(cwd,normalized);
        const found=directories.find(path=>path.toLowerCase()===target.toLowerCase());
        if(found){setCwd(found);out=[{kind:'success',text:'Текущий каталог: '+found}]}
        else out=[{kind:'error',text:'Системе не удаётся найти указанный путь: '+args},{kind:'muted',text:'Используй dir, чтобы посмотреть доступные папки.'}];
      }
    }
    else if(cmd==='dir'||cmd==='ls'){
      const childDirs=directories.filter(path=>parentPath(path).toLowerCase()===cwd.toLowerCase());
      const childFiles=Object.keys(fileMap).filter(path=>parentPath(path).toLowerCase()===cwd.toLowerCase());
      out=[
        {kind:'muted',text:'Содержимое '+cwd},
        ...childDirs.map(path=>({kind:'success',text:'<DIR>  '+baseName(path)})),
        ...childFiles.map(path=>({kind:'plain',text:'       '+baseName(path)+'     '+fileMap[path].length+' B'})),
        {kind:'muted',text:'Файлов: '+childFiles.length+'    Папок: '+childDirs.length}
      ];
    }
    else if(cmd==='mkdir'){
      const name=args.replace(/^"|"$/g,'').trim();
      if(!name)out=[{kind:'error',text:'Укажи имя папки. Пример: mkdir practice'}];
      else if(['\\','/',':','*','?','"','<','>','|'].some(char=>name.includes(char)))out=[{kind:'error',text:'Имя папки содержит недопустимые символы.'}];
      else{
        const target=joinPath(cwd,name);
        const exists=directories.some(path=>path.toLowerCase()===target.toLowerCase())||Object.keys(fileMap).some(path=>path.toLowerCase()===target.toLowerCase());
        if(exists)out=[{kind:'error',text:'Объект с таким именем уже существует.'}];
        else{setDirectories(items=>[...items,target]);out=[{kind:'success',text:'Создан каталог: '+name}]}
      }
    }
    else if(cmd==='type'||cmd==='cat'){
      const name=args.replace(/^"|"$/g,'').trim();
      const file=Object.keys(fileMap).find(path=>parentPath(path).toLowerCase()===cwd.toLowerCase()&&baseName(path).toLowerCase()===name.toLowerCase());
      if(!name)out=[{kind:'error',text:'Укажи имя файла. Пример: type readme.txt'}];
      else if(file)out=fileMap[file].split('\n').map(text=>({kind:'plain',text}));
      else out=[{kind:'error',text:'Файл не найден: '+name}];
    }
    else if(cmd==='echo'){
      const redirect=args.match(/^(.*?)\s*>\s*(.+)$/);
      if(!redirect)out=[{kind:'plain',text:args}];
      else{
        const name=redirect[2].trim().replace(/^"|"$/g,'');
        if(!name||['\\','/',':','*','?','"','<','>','|'].some(char=>name.includes(char)))out=[{kind:'error',text:'Укажи корректное имя файла.'}];
        else{
          const target=joinPath(cwd,name);
          setFileMap(files=>({...files,[target]:redirect[1]}));
          out=[{kind:'success',text:'Текст записан в '+name}];
        }
      }
    }
    else if(cmd==='resetlab'){
      setCwd('C:\\NIGHTSHIFT\\LAB');
      setDirectories(BASE_DIRS);
      setFileMap(BASE_FILES);
      out=[{kind:'success',text:'Лаборатория восстановлена. Все созданные папки и файлы удалены из виртуальной среды.'}];
    }
    else if(cmd==='ipconfig')out=[{kind:'success',text:'Адаптер Ethernet — NIGHTSHIFT LAB'},{kind:'plain',text:'IPv4 Address . . . . . : 192.168.56.101'},{kind:'plain',text:'Subnet Mask . . . . . : 255.255.255.0'},{kind:'plain',text:'Default Gateway . . . : 192.168.56.1'},{kind:'muted',text:'Данные демонстрационные, не относятся к твоей сети.'}];
    else if(cmd==='ping')out=[{kind:'muted',text:'Проверка учебного узла '+(args||'192.168.56.1')+'...'},{kind:'success',text:'Ответ: bytes=32 time=2ms TTL=64'},{kind:'success',text:'Ответ: bytes=32 time=3ms TTL=64'},{kind:'muted',text:'Симуляция: отправлено 2, получено 2, потеряно 0.'}];
    else if(cmd==='python')out=[{kind:'success',text:'Python 3 · браузерная среда доступна в разделе Python IDE.'},{kind:'muted',text:'Открой Python IDE в боковом меню, чтобы запускать настоящий код.'}];
    else if(cmd==='mission')out=[{kind:'success',text:'MISSION NS-001: найди команду, которая показывает содержимое папки.'},{kind:'muted',text:'Подсказка: в Windows CMD это короткая команда из трёх букв.'}];
    else if(cmd==='date')out=[{kind:'plain',text:new Date().toLocaleString('ru-RU')}];
    else out=[{kind:'error',text:'Команда не найдена: '+input},{kind:'muted',text:'Введи help, чтобы увидеть доступные команды.'}];
    setLines(previous=>[...previous,{kind:'command',text:input,prompt},...out].slice(-160));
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
    </nav><small className="nav-label personal">PERSONAL</small><nav><NavButton icon={UserRound} label="Профиль" active={view==='profile'} onClick={()=>go('profile')}/></nav><div className="side-spacer"/><div className="lab-status"><span><i/> LAB STATUS</span><b>Все системы работают</b><small>Локальная учебная среда активна.</small><div className="equalizer">{Array.from({length:18},(_,i)=><i key={i}/>)}</div></div><div className="side-user"><div>G</div><span><b>GUEST OPERATIVE</b><small>УРОВЕНЬ 01 · {rank}</small></span><i/></div><small className="version">NIGHTSHIFT BUILD 01.0.0 <span>© 2026</span></small><button className="close-menu" onClick={()=>setMobile(false)}><X/></button></aside>
    {mobile&&<button className="backdrop" onClick={()=>setMobile(false)}/>}
    <div className="main"><Header title={navTitle[view]} xp={xp} onProfile={()=>go('profile')} onMenu={()=>setMobile(true)}/>
      <main className="content">
        {view==='home'&&<><div className="welcome"><small>ПОНЕДЕЛЬНИК НЕ НУЖЕН, ЧТОБЫ НАЧАТЬ</small><span><i/> TRAINING SESSION / 001</span></div><section className="hero"><div className="hero-grid"/><div className="hero-glow"/><div className="hero-copy"><small><i/> YOUR TRAINING STARTS HERE</small><h1>Сначала пойми.<br/><em>Потом взломай.</em></h1><p>Путь от первой команды в терминале до уверенного понимания кода, сетей и кибербезопасности. Без магии. Только практика.</p><div className="hero-actions"><button className="primary" onClick={()=>openLesson(lessons.find(x=>!done.includes(x.id))?.id||'cmd')}><Play size={14} fill="currentColor"/>Начать обучение<ArrowUpRight size={16}/></button><button className="secondary" onClick={()=>go('terminal')}>Открыть терминал<Terminal size={15}/></button></div><div className="hero-meta"><span><ShieldCheck size={13}/> LEGAL LAB ONLY</span><span><Activity size={13}/> LEARN BY DOING</span></div></div><div className="hero-art"><div className="orbit o1"/><div className="orbit o2"/><div className="orbit o3"/><div className="core"><Shield size={42}/><b>NS</b></div><span className="art-code top">0x4E 0x53 0x48<br/>ACCESS: LEARNING</span><span className="art-code bottom">SYS.STATUS<br/><b>● OPERATIONAL</b><br/>ENCRYPTION / READY</span><span className="cross c1">+</span><span className="cross c2">+</span></div><div className="hero-index">01 <i/> THE FIRST STEP</div></section>
          <div className="stats"><div><span><Zap size={16}/></span><small>ОПЫТ</small><b>{xp} XP</b><em>Накоплено за обучение</em></div><div><span><BookOpen size={16}/></span><small>УРОКИ</small><b>{done.length} / 6</b><em>Модулей завершено</em></div><div><span><Crosshair size={16}/></span><small>МИССИИ</small><b>{passed.length} / 6</b><em>Практических задач</em></div></div>
          <div className="dashboard"><section><Heading over="01 / LEARNING PATH" title="Твоя траектория" action="Все уроки" onAction={()=>go('learn')}/><div className="lesson-list">{lessons.slice(0,3).map(l=><LessonCard key={l.id} lesson={l} done={done.includes(l.id)} small onClick={()=>openLesson(l.id)}/>)}</div><div className="mission-promo"><div><Crosshair size={20}/></div><section><small>FIELD TRAINING / TODAY</small><b>Теория без практики — просто вкладка в браузере.</b><p>Закрепи знания короткими заданиями в разделе миссий.</p></section><button onClick={()=>go('missions')}><ArrowUpRight size={18}/></button></div></section>
          <aside><div className="progress-card"><small>YOUR PROGRESS <i/></small><div className="progress-main"><ProgressRing value={Math.round(done.length/lessons.length*100)}/><div><b>{done.length?Math.round(done.length/lessons.length*100)+'% пройдено':'Путь начинается'}</b><span>{done.length} из 6 учебных модулей</span></div></div><div className="track"><i style={{width:(done.length/lessons.length*100)+'%'}}/></div><div className="rank"><span>ТЕКУЩИЙ РАНГ</span><b>{rank}</b></div></div><div className="terminal-card"><div className="card-title"><section><small>02 / PRACTICE</small><b>Терминал</b></section><button onClick={()=>go('terminal')}><ArrowUpRight size={16}/></button></div><div className="term-preview"><small><i/><i/><i/> <span>LOCAL SHELL</span></small><p><b>guest@nightshift</b>:~$ <em>help</em></p><p className="muted">Список доступных команд...</p><p>guest@nightshift:~$ <i/></p></div><button className="open-lab" onClick={()=>go('terminal')}>ОТКРЫТЬ ЛАБОРАТОРИЮ <ArrowRight size={13}/></button></div><div className="quote"><b>“</b><p>Не пытайся выглядеть умным. Стань человеком, который понимает, как всё работает.</p><small>— NIGHTSHIFT FIELD NOTE 001</small></div></aside></div></>}
        {view==='learn'&&!current&&<><div className="page-intro"><div><small>KNOWLEDGE DATABASE / 06 MODULES</small><h1>Обучение<span>.</span></h1><p>Шесть ступеней от первой команды до основ безопасной работы с системами.</p></div><div className="counter"><b>{String(done.length).padStart(2,'0')}<i>/06</i></b><small>ЗАВЕРШЕНО</small></div></div><div className="learning-grid">{lessons.map(l=><LessonCard key={l.id} lesson={l} done={done.includes(l.id)} onClick={()=>openLesson(l.id)}/>)}</div><div className="safe-note"><ShieldCheck size={18}/><span><b>Практика в безопасной среде</b><small>Терминальные команды симулируются в браузере. Для реальных экспериментов используй собственные устройства и учебные стенды.</small></span></div></>}
        {view==='learn'&&current&&<><button className="back-link" onClick={()=>setLessonId(null)}><ArrowLeft size={15}/> К списку модулей</button><div className="lesson-hero"><div className="lesson-icon large-icon"><current.icon size={25}/></div><div><small>MODULE {current.n} / {current.category}</small><h1>{current.title}</h1><p>{current.desc}</p><span><Clock3 size={13}/> {current.time}　<Zap size={13}/> {current.xp} XP　<GraduationCap size={13}/> {current.level}</span></div></div><div className="lesson-layout"><article><div className="brief"><small>MISSION BRIEF</small><p>{current.summary}</p></div>{current.sections.map((s,i)=><section className="lesson-section" key={s[0]}><b>0{i+1}</b><div><h2>{s[0]}</h2><p>{s[1]}</p>{i===1&&current.id==='cmd'&&<div className="command-list">{[['dir','Показать файлы и папки'],['cd','Показать или сменить каталог'],['cd ..','Перейти на уровень выше'],['cls','Очистить окно'],['mkdir practice','Создать папку practice'],['type readme.txt','Прочитать текстовый файл']].map(c=><div key={c[0]}><code>{c[0]}</code><span>{c[1]}</span><button onClick={()=>quick(c[0])}><ArrowUpRight size={13}/></button></div>)}</div>}</div></section>)}<div className="task"><small><Crosshair size={15}/> ТВОЁ ЗАДАНИЕ <b>+{current.xp} XP</b></small><p>{current.task}</p><div><button className="secondary" onClick={()=>current.id==='python'?go('pythonlab'):quick(current.command)}>{current.id==='python'?<Code2 size={14}/>:<Terminal size={14}/>} {current.id==='python'?'Открыть Python IDE':'Выполнить в терминале'}</button><button className="primary" disabled={done.includes(current.id)} onClick={complete}>{done.includes(current.id)?<><Check size={14}/> Урок завершён</>:<>Отметить выполненным <ArrowRight size={14}/></>}</button></div></div></article><aside className="checklist"><small>MODULE CHECKLIST</small><b>Что ты освоишь</b>{['Основные понятия','Рабочие команды','Практический пример','Самостоятельное задание'].map(x=><span key={x}><CheckCircle2 size={14}/>{x}</span>)}<hr/><strong><Zap size={15}/> +{current.xp} XP</strong><small>за завершение</small></aside></div></>}
        {view==='terminal'&&<><div className="page-intro"><div><small>PRACTICE ENVIRONMENT / LOCAL INSTANCE</small><h1>Терминал<span>.</span></h1><p>Тренируйся вводить команды и смотри, что они делают. Здесь всё работает в безопасной симуляции.</p></div><div className="sandbox"><i/> SANDBOX ONLINE</div></div><div className="terminal-layout"><TerminalBox lines={lines} value={value} setValue={setValue} submit={submit} inputRef={inputRef} quick={quick} cwdLabel={cwd==='C:\\'?'C:':cwd.replace('C:\\NIGHTSHIFT','~')} large/><aside className="guide"><small>FIELD GUIDE / 001</small><h3>Как пользоваться</h3><ol><li><b>01</b><span>Кликни по строке после символа <code>$</code>.</span></li><li><b>02</b><span>Введи команду, например <code>help</code>.</span></li><li><b>03</b><span>Нажми Enter и изучи ответ системы.</span></li></ol><div className="warning"><ShieldCheck size={16}/><p>Это учебная симуляция. Команды не запускаются на твоём компьютере и не обращаются к чужим системам.</p></div><small className="try">ПОПРОБУЙ</small>{['dir','cd','ipconfig','ping 192.168.56.1','whoami'].map(x=><button className="try-btn" key={x} onClick={()=>quick(x)}><code>{x}</code><ArrowUpRight size={13}/></button>)}</aside></div></>}
        {view==='pythonlab'&&<PythonLab completed={pythonPassed} onPass={id=>{if(!pythonPassed.includes(id)){setPythonPassed(p=>[...p,id]);setToast('Python-задание выполнено · +30 XP')}}}/>}
        {view==='missions'&&<Missions passed={passed} onPass={id=>{if(!passed.includes(id)){setPassed(p=>[...p,id]);setToast('Миссия выполнена · +'+missions.find(m=>m.id===id).xp+' XP')}}}/>}
        {view==='profile'&&<><div className="page-intro"><div><small>IDENTITY / TRAINEE PROFILE</small><h1>Профиль<span>.</span></h1><p>Твой прогресс сохраняется в этом браузере на этом устройстве.</p></div><div className="counter"><b>NS-0001</b><small>OPERATIVE ID</small></div></div><div className="profile-hero"><div className="profile-avatar"><UserRound size={30}/></div><div><small>NIGHTSHIFT OPERATIVE</small><h2>Новичок лаборатории</h2><p>Профиль создан автоматически. Имя и аккаунт пока не требуются.</p></div><div className="rank"><span>ТЕКУЩИЙ РАНГ</span><b>{rank}</b></div></div><div className="stats profile-stats"><div><span><Zap/></span><small>ОПЫТ</small><b>{xp} XP</b><em>До следующего ранга: {Math.max(0,(xp>=600?1000:xp>=240?600:240)-xp)} XP</em></div><div><span><BookOpen/></span><small>УРОКИ</small><b>{done.length} / 6</b><em>Учебные модули</em></div><div><span><Trophy/></span><small>МИССИИ</small><b>{passed.length} / 6</b><em>Практические испытания</em></div></div><Heading over="ACHIEVEMENTS / BADGES" title="Достижения"/><div className="badges">{[[Rocket,'Первый шаг','Заверши первый урок',done.length>0],[Crosshair,'Полевой агент','Пройди первую миссию',passed.length>0],[Code2,'Уже в коде','Заверши три урока',done.length>=3],[Code2,'Python-пилот','Выполни Python-задание',pythonPassed.length>0],[Award,'Чистая работа','Выполни все миссии',passed.length===6]].map(([Icon,name,desc,yes])=><div className={yes?'badge unlocked':'badge'} key={name}><Icon size={20}/><b>{name}</b><small>{desc}</small></div>)}</div></>}
      </main><footer><span>© NIGHTSHIFT ACADEMY</span><span><ShieldCheck size={13}/> LEARN RESPONSIBLY. BUILD SOMETHING REAL.</span><span>BUILD 01.1.0</span></footer>
    </div>{toast&&<div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}


const pythonExamples = [
  {id:'hello',name:'01 / HELLO WORLD',label:'Первая программа',description:'Выведи текст в консоль с помощью print().',code:'# Моя первая программа\nprint("Hello, NIGHTSHIFT!")\nprint("Я учусь программировать.")'},
  {id:'variables',name:'02 / VARIABLES',label:'Переменные',description:'Сохрани данные в переменные и выведи их.',code:'username = "operator"\nlevel = 1\n\nprint("Оперативник:", username)\nprint("Уровень:", level)'},
  {id:'conditions',name:'03 / CONDITIONS',label:'Условия',description:'Программа выбирает действие по значению score.',code:'score = 75\n\nif score >= 60:\n    print("Доступ открыт")\nelse:\n    print("Нужно повторить материал")'},
  {id:'loops',name:'04 / LOOPS',label:'Циклы',description:'Повтори действие пять раз с помощью for.',code:'for number in range(1, 6):\n    print("Шаг", number)'},
  {id:'functions',name:'05 / FUNCTIONS',label:'Функции',description:'Создай функцию и вызови её.',code:'def greet(name):\n    return f"Привет, {name}!"\n\nprint(greet("NIGHTSHIFT"))'}
];

const pythonChallenges = [
  {id:'py1',name:'Первые строки',task:'Выведи в консоль точную строку: Hello, NIGHTSHIFT!',starter:'# Используй print(...)' + String.fromCharCode(10),expected:'Hello, NIGHTSHIFT!'},
  {id:'py2',name:'Переменная agent',task:'Создай переменную agent со значением guest и выведи её значение.',starter:'# Создай переменную agent' + String.fromCharCode(10),expected:'guest'},
  {id:'py3',name:'Цикл на три шага',task:'Напиши цикл for, который выводит числа 1, 2 и 3, каждое с новой строки.',starter:'# Используй for и range(...)' + String.fromCharCode(10),expected:['1','2','3'].join(String.fromCharCode(10))}
];

function PythonLab({completed=[],onPass=()=>{}}){
  const [example,setExample]=useState('hello');
  const [challengeId,setChallengeId]=useState('py1');
  const [challengeFeedback,setChallengeFeedback]=useState('');
  const [code,setCode]=useState(()=>{try{return localStorage.getItem('nightshift-python-code-v1')||pythonExamples[0].code}catch{return pythonExamples[0].code}});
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

  useEffect(()=>{try{localStorage.setItem('nightshift-python-code-v1',code)}catch{}},[code]);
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

function Missions({passed,onPass}){
  const [active,setActive]=useState('m1'),[answer,setAnswer]=useState({}),[checked,setChecked]=useState({});
  const m=missions.find(x=>x.id===active);
  return <><div className="page-intro"><div><small>FIELD OPERATIONS / TRAINING</small><h1>Миссии<span>.</span></h1><p>Короткие испытания проверяют не память, а понимание принципов.</p></div><div className="counter"><b>{String(passed.length).padStart(2,'0')}<i>/06</i></b><small>ВЫПОЛНЕНО</small></div></div><div className="missions-layout"><div className="mission-list">{missions.map(x=>{const Icon=x.icon;return <button key={x.id} onClick={()=>setActive(x.id)} className={'mission-pick '+(active===x.id?'active ':'')+(passed.includes(x.id)?'done':'')}><span><Icon size={18}/></span><section><small>{x.code} / {x.type}</small><b>{x.title}</b><em>{x.xp} XP</em></section>{passed.includes(x.id)?<CheckCircle2 size={17}/>:<ChevronRight size={17}/>}</button>})}</div><div className="challenge"><div className="challenge-top"><small>{m.code} / ACTIVE CHALLENGE</small><b><Zap size={13}/> +{m.xp} XP</b></div><h2>{m.title}</h2><div className="question"><small>ВОПРОС / 01</small><b>{m.q}</b></div><div className="options">{m.opts.map((o,i)=><button key={o} disabled={passed.includes(m.id)||checked[m.id]} className={(answer[m.id]===o?'chosen ':'')+(checked[m.id]&&o===m.a?'correct ':'')+(checked[m.id]&&answer[m.id]===o&&o!==m.a?'wrong':'')} onClick={()=>setAnswer(p=>({...p,[m.id]:o}))}><i>{String.fromCharCode(65+i)}</i>{o}</button>)}</div>{passed.includes(m.id)?<div className="feedback success"><CheckCircle2 size={18}/><p><b>Миссия выполнена</b><small>{m.why}</small></p></div>:checked[m.id]?<div className="feedback"><p><b>Пока не получилось</b><small>{m.why}</small><button onClick={()=>{setChecked(p=>({...p,[m.id]:false}));setAnswer(p=>({...p,[m.id]:''}))}}>Попробовать ещё раз</button></p></div>:<button className="primary check-answer" disabled={!answer[m.id]} onClick={()=>{setChecked(p=>({...p,[m.id]:true}));if(answer[m.id]===m.a)onPass(m.id)}}>Проверить ответ <ArrowRight size={15}/></button>}</div></div></>;
}
