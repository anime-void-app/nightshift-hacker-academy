const initialLines = [
  { kind: 'system', text: 'NIGHTSHIFT SHELL  v1.4.0' },
  { kind: 'muted', text: 'Изолированная учебная среда • файловая система виртуальная' },
  { kind: 'success', text: 'Соединение с локальной лабораторией установлено.' },
  { kind: 'muted', text: 'Введи help, чтобы увидеть доступные команды.' }
];

const BASE_DIRS = [
  'C:\\',
  'C:\\NIGHTSHIFT',
  'C:\\NIGHTSHIFT\\LAB',
  'C:\\NIGHTSHIFT\\LAB\\projects',
  'C:\\NIGHTSHIFT\\LAB\\notes'
];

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

function parseArgs(value) {
  return (String(value).match(/"[^"]*"|'[^']*'|\S+/g) || [])
    .map(part => part.replace(/^["']|["']$/g, ''));
}

function isSafeName(name) {
  return typeof name === 'string' &&
    name.length > 0 &&
    name.length <= 64 &&
    name !== '.' &&
    name !== '..' &&
    !/[\\/:*?"<>|]/.test(name);
}

export function createInitialTerminalState() {
  return {
    cwd: 'C:\\NIGHTSHIFT\\LAB',
    directories: [...BASE_DIRS],
    files: { ...BASE_FILES },
    lines: [...initialLines],
    history: []
  };
}

const line = (kind, text) => ({ kind, text });

export function executeTerminalCommand(state, rawInput) {
  const input = String(rawInput ?? '').trim();
  if (!input) return { ...state, clear: false, unchanged: true };

  const cmd = input.toLowerCase().split(/\s+/)[0];
  const args = input.slice(cmd.length).trim();
  const cwd = state.cwd;
  const directories = state.directories;
  const files = state.files;
  const lines = state.lines;
  const history = Array.isArray(state.history) ? state.history : [];
  const nextHistory = [...history, input].slice(-100);

  let nextCwd = cwd;
  let nextDirectories = directories;
  let nextFiles = files;
  let output = [];

  const cwdLabel = cwd === 'C:\\' ? 'C:' : cwd.replace('C:\\NIGHTSHIFT', '~');
  const prompt = 'guest@nightshift:' + cwdLabel + '$';

  if (cmd === 'clear' || cmd === 'cls') {
    return { ...state, lines: [], history: nextHistory, clear: true };
  }

  if (cmd === 'help') {
    output = [
      'ДОСТУПНЫЕ КОМАНДЫ',
      'help                 — список команд',
      'dir / ls             — содержимое каталога',
      'cd FOLDER / cd ..    — сменить каталог',
      'pwd                  — текущий путь',
      'mkdir / md NAME     — создать папку',
      'type FILE            — прочитать текстовый файл',
      'echo TEXT > FILE     — создать или перезаписать файл',
      'copy SOURCE DEST     — скопировать файл',
      'ren OLD NEW          — переименовать файл',
      'del FILE             — удалить файл',
      'tree                 — дерево папок и файлов',
      'findstr TEXT FILE    — найти текст в файле',
      'history              — история команд',
      'whoami / ver         — сведения о среде',
      'ipconfig / ping      — учебные сетевые команды',
      'python --version     — версия Python',
      'resetlab             — восстановить лабораторию',
      'clear / cls          — очистить экран'
    ].map((text, index) => line(index ? 'muted' : 'success', text));
  } else if (cmd === 'whoami') {
    output = [
      line('success', 'nightshift\\guest'),
      line('muted', 'Роль: trainee · права: sandbox-only')
    ];
  } else if (cmd === 'ver') {
    output = [
      line('success', 'NIGHTSHIFT Virtual Windows [Version 10.0.19045.0]'),
      line('muted', 'Это учебная симуляция, а не системная оболочка Windows.')
    ];
  } else if (cmd === 'pwd') {
    output = [line('success', cwd)];
  } else if (cmd === 'history') {
    output = [
      line('muted', 'ИСТОРИЯ КОМАНД / последние 20'),
      ...nextHistory.slice(-20).map((command, index) =>
        line('plain', String(Math.max(0, nextHistory.length - 20) + index + 1).padStart(2, '0') + '  ' + command)
      )
    ];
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
  } else if (cmd === 'tree') {
    output = [line('muted', cwd)];
    const walk = (folder, prefix, depth) => {
      if (depth > 8) return;
      const childDirs = directories
        .filter(path => parentPath(path).toLowerCase() === folder.toLowerCase())
        .map(path => ({ type: 'dir', path, name: baseName(path) }));
      const childFiles = Object.keys(files)
        .filter(path => parentPath(path).toLowerCase() === folder.toLowerCase())
        .map(path => ({ type: 'file', path, name: baseName(path) }));
      const children = [...childDirs, ...childFiles];
      children.forEach((child, index) => {
        const last = index === children.length - 1;
        output.push(line(
          child.type === 'dir' ? 'success' : 'plain',
          prefix + (last ? '└── ' : '├── ') + child.name
        ));
        if (child.type === 'dir') walk(child.path, prefix + (last ? '    ' : '│   '), depth + 1);
      });
    };
    walk(cwd, '', 0);
    if (output.length === 1) output.push(line('muted', 'Папка пуста.'));
  } else if (cmd === 'mkdir' || cmd === 'md') {
    const name = parseArgs(args)[0] || '';
    if (!name) {
      output = [line('error', 'Укажи имя папки. Пример: mkdir practice')];
    } else if (!isSafeName(name)) {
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
    const name = parseArgs(args)[0] || '';
    const file = Object.keys(files).find(path =>
      parentPath(path).toLowerCase() === cwd.toLowerCase() &&
      baseName(path).toLowerCase() === name.toLowerCase()
    );
    if (!name) output = [line('error', 'Укажи имя файла. Пример: type readme.txt')];
    else if (file) output = files[file].split('\n').map(text => line('plain', text));
    else output = [line('error', 'Файл не найден: ' + name)];
  } else if (cmd === 'copy') {
    const [sourceName, destinationName] = parseArgs(args);
    const source = Object.keys(files).find(path =>
      parentPath(path).toLowerCase() === cwd.toLowerCase() &&
      baseName(path).toLowerCase() === String(sourceName || '').toLowerCase()
    );
    if (!sourceName || !destinationName) {
      output = [line('error', 'Использование: copy SOURCE DEST')];
    } else if (!isSafeName(sourceName) || !isSafeName(destinationName)) {
      output = [line('error', 'Укажи имена файлов без путей и недопустимых символов.')];
    } else if (!source) {
      output = [line('error', 'Исходный файл не найден: ' + sourceName)];
    } else {
      const target = joinPath(cwd, destinationName);
      const exists = Object.keys(files).some(path => path.toLowerCase() === target.toLowerCase())
        || directories.some(path => path.toLowerCase() === target.toLowerCase());
      if (exists) output = [line('error', 'Объект назначения уже существует: ' + destinationName)];
      else {
        nextFiles = { ...files, [target]: files[source] };
        output = [line('success', 'Скопировано: ' + sourceName + ' → ' + destinationName)];
      }
    }
  } else if (cmd === 'ren') {
    const [oldName, newName] = parseArgs(args);
    const source = Object.keys(files).find(path =>
      parentPath(path).toLowerCase() === cwd.toLowerCase() &&
      baseName(path).toLowerCase() === String(oldName || '').toLowerCase()
    );
    if (!oldName || !newName) {
      output = [line('error', 'Использование: ren OLD_NAME NEW_NAME')];
    } else if (!isSafeName(oldName) || !isSafeName(newName)) {
      output = [line('error', 'Укажи корректные имена файлов.')];
    } else if (!source) {
      output = [line('error', 'Файл не найден: ' + oldName)];
    } else {
      const target = joinPath(cwd, newName);
      const exists = Object.keys(files).some(path => path.toLowerCase() === target.toLowerCase())
        || directories.some(path => path.toLowerCase() === target.toLowerCase());
      if (exists) output = [line('error', 'Объект с таким именем уже существует: ' + newName)];
      else {
        nextFiles = { ...files, [target]: files[source] };
        delete nextFiles[source];
        output = [line('success', 'Переименовано: ' + oldName + ' → ' + newName)];
      }
    }
  } else if (cmd === 'del') {
    const name = parseArgs(args)[0] || '';
    const file = Object.keys(files).find(path =>
      parentPath(path).toLowerCase() === cwd.toLowerCase() &&
      baseName(path).toLowerCase() === name.toLowerCase()
    );
    if (!name) output = [line('error', 'Укажи имя файла. Пример: del old.txt')];
    else if (!isSafeName(name)) output = [line('error', 'Удалять можно только файл в текущей папке.')];
    else if (!file) output = [line('error', 'Файл не найден: ' + name)];
    else {
      nextFiles = { ...files };
      delete nextFiles[file];
      output = [line('success', 'Удалён файл: ' + name)];
    }
  } else if (cmd === 'findstr') {
    const [needle, name] = parseArgs(args);
    const file = Object.keys(files).find(path =>
      parentPath(path).toLowerCase() === cwd.toLowerCase() &&
      baseName(path).toLowerCase() === String(name || '').toLowerCase()
    );
    if (!needle || !name) {
      output = [line('error', 'Использование: findstr TEXT FILE')];
    } else if (!isSafeName(name)) {
      output = [line('error', 'Укажи имя файла из текущей папки.')];
    } else if (!file) {
      output = [line('error', 'Файл не найден: ' + name)];
    } else {
      const matches = files[file].split('\n')
        .map((text, index) => ({ text, index }))
        .filter(item => item.text.toLowerCase().includes(needle.toLowerCase()));
      output = matches.length
        ? [
            line('muted', 'Совпадения в ' + name + ':'),
            ...matches.map(item => line('plain', String(item.index + 1).padStart(3, '0') + ': ' + item.text))
          ]
        : [line('muted', 'Совпадений не найдено.')];
    }
  } else if (cmd === 'echo') {
    const redirect = args.match(/^(.*?)\s*>\s*(.+)$/);
    if (!redirect) {
      output = [line('plain', args)];
    } else {
      const name = redirect[2].trim().replace(/^"|"$/g, '');
      if (!isSafeName(name)) {
        output = [line('error', 'Укажи корректное имя файла.')];
      } else if (directories.some(path => path.toLowerCase() === joinPath(cwd, name).toLowerCase())) {
        output = [line('error', 'Папка с таким именем уже существует: ' + name)];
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
    output = [
      line('error', 'Команда не найдена: ' + input),
      line('muted', 'Введи help, чтобы увидеть доступные команды.')
    ];
  }

  return {
    cwd: nextCwd,
    directories: nextDirectories,
    files: nextFiles,
    lines: [...lines, { kind: 'command', text: input, prompt }, ...output].slice(-160),
    history: nextHistory,
    clear: false
  };
}

export { initialLines, BASE_DIRS, BASE_FILES, parentPath, baseName, joinPath };
