import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight, CheckCircle2, Code2, FileCode2, FilePlus2, Lightbulb,
  Play, RotateCcw, Save, ShieldCheck, Terminal, Trash2, X
} from 'lucide-react';
import { pythonExamples, pythonChallenges } from '../data/index.js';
import {
  readPythonProject,
  savePythonProject
} from '../lib/storage.js';

const completionItems = [
  { label: 'print()', detail: 'Вывести значение в консоль', insert: 'print()' },
  { label: 'input()', detail: 'Получить ввод пользователя', insert: 'input()' },
  { label: 'len()', detail: 'Узнать длину объекта', insert: 'len()' },
  { label: 'range()', detail: 'Создать последовательность чисел', insert: 'range()' },
  { label: 'str()', detail: 'Преобразовать в строку', insert: 'str()' },
  { label: 'int()', detail: 'Преобразовать в целое число', insert: 'int()' },
  { label: 'list()', detail: 'Создать список', insert: 'list()' },
  { label: 'dict()', detail: 'Создать словарь', insert: 'dict()' },
  { label: 'def', detail: 'Объявить функцию', insert: 'def function_name():\n    ' },
  { label: 'for', detail: 'Создать цикл', insert: 'for item in items:\n    ' },
  { label: 'if', detail: 'Добавить условие', insert: 'if condition:\n    ' },
  { label: 'import', detail: 'Подключить модуль проекта', insert: 'import ' },
  { label: 'class', detail: 'Объявить класс', insert: 'class ClassName:\n    ' },
  { label: 'try', detail: 'Обработать исключение', insert: 'try:\n    \nexcept Exception as error:\n    ' }
];

