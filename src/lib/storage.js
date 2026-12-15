import { createInitialTerminalState } from './terminalEngine.js';

export const PROGRESS_KEY = 'nightshift-progress-v1';
export const TERMINAL_KEY = 'nightshift-terminal-v1';

function resolveStorage(storage) {
  if (storage) return storage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readJson(key, fallback, storage) {
  const target = resolveStorage(storage);
  if (!target) return fallback;
  try {
    const raw = target.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJson(key, value, storage) {
  const target = resolveStorage(storage);
  if (!target) return false;
  try {
    target.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function readString(key, fallback = '', storage) {
  const target = resolveStorage(storage);
  if (!target) return fallback;
  try {
    const value = target.getItem(key);
    return typeof value === 'string' ? value : fallback;
  } catch {
    return fallback;
  }
}

export function writeString(key, value, storage) {
  const target = resolveStorage(storage);
  if (!target) return false;
  try {
    target.setItem(key, String(value));
    return true;
  } catch {
    return false;
  }
}

function cleanStringArray(value, fallback = []) {
  if (!Array.isArray(value)) return fallback;
  return value.filter(item => typeof item === 'string').slice(0, 500);
}

export function readProgress(storage) {
  const raw = readJson(PROGRESS_KEY, {}, storage);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { done: [], passed: [], pythonPassed: [] };
  }
  return {
    done: cleanStringArray(raw.done),
    passed: cleanStringArray(raw.passed),
    pythonPassed: cleanStringArray(raw.pythonPassed)
  };
}

export function saveProgress(progress, storage) {
  return writeJson(PROGRESS_KEY, {
    done: cleanStringArray(progress?.done),
    passed: cleanStringArray(progress?.passed),
    pythonPassed: cleanStringArray(progress?.pythonPassed)
  }, storage);
}

export function normalizeTerminalState(raw) {
  const fallback = createInitialTerminalState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback;

  const directories = Array.isArray(raw.directories)
    ? [...new Set(raw.directories.filter(path => typeof path === 'string' && path.startsWith('C:\\')))].slice(0, 500)
    : fallback.directories;

  const files = {};
  const hasFileObject = raw.files && typeof raw.files === 'object' && !Array.isArray(raw.files);
  const rawFileCount = hasFileObject ? Object.keys(raw.files).length : 0;
  if (hasFileObject) {
    Object.entries(raw.files).slice(0, 500).forEach(([path, content]) => {
      if (typeof path === 'string' && path.startsWith('C:\\') && typeof content === 'string' && content.length <= 100000) {
        files[path] = content;
      }
    });
  }

  const cwd = typeof raw.cwd === 'string' && directories.some(path => path.toLowerCase() === raw.cwd.toLowerCase())
    ? raw.cwd
    : fallback.cwd;

  const allowedKinds = new Set(['system', 'muted', 'success', 'error', 'plain', 'command']);
  const storedLines = Array.isArray(raw.lines)
    ? raw.lines.filter(item => item && typeof item.text === 'string' && allowedKinds.has(item.kind))
        .slice(-160)
        .map(item => ({
          kind: item.kind,
          text: item.text.slice(0, 4000),
          ...(typeof item.prompt === 'string' ? { prompt: item.prompt.slice(0, 200) } : {})
        }))
    : null;
  const lines = storedLines === null || (raw.lines.length > 0 && storedLines.length === 0)
    ? fallback.lines
    : storedLines;

  const history = Array.isArray(raw.history)
    ? raw.history.filter(item => typeof item === 'string').slice(-100)
    : fallback.history;

  return {
    cwd,
    directories: directories.length ? directories : fallback.directories,
    files: hasFileObject && rawFileCount === 0 ? {} : Object.keys(files).length ? files : fallback.files,
    lines,
    history
  };
}

export function readTerminalState(storage) {
  return normalizeTerminalState(readJson(TERMINAL_KEY, null, storage));
}

export function saveTerminalState(state, storage) {
  return writeJson(TERMINAL_KEY, normalizeTerminalState(state), storage);
}


export const PYTHON_CODE_KEY = 'nightshift-python-code-v1';
export const PYTHON_PROJECT_KEY = 'nightshift-python-project-v1';
export const PYTHON_MAX_FILES = 20;
export const PYTHON_MAX_FILE_SIZE = 50000;

export function normalizePythonProject(raw, fallbackCode = '') {
  const fallback = {
    activeFile: 'main.py',
    files: [{ name: 'main.py', content: String(fallbackCode).slice(0, PYTHON_MAX_FILE_SIZE) }]
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.files)) return fallback;

  const seen = new Set();
  const files = [];
  for (const file of raw.files) {
    if (!file || typeof file.name !== 'string' || typeof file.content !== 'string') continue;
    if (!/^[A-Za-z_][A-Za-z0-9_-]{0,31}\.py$/.test(file.name)) continue;
    const normalizedName = file.name.toLowerCase();
    if (seen.has(normalizedName)) continue;
    seen.add(normalizedName);
    files.push({ name: file.name, content: file.content.slice(0, PYTHON_MAX_FILE_SIZE) });
    if (files.length >= PYTHON_MAX_FILES) break;
  }

  if (!files.length) return fallback;
  const activeFile = files.some(file => file.name === raw.activeFile) ? raw.activeFile : files[0].name;
  return { activeFile, files };
}

export function readPythonProject(fallbackCode = '', storage) {
  const raw = readJson(PYTHON_PROJECT_KEY, null, storage);
  if (raw === null) {
    return {
      activeFile: 'main.py',
      files: [{ name: 'main.py', content: readString(PYTHON_CODE_KEY, fallbackCode, storage).slice(0, PYTHON_MAX_FILE_SIZE) }]
    };
  }
  return normalizePythonProject(raw, fallbackCode);
}

export function savePythonProject(project, storage) {
  const normalized = normalizePythonProject(project);
  const saved = writeJson(PYTHON_PROJECT_KEY, normalized, storage);
  const mainFile = normalized.files.find(file => file.name === 'main.py');
  if (mainFile) writeString(PYTHON_CODE_KEY, mainFile.content, storage);
  return saved;
}
