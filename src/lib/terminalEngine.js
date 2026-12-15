const initialLines=[
  {kind:'system',text:'NIGHTSHIFT SHELL  v1.2.0'},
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

export function createInitialTerminalState() {
  return {
    cwd: 'C:\\NIGHTSHIFT\\LAB',
    directories: [...BASE_DIRS],
    files: { ...BASE_FILES },
    lines: [...initialLines]
  };
}

const line = (kind, text) => ({ kind, text });

export function executeTerminalCommand(state, rawInput) {
  const input = String(rawInput ?? '').trim();
  if (!input) return { ...state, clear: false, unchanged: true };

  const cmd = input.toLowerCase().split(/\s+/)[0];
  const args = input.slice(cmd.length).trim();
  let { cwd, directories, files, lines } = state;
  let nextCwd = cwd;
  let nextDirectories = directories;
  let nextFiles = files;
  let output = [];

  const cwdLabel = cwd === 'C:\\' ? 'C:' : cwd.replace('C:\\NIGHTSHIFT', '~');
  const prompt = 'guest@nightshift:' + cwdLabel + '$';

  if (cmd === 'clear' || cmd === 'cls') {
    return { ...state, lines: [], clear: true };
  }

  if (cmd === 'help') {
    output = [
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
    ].map((text, index) => line(index ? 'muted' : 'success', text));
  } else if (cmd === 'whoami') {
    output = [line('success', 'nightshift\\guest'), line('muted', 'Роль: trainee · права: sandbox-only')];
  } else if (cmd === 'pwd') {
    output = [line('success', cwd)];
  } else if (cmd === 'cd') {
    if (!args) {
      output = [line('success', cwd)];
    } else {
      const normalized = args.replaceAll('/', '\\');
      let target;
      if (normalized === '..') target = parentPath(cwd);
      else if (normalized === '.') target = cwd;
      else if (normalized === '\\' || normalized === 'C:\\') target = 'C:\\';
      else if (/^[a-z]:\\/i.test(normalized)) target = normalized.replace(/\\+$/, '');
      else target = joinPath(cwd, normalized);
      const found = directories.find(path => path.toLowerCase() === target.toLowerCase());
      if (found) {
        nextCwd = found;
        output = [line('success', 'Текущий каталог: ' + found)];
      } else {
        output = [
          line('error', 'Системе не удаётся найти указанный путь: ' + args),
          line('muted', 'Используй dir, чтобы посмотреть доступные папки.')
        ];
      }
    }
  } else if (cmd === 'dir' || cmd === 'ls') {
    const childDirs = directories.filter(path => parentPath(path).toLowerCase() === cwd.toLowerCase());
    const childFiles = Object.keys(files).filter(path => parentPath(path).toLowerCase() === cwd.toLowerCase());
    output = [
      line('muted', 'Содержимое ' + cwd),
      ...childDirs.map(path => line('success', '<DIR>  ' + baseName(path))),
      ...childFiles.map(path => line('plain', '       ' + baseName(path) + '     ' + files[path].length + ' B')),
      line('muted', 'Файлов: ' + childFiles.length + '    Папок: ' + childDirs.length)
    ];
  } else if (cmd === 'mkdir') {
    const name = args.replace(/^"|"$/g, '').trim();
    if (!name) {
      output = [line('error', 'Укажи имя папки. Пример: mkdir practice')];
    } else if (['\\', '/', ':', '*', '?', '"', '<', '>', '|'].some(char => name.includes(char)) || name === '.' || name === '..') {
      output = [line('error', 'Имя папки содержит недопустимые символы.')];
    } else {
      const target = joinPath(cwd, name);
      const exists = directories.some(path => path.toLowerCase() === target.toLowerCase())
        || Object.keys(files).some(path => path.toLowerCase() === target.toLowerCase());
      if (exists) output = [line('error', 'Объект с таким именем уже существует.')];
      else {
        nextDirectories = [...directories, target];
        output = [line('success', 'Создан каталог: ' + name)];
      }
    }
  } else if (cmd === 'type' || cmd === 'cat') {
    const name = args.replace(/^"|"$/g, '').trim();
    const file = Object.keys(files).find(path =>
      parentPath(path).toLowerCase() === cwd.toLowerCase() && baseName(path).toLowerCase() === name.toLowerCase()
    );
    if (!name) output = [line('error', 'Укажи имя файла. Пример: type readme.txt')];
    else if (file) output = files[file].split('\n').map(text => line('plain', text));
    else output = [line('error', 'Файл не найден: ' + name)];
  } else if (cmd === 'echo') {
    const redirect = args.match(/^(.*?)\s*>\s*(.+)$/);
    if (!redirect) {
      output = [line('plain', args)];
    } else {
      const name = redirect[2].trim().replace(/^"|"$/g, '');
      if (!name || ['\\', '/', ':', '*', '?', '"', '<', '>', '|'].some(char => name.includes(char))) {
        output = [line('error', 'Укажи корректное имя файла.')];
      } else {
        const target = joinPath(cwd, name);
        nextFiles = { ...files, [target]: redirect[1] };
        output = [line('success', 'Текст записан в ' + name)];
      }
    }
  } else if (cmd === 'resetlab') {
    const initial = createInitialTerminalState();
    nextCwd = initial.cwd;
    nextDirectories = initial.directories;
    nextFiles = initial.files;
    output = [line('success', 'Лаборатория восстановлена. Все созданные папки и файлы удалены из виртуальной среды.')];
  } else if (cmd === 'ipconfig') {
    output = [
      line('success', 'Адаптер Ethernet — NIGHTSHIFT LAB'),
      line('plain', 'IPv4 Address . . . . . : 192.168.56.101'),
      line('plain', 'Subnet Mask . . . . . : 255.255.255.0'),
      line('plain', 'Default Gateway . . . : 192.168.56.1'),
      line('muted', 'Данные демонстрационные, не относятся к твоей сети.')
    ];
  } else if (cmd === 'ping') {
    output = [
      line('muted', 'Проверка учебного узла ' + (args || '192.168.56.1') + '...'),
      line('success', 'Ответ: bytes=32 time=2ms TTL=64'),
      line('success', 'Ответ: bytes=32 time=3ms TTL=64'),
      line('muted', 'Симуляция: отправлено 2, получено 2, потеряно 0.')
    ];
  } else if (cmd === 'python') {
    output = [
      line('success', 'Python 3 · браузерная среда доступна в разделе Python IDE.'),
      line('muted', 'Открой Python IDE в боковом меню, чтобы запускать настоящий код.')
    ];
  } else if (cmd === 'mission') {
    output = [
      line('success', 'MISSION NS-001: найди команду, которая показывает содержимое папки.'),
      line('muted', 'Подсказка: в Windows CMD это короткая команда из трёх букв.')
    ];
  } else if (cmd === 'date') {
    output = [line('plain', new Date().toLocaleString('ru-RU'))];
  } else {
    output = [line('error', 'Команда не найдена: ' + input), line('muted', 'Введи help, чтобы увидеть доступные команды.')];
  }

  return {
    cwd: nextCwd,
    directories: nextDirectories,
    files: nextFiles,
    lines: [...lines, { kind: 'command', text: input, prompt }, ...output].slice(-160),
    clear: false
  };
}

export { initialLines, BASE_DIRS, BASE_FILES, parentPath, baseName, joinPath };