const tokenPattern = /(#.*$)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(@[A-Za-z_]\w*)|\b(?:False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b|\b(?:abs|all|any|ascii|bin|bool|bytearray|bytes|callable|chr|classmethod|compile|complex|dict|dir|divmod|enumerate|eval|filter|float|format|frozenset|getattr|hasattr|hash|help|hex|id|input|int|isinstance|issubclass|iter|len|list|map|max|memoryview|min|next|object|oct|open|ord|pow|print|property|range|repr|reversed|round|set|setattr|slice|sorted|staticmethod|str|sum|super|tuple|type|vars|zip)\b|\b\d+(?:\.\d+)?\b|(\*\*|\/\/|==|!=|<=|>=|->|[+\-*\/%=<>:.,(){}\[\]])/gm;

function highlightPython(source) {
  const parts = [];
  let cursor = 0;
  let match;
  let index = 0;
  tokenPattern.lastIndex = 0;

  while ((match = tokenPattern.exec(source)) !== null) {
    if (match.index > cursor) parts.push(source.slice(cursor, match.index));
    const value = match[0];
    let kind = 'operator';
    if (match[1]) kind = 'comment';
    else if (match[2]) kind = 'string';
    else if (match[3]) kind = 'decorator';
    else if (/^(False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)$/.test(value)) kind = 'keyword';
    else if (/^(abs|all|any|ascii|bin|bool|bytearray|bytes|callable|chr|classmethod|compile|complex|dict|dir|divmod|enumerate|eval|filter|float|format|frozenset|getattr|hasattr|hash|help|hex|id|input|int|isinstance|issubclass|iter|len|list|map|max|memoryview|min|next|object|oct|open|ord|pow|print|property|range|repr|reversed|round|set|setattr|slice|sorted|staticmethod|str|sum|super|tuple|type|vars|zip)$/.test(value)) kind = 'builtin';
    else if (/^\d/.test(value)) kind = 'number';
    parts.push(<span key={index++} className={'python-token-' + kind}>{value}</span>);
    cursor = tokenPattern.lastIndex;
  }

  if (cursor < source.length) parts.push(source.slice(cursor));
  return parts.length ? parts : source;
}

function replaceFile(project, name, content) {
  const exists = project.files.some(file => file.name === name);
  return {
    ...project,
    activeFile: name,
    files: exists
      ? project.files.map(file => file.name === name ? { ...file, content } : file)
      : [...project.files, { name, content }]
  };
}

function PythonLab({ completed = [], onPass = () => {} }) {
  const [example, setExample] = useState('hello');
  const [challengeId, setChallengeId] = useState('py1');
  const [challengeFeedback, setChallengeFeedback] = useState('');
  const [project, setProject] = useState(() => readPythonProject(pythonExamples[0].code));
  const [output, setOutput] = useState('Здесь появится результат выполнения программы.');
  const [status, setStatus] = useState('idle');
  const [busy, setBusy] = useState(false);
  const [creatingFile, setCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [projectNotice, setProjectNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [completionQuery, setCompletionQuery] = useState('');
  const editorRef = useRef(null);
  const highlightRef = useRef(null);
  const gutterRef = useRef(null);
  const workerRef = useRef(null);
  const runIdRef = useRef(0);
  const timerRef = useRef(null);
  const challengeRef = useRef(null);
  const completedRef = useRef(completed);
  const onPassRef = useRef(onPass);

  const activeFile = project.files.find(file => file.name === project.activeFile) || project.files[0];
  const code = activeFile?.content || '';
  const activeChallenge = pythonChallenges.find(item => item.id === challengeId) || null;
  const lineNumbers = useMemo(() => code.split('\n').map((_, index) => String(index + 1).padStart(2, '0')), [code]);
  const filteredCompletions = useMemo(() => {
    const query = completionQuery.toLowerCase();
    return completionItems.filter(item => !query || item.label.toLowerCase().startsWith(query)).slice(0, 8);
  }, [completionQuery]);

  challengeRef.current = activeChallenge;
  completedRef.current = completed;
  onPassRef.current = onPass;

  useEffect(() => {
    savePythonProject(project);
  }, [project]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    workerRef.current?.terminate();
  }, []);

  const setCode = nextCode => {
    setProject(previous => replaceFile(previous, previous.activeFile, nextCode));
    setStatus('idle');
  };

  const setActiveFile = name => {
    setProject(previous => ({ ...previous, activeFile: name }));
    setSuggestionsOpen(false);
    setConfirmDelete(false);
  };

  const syncScroll = () => {
    const editor = editorRef.current;
    if (!editor) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = editor.scrollTop;
      highlightRef.current.scrollLeft = editor.scrollLeft;
    }
    if (gutterRef.current) gutterRef.current.scrollTop = editor.scrollTop;
  };

  const insertAtCursor = (insert, replaceStart, replaceEnd, cursorOffset) => {
    const editor = editorRef.current;
    const start = replaceStart ?? editor?.selectionStart ?? code.length;
    const end = replaceEnd ?? editor?.selectionEnd ?? start;
    const next = code.slice(0, start) + insert + code.slice(end);
    setCode(next);
    setSuggestionsOpen(false);
    requestAnimationFrame(() => {
      if (!editorRef.current) return;
      editorRef.current.focus();
      const position = start + (cursorOffset ?? insert.length);
      editorRef.current.selectionStart = position;
      editorRef.current.selectionEnd = position;
    });
  };

  const openCompletions = () => {
    const editor = editorRef.current;
    const before = code.slice(0, editor?.selectionStart ?? code.length);
    const word = before.match(/[A-Za-z_]\w*$/)?.[0] || '';
    setCompletionQuery(word);
    setSuggestionsOpen(true);
  };

  const handleEditorKeyDown = event => {
    if (event.key === 'Tab') {
      event.preventDefault();
      insertAtCursor('    ');
      return;
    }
    if (event.ctrlKey && (event.code === 'Space' || event.key === ' ')) {
      event.preventDefault();
      openCompletions();
      return;
    }
    if (event.ctrlKey && event.key.toLowerCase() === 's') {
      event.preventDefault();
      const saved = savePythonProject(project);
      setProjectNotice(saved ? 'Проект сохранён в браузере.' : 'Браузер не разрешил сохранить проект.');
      return;
    }
    if (event.key === 'Escape' && suggestionsOpen) {
      setSuggestionsOpen(false);
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      const editor = editorRef.current;
      const start = editor?.selectionStart ?? code.length;
      const end = editor?.selectionEnd ?? start;
      const before = code.slice(0, start);
      const currentLine = before.slice(before.lastIndexOf('\n') + 1);
      const indentation = currentLine.match(/^\s*/)?.[0] || '';
      const extra = currentLine.trimEnd().endsWith(':') ? '    ' : '';
      insertAtCursor('\n' + indentation + extra, start, end);
    }
  };

  const chooseCompletion = item => {
    const editor = editorRef.current;
    const end = editor?.selectionStart ?? code.length;
    const word = code.slice(0, end).match(/[A-Za-z_]\w*$/)?.[0] || '';
    const start = end - word.length;
    const cursorOffset = item.insert.endsWith('()') ? item.insert.length - 1 : item.insert.length;
    insertAtCursor(item.insert, start, editor?.selectionEnd ?? end, cursorOffset);
  };

  const stopWorker = () => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  };

  const createWorker = () => {
    const worker = new Worker(import.meta.env.BASE_URL + 'python-worker.js', { type: 'module' });
    worker.onmessage = event => {
      const data = event.data || {};
      if (data.id !== runIdRef.current) return;

      if (data.type === 'status') {
        setStatus(data.status || 'loading');
        if (data.status === 'running') {
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => {
            if (runIdRef.current === data.id) {
              stopWorker();
              setBusy(false);
              setStatus('error');
              setOutput('Превышено время выполнения (12 секунд). Проверь цикл: возможно, он никогда не завершается.');
            }
          }, 12000);
        }
        return;
      }

      if (data.type === 'result') {
        if (timerRef.current) clearTimeout(timerRef.current);
        const parts = [];
        if (data.output) parts.push(data.output);
        if (data.errors) parts.push('STDERR:\n' + data.errors);
        if (data.error) parts.push(data.error);
        setOutput(parts.join('\n\n') || 'Программа завершилась без вывода. Добавь print(...), чтобы увидеть результат.');

        const challenge = challengeRef.current;
        if (challenge) {
          const actual = (data.output || '').replace(/\r\n/g, '\n').trim();
          if (!data.error && actual === challenge.expected) {
            if (!completedRef.current.includes(challenge.id)) {
              onPassRef.current(challenge.id);
              setChallengeFeedback('Проверка пройдена. Награда добавлена в профиль.');
            } else {
              setChallengeFeedback('Это задание уже засчитано. Можешь продолжать экспериментировать.');
            }
          } else if (data.error) {
            setChallengeFeedback('В коде есть ошибка. Исправь её и запусти программу ещё раз.');
          } else {
            setChallengeFeedback('Результат пока не совпадает с заданием. Проверь вывод и попробуй снова.');
          }
        }

        setStatus(data.error ? 'error' : 'ready');
        setBusy(false);
      }
    };
    worker.onerror = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopWorker();
      setBusy(false);
      setStatus('error');
      setOutput('Не удалось запустить Python Worker. Проверь подключение к CDN и обнови страницу.');
    };
    workerRef.current = worker;
    return worker;
  };

  const run = () => {
    if (busy) return;
    const id = ++runIdRef.current;
    setBusy(true);
    setStatus('loading');
    setSuggestionsOpen(false);
    setOutput('Запускаю Python WebAssembly. Первый запуск может занять несколько секунд...');
    if (timerRef.current) clearTimeout(timerRef.current);
    const worker = workerRef.current || createWorker();
    timerRef.current = setTimeout(() => {
      if (runIdRef.current === id) {
        stopWorker();
        setBusy(false);
        setStatus('error');
        setOutput('Среда Python не загрузилась за 60 секунд. Проверь подключение к интернету и попробуй ещё раз.');
      }
    }, 60000);
    worker.postMessage({
      type: 'run',
      id,
      code,
      activeFile: activeFile.name,
      files: project.files
    });
  };

  const chooseExample = item => {
    setExample(item.id);
    setChallengeId(null);
    setChallengeFeedback('');
    setProject(previous => replaceFile(previous, 'main.py', item.code));
    setOutput('Пример загружен в main.py. Запусти его или подключи файл из проекта.');
    setStatus('idle');
    setProjectNotice('');
  };

  const chooseChallenge = item => {
    setChallengeId(item.id);
    setChallengeFeedback('');
    setProject(previous => replaceFile(previous, 'main.py', item.starter));
    setOutput('Задание загружено в main.py. Напиши решение и запусти код для автоматической проверки.');
    setStatus('idle');
    setProjectNotice('');
  };

  const reset = () => {
    if (activeChallenge) {
      setProject(previous => replaceFile(previous, 'main.py', activeChallenge.starter));
      setOutput('Шаблон задания восстановлен в main.py.');
    } else {
      const item = pythonExamples.find(entry => entry.id === example) || pythonExamples[0];
      setProject(previous => replaceFile(previous, 'main.py', item.code));
      setOutput('Исходный пример восстановлен в main.py.');
    }
    setChallengeFeedback('');
    setStatus('idle');
    setProjectNotice('');
  };

  const createFile = event => {
    event.preventDefault();
    let name = newFileName.trim();
    if (!name) return;
    if (!name.toLowerCase().endsWith('.py')) name += '.py';
    if (!/^[A-Za-z_][A-Za-z0-9_-]{0,31}\.py$/.test(name)) {
      setProjectNotice('Имя файла: латиница, цифры и _ . Например, helpers.py');
      return;
    }
    if (project.files.some(file => file.name.toLowerCase() === name.toLowerCase())) {
      setProjectNotice('Файл с таким именем уже есть в проекте.');
      return;
    }
    if (project.files.length >= 20) {
      setProjectNotice('В одном проекте можно создать не более 20 файлов.');
      return;
    }
    setProject(previous => ({
      ...previous,
      files: [...previous.files, { name, content: '# ' + name + '\n' }],
      activeFile: name
    }));
    setNewFileName('');
    setCreatingFile(false);
    setProjectNotice('Создан файл ' + name + '.');
    setStatus('idle');
  };

  const deleteActiveFile = () => {
    if (project.files.length <= 1) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    const nextFiles = project.files.filter(file => file.name !== activeFile.name);
    const nextActive = nextFiles[0];
    setProject(previous => ({
      ...previous,
      files: nextFiles,
      activeFile: nextActive.name
    }));
    setConfirmDelete(false);
    setProjectNotice('Файл ' + activeFile.name + ' удалён.');
    setStatus('idle');
  };

  const statusLabel = {
    idle: 'PYTHON IDLE',
    loading: 'ЗАГРУЗКА PYTHON',
    running: 'ВЫПОЛНЕНИЕ КОДА',
    ready: 'ГОТОВ К РАБОТЕ',
    error: 'ТРЕБУЕТСЯ ПРОВЕРКА'
  }[status];

  return <>
    <div className="page-intro">
      <div>
        <small>CODE ENVIRONMENT / WEBASSEMBLY RUNTIME</small>
        <h1>Python IDE<span>.</span></h1>
        <p>Пиши настоящий Python-код, работай с файлами проекта и запускай программы прямо в браузере.</p>
      </div>
      <div className="sandbox"><i/> BROWSER RUNTIME</div>
    </div>

    <div className="python-layout">
      <section className="python-main">
        <div className="python-editor">
          <div className="python-editor-head">
            <span><Code2 size={14}/> {activeFile.name} <i>•</i></span>
            <small>PYTHON 3 · {project.files.length} FILES · LOCAL PROJECT</small>
          </div>

          <div className="python-filebar">
            <div className="python-file-tabs" role="tablist" aria-label="Файлы проекта">
              {project.files.map(file => (
                <button
                  type="button"
                  key={file.name}
                  role="tab"
                  aria-selected={file.name === activeFile.name}
                  className={'python-file-tab ' + (file.name === activeFile.name ? 'active' : '')}
                  onClick={() => setActiveFile(file.name)}
                >
                  <FileCode2 size={13}/>
                  {file.name}
                </button>
              ))}
            </div>
            <div className="python-file-tools">
              {creatingFile ? (
                <form className="python-new-file" onSubmit={createFile}>
                  <input
                    autoFocus
                    value={newFileName}
                    onChange={event => setNewFileName(event.target.value)}
                    placeholder="helpers.py"
                    aria-label="Имя нового Python-файла"
                    maxLength={40}
                  />
                  <button type="submit" title="Создать файл"><FilePlus2 size={14}/></button>
                  <button type="button" title="Отмена" onClick={() => { setCreatingFile(false); setNewFileName(''); }}><X size={14}/></button>
                </form>
              ) : (
                <button type="button" className="python-add-file" onClick={() => { setCreatingFile(true); setProjectNotice(''); }}>
                  <FilePlus2 size={13}/> Новый файл
                </button>
              )}
              {project.files.length > 1 && (
                <button type="button" className="python-remove-file" onClick={deleteActiveFile} title="Удалить активный файл">
                  <Trash2 size={13}/>
                </button>
              )}
            </div>
          </div>

          {confirmDelete && (
            <div className="python-confirm-delete">
              <span>Удалить {activeFile.name}?</span>
              <button type="button" onClick={deleteActiveFile}>Удалить</button>
              <button type="button" onClick={() => setConfirmDelete(false)}>Отмена</button>
            </div>
          )}

          <div className="python-edit-area">
            <div className="python-lines" ref={gutterRef} aria-hidden="true">
              {lineNumbers.map(number => <span key={number + '-' + lineNumbers.indexOf(number)}>{number}</span>)}
            </div>
            <div className="python-code-surface">
              <pre className="python-code-highlight" ref={highlightRef} aria-hidden="true">{highlightPython(code)}</pre>
              <textarea
                ref={editorRef}
                value={code}
                onChange={event => { setCode(event.target.value); setProjectNotice(''); }}
                onKeyDown={handleEditorKeyDown}
                onScroll={syncScroll}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                aria-label={'Редактор Python: ' + activeFile.name}
                maxLength={50000}
              />
              {suggestionsOpen && (
                <div className="python-completions">
                  <div><Lightbulb size={12}/> ДОПОЛНЕНИЕ КОДА <small>CTRL + SPACE</small></div>
                  {filteredCompletions.length ? filteredCompletions.map(item => (
                    <button type="button" key={item.label} onMouseDown={event => event.preventDefault()} onClick={() => chooseCompletion(item)}>
                      <code>{item.label}</code><span>{item.detail}</span>
                    </button>
                  )) : <p>Нет совпадений. Попробуй другое начало команды.</p>}
                </div>
              )}
            </div>
          </div>

          <div className="python-toolbar">
            <span className={'python-state ' + status}><i/>{statusLabel}</span>
            <div>
              <button className="secondary" onClick={reset} disabled={busy}><RotateCcw size={13}/> Сбросить</button>
              <button className="secondary python-save" onClick={() => {
                const saved = savePythonProject(project);
                setProjectNotice(saved ? 'Проект сохранён в браузере.' : 'Браузер не разрешил сохранить проект.');
              }} disabled={busy}><Save size={13}/> Сохранить</button>
              <button className="primary" onClick={run} disabled={busy}><Play size={13} fill="currentColor"/>{busy ? 'Выполняется...' : 'Запустить файл'}</button>
            </div>
          </div>
          {projectNotice && <div className="python-project-notice" role="status">{projectNotice}</div>}
          <div className="python-editor-foot">
            <span>CTRL + SPACE <b>Автодополнение</b></span>
            <span>CTRL + S <b>Сохранить</b></span>
            <span>TAB <b>Отступ</b></span>
            <span>AUTOSAVE <i/></span>
          </div>
        </div>

        <div className="python-output">
          <div className="python-output-head">
            <span><Terminal size={13}/> OUTPUT / CONSOLE</span>
            <small>{status === 'ready' ? 'EXECUTION FINISHED' : status === 'error' ? 'EXECUTION ERROR' : 'AWAITING EXECUTION'}</small>
          </div>
          <pre>{output}</pre>
        </div>
      </section>

      <aside className="python-aside">
        <div className="python-examples">
          <small>CODE SNIPPETS / 05</small>
          <h3>Примеры кода</h3>
          <p>Выбери пример, изучи его и измени самостоятельно.</p>
          {pythonExamples.map(item => (
            <button key={item.id} className={example === item.id ? 'selected' : ''} onClick={() => chooseExample(item)}>
              <span><b>{item.name}</b><small>{item.label}</small></span><ArrowUpRight size={14}/>
            </button>
          ))}
        </div>

        <div className="python-hint">
          <ShieldCheck size={17}/>
          <div><b>Изолированная среда</b><p>Python запускается в WebAssembly внутри отдельного Worker. Файлы проекта хранятся в браузере. Код не отправляется на сервер NIGHTSHIFT.</p></div>
        </div>

        <div className="python-challenges">
          <small>FIELD TASKS / 03</small>
          <h3>Практика с проверкой</h3>
          <p>Реши небольшие задачи. За каждую правильно выполненную получишь 30 XP.</p>
          {pythonChallenges.map(item => (
            <button key={item.id} className={challengeId === item.id ? 'selected' : ''} onClick={() => chooseChallenge(item)}>
              <span><b>{item.name}</b><small>{completed.includes(item.id) ? 'ВЫПОЛНЕНО' : '+30 XP'}</small></span>
              {completed.includes(item.id) ? <CheckCircle2 size={15}/> : <ArrowUpRight size={14}/>}
            </button>
          ))}
          <div className="python-challenge-info">
            <small>ACTIVE TASK</small>
            <b>{activeChallenge ? activeChallenge.name : 'Сначала выбери задание'}</b>
            <p>{activeChallenge ? activeChallenge.task : 'Выбери одно из трёх заданий выше, чтобы загрузить стартовый шаблон.'}</p>
            <em>{challengeFeedback || 'Проверка запускается автоматически после выполнения кода.'}</em>
          </div>
        </div>
      </aside>
    </div>
  </>;
}

export default PythonLab;
