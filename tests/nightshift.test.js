import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROGRESS_KEY,
  TERMINAL_KEY,
  readProgress,
  saveProgress,
  readTerminalState,
  saveTerminalState,
  readString,
  writeString
} from '../src/lib/storage.js';
import { createInitialTerminalState, executeTerminalCommand } from '../src/lib/terminalEngine.js';

function createStorage(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    values
  };
}

function run(state, command) {
  return executeTerminalCommand(state, command);
}

test('reads existing progress format and preserves all progress groups', () => {
  const storage = createStorage({
    [PROGRESS_KEY]: JSON.stringify({ done: ['cmd'], passed: ['m1'], pythonPassed: ['py1'] })
  });
  assert.deepEqual(readProgress(storage), {
    done: ['cmd'],
    passed: ['m1'],
    pythonPassed: ['py1']
  });
});

test('corrupted progress JSON falls back safely', () => {
  const storage = createStorage({ [PROGRESS_KEY]: '{broken' });
  assert.deepEqual(readProgress(storage), { done: [], passed: [], pythonPassed: [] });
});

test('progress saves and loads without changing its existing shape', () => {
  const storage = createStorage();
  const progress = { done: ['cmd', 'files'], passed: ['m2'], pythonPassed: ['py2'] };
  assert.equal(saveProgress(progress, storage), true);
  assert.deepEqual(readProgress(storage), progress);
});

test('terminal state persists current directory, created files and command history', () => {
  const storage = createStorage();
  const initial = readTerminalState(storage);
  const state = {
    ...initial,
    cwd: 'C:\\NIGHTSHIFT\\LAB\\projects',
    directories: [...initial.directories, 'C:\\NIGHTSHIFT\\LAB\\practice'],
    files: { ...initial.files, 'C:\\NIGHTSHIFT\\LAB\\notes\\new.txt': 'saved note' },
    lines: [...initial.lines, { kind: 'command', text: 'dir', prompt: 'guest@nightshift:~$' }],
    history: [...initial.history, 'dir']
  };
  assert.equal(saveTerminalState(state, storage), true);
  const restored = readTerminalState(storage);
  assert.equal(restored.cwd, state.cwd);
  assert.equal(restored.files['C:\\NIGHTSHIFT\\LAB\\notes\\new.txt'], 'saved note');
  assert.equal(restored.lines.at(-1).text, 'dir');
  assert.deepEqual(restored.history, ['dir']);
  assert.ok(restored.directories.includes('C:\\NIGHTSHIFT\\LAB\\practice'));
  assert.ok(storage.values.has(TERMINAL_KEY));
});

test('empty terminal history remains empty after reload', () => {
  const storage = createStorage();
  const state = { ...createInitialTerminalState(), lines: [] };
  saveTerminalState(state, storage);
  assert.deepEqual(readTerminalState(storage).lines, []);
});

test('invalid terminal paths are rejected and safe defaults are restored', () => {
  const storage = createStorage({
    [TERMINAL_KEY]: JSON.stringify({
      cwd: '/etc',
      directories: ['/etc'],
      files: { '/etc/passwd': 'not a real file' },
      lines: [{ kind: 'unknown', text: 'bad' }]
    })
  });
  const restored = readTerminalState(storage);
  assert.equal(restored.cwd, 'C:\\NIGHTSHIFT\\LAB');
  assert.ok(restored.directories.every(path => path.startsWith('C:\\')));
  assert.ok(!Object.keys(restored.files).some(path => path.startsWith('/')));
  assert.ok(restored.lines.length > 0);
});

test('Python editor content uses guarded string storage', () => {
  const storage = createStorage();
  assert.equal(readString('python-code', 'starter', storage), 'starter');
  assert.equal(writeString('python-code', 'print(42)', storage), true);
  assert.equal(readString('python-code', '', storage), 'print(42)');
});

test('storage quota and access errors do not crash the app', () => {
  const brokenStorage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota exceeded'); }
  };
  assert.deepEqual(readProgress(brokenStorage), { done: [], passed: [], pythonPassed: [] });
  assert.equal(saveProgress({ done: [], passed: [], pythonPassed: [] }, brokenStorage), false);
});

test('help lists supported sandbox commands', () => {
  const state = run(createInitialTerminalState(), 'help');
  assert.ok(state.lines.some(item => item.text.includes('mkdir NAME')));
  assert.equal(state.lines.at(-1).kind, 'muted');
});

test('dir lists the initial virtual files and folders', () => {
  const state = run(createInitialTerminalState(), 'dir');
  assert.ok(state.lines.some(item => item.text.includes('first_script.py')));
  assert.ok(state.lines.some(item => item.text.includes('projects')));
});

test('cd changes the virtual current directory and cd .. returns to parent', () => {
  const inProjects = run(createInitialTerminalState(), 'cd projects');
  assert.equal(inProjects.cwd, 'C:\\NIGHTSHIFT\\LAB\\projects');
  const parent = run(inProjects, 'cd ..');
  assert.equal(parent.cwd, 'C:\\NIGHTSHIFT\\LAB');
});

test('mkdir creates a directory and rejects invalid names', () => {
  const initial = createInitialTerminalState();
  const created = run(initial, 'mkdir practice');
  assert.ok(created.directories.includes('C:\\NIGHTSHIFT\\LAB\\practice'));
  const rejected = run(initial, 'mkdir ../outside');
  assert.equal(rejected.lines.at(-1).kind, 'error');
});

test('echo redirection creates a file and type reads it back', () => {
  const initial = createInitialTerminalState();
  const written = run(initial, 'echo hello from lab > note.txt');
  assert.equal(written.files['C:\\NIGHTSHIFT\\LAB\\note.txt'], 'hello from lab');
  const read = run(written, 'type note.txt');
  assert.equal(read.lines.at(-1).text, 'hello from lab');
});

test('clear empties history without resetting the virtual filesystem', () => {
  const created = run(createInitialTerminalState(), 'mkdir practice');
  const cleared = run(created, 'clear');
  assert.deepEqual(cleared.lines, []);
  assert.ok(cleared.directories.includes('C:\\NIGHTSHIFT\\LAB\\practice'));
  assert.deepEqual(cleared.history, ['mkdir practice', 'clear']);
  assert.equal(cleared.clear, true);
});

test('resetlab restores the initial virtual filesystem', () => {
  const initial = createInitialTerminalState();
  const changed = run(initial, 'echo custom > custom.txt');
  const reset = run(changed, 'resetlab');
  assert.equal(reset.files['C:\\NIGHTSHIFT\\LAB\\custom.txt'], undefined);
  assert.equal(reset.cwd, initial.cwd);
  assert.deepEqual(reset.directories, initial.directories);
});

test('unknown commands return a useful error instead of executing on the host', () => {
  const state = run(createInitialTerminalState(), 'sudo rm -rf /');
  assert.equal(state.lines.at(-2).kind, 'error');
  assert.ok(state.lines.at(-1).text.includes('help'));
});

test('empty terminal history remains empty after reload', () => {
  const storage = createStorage();
  const state = { ...createInitialTerminalState(), lines: [] };
  saveTerminalState(state, storage);
  assert.deepEqual(readTerminalState(storage).lines, []);
});

test('invalid terminal paths are rejected and safe defaults are restored', () => {
  const storage = createStorage({
    [TERMINAL_KEY]: JSON.stringify({
      cwd: '/etc',
      directories: ['/etc'],
      files: { '/etc/passwd': 'not a real file' },
      lines: [{ kind: 'unknown', text: 'bad' }]
    })
  });
  const restored = readTerminalState(storage);
  assert.equal(restored.cwd, 'C:\\NIGHTSHIFT\\LAB');
  assert.ok(restored.directories.every(path => path.startsWith('C:\\')));
  assert.ok(!Object.keys(restored.files).some(path => path.startsWith('/')));
  assert.ok(restored.lines.length > 0);
});

test('Python editor content uses guarded string storage', () => {
  const storage = createStorage();
  assert.equal(readString('python-code', 'starter', storage), 'starter');
  assert.equal(writeString('python-code', 'print(42)', storage), true);
  assert.equal(readString('python-code', '', storage), 'print(42)');
});

test('storage quota and access errors do not crash the app', () => {
  const brokenStorage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota exceeded'); }
  };
  assert.deepEqual(readProgress(brokenStorage), { done: [], passed: [], pythonPassed: [] });
  assert.equal(saveProgress({ done: [], passed: [], pythonPassed: [] }, brokenStorage), false);
});

test('help lists supported sandbox commands', () => {
  const state = run(createInitialTerminalState(), 'help');
  assert.ok(state.lines.some(item => item.text.includes('mkdir NAME')));
  assert.equal(state.lines.at(-1).kind, 'muted');
});

test('dir lists the initial virtual files and folders', () => {
  const state = run(createInitialTerminalState(), 'dir');
  assert.ok(state.lines.some(item => item.text.includes('first_script.py')));
  assert.ok(state.lines.some(item => item.text.includes('projects')));
});

test('cd changes the virtual current directory and cd .. returns to parent', () => {
  const inProjects = run(createInitialTerminalState(), 'cd projects');
  assert.equal(inProjects.cwd, 'C:\\NIGHTSHIFT\\LAB\\projects');
  const parent = run(inProjects, 'cd ..');
  assert.equal(parent.cwd, 'C:\\NIGHTSHIFT\\LAB');
});

test('mkdir creates a directory and rejects invalid names', () => {
  const initial = createInitialTerminalState();
  const created = run(initial, 'mkdir practice');
  assert.ok(created.directories.includes('C:\\NIGHTSHIFT\\LAB\\practice'));
  const rejected = run(initial, 'mkdir ../outside');
  assert.equal(rejected.lines.at(-1).kind, 'error');
});

test('echo redirection creates a file and type reads it back', () => {
  const initial = createInitialTerminalState();
  const written = run(initial, 'echo hello from lab > note.txt');
  assert.equal(written.files['C:\\NIGHTSHIFT\\LAB\\note.txt'], 'hello from lab');
  const read = run(written, 'type note.txt');
  assert.equal(read.lines.at(-1).text, 'hello from lab');
});

test('clear empties history without resetting the virtual filesystem', () => {
  const created = run(createInitialTerminalState(), 'mkdir practice');
  const cleared = run(created, 'clear');
  assert.deepEqual(cleared.lines, []);
  assert.ok(cleared.directories.includes('C:\\NIGHTSHIFT\\LAB\\practice'));
  assert.deepEqual(cleared.history, ['mkdir practice', 'clear']);
  assert.equal(cleared.clear, true);
});

test('resetlab restores the initial virtual filesystem', () => {
  const initial = createInitialTerminalState();
  const changed = run(initial, 'echo custom > custom.txt');
  const reset = run(changed, 'resetlab');
  assert.equal(reset.files['C:\\NIGHTSHIFT\\LAB\\custom.txt'], undefined);
  assert.equal(reset.cwd, initial.cwd);
  assert.deepEqual(reset.directories, initial.directories);
});

test('unknown commands return a useful error instead of executing on the host', () => {
  const state = run(createInitialTerminalState(), 'sudo rm -rf /');
  assert.equal(state.lines.at(-2).kind, 'error');
  assert.ok(state.lines.at(-1).text.includes('help'));
});


test('copy creates a duplicate file without modifying the source', () => {
  const initial = createInitialTerminalState();
  const copied = run(initial, 'copy readme.txt copy.txt');
  assert.equal(copied.files['C:\\NIGHTSHIFT\\LAB\\copy.txt'], initial.files['C:\\NIGHTSHIFT\\LAB\\readme.txt']);
  assert.equal(copied.files['C:\\NIGHTSHIFT\\LAB\\readme.txt'], initial.files['C:\\NIGHTSHIFT\\LAB\\readme.txt']);
});

test('copy refuses to overwrite an existing file', () => {
  const initial = createInitialTerminalState();
  const copied = run(initial, 'copy readme.txt first_script.py');
  assert.equal(copied.files['C:\\NIGHTSHIFT\\LAB\\first_script.py'], 'print("Hello, NIGHTSHIFT!")');
  assert.equal(copied.lines.at(-1).kind, 'error');
});

test('del removes only a file from the current directory', () => {
  const initial = run(createInitialTerminalState(), 'echo temporary > temporary.txt');
  const removed = run(initial, 'del temporary.txt');
  assert.equal(removed.files['C:\\NIGHTSHIFT\\LAB\\temporary.txt'], undefined);
  const unsafe = run(removed, 'del ..\\readme.txt');
  assert.equal(unsafe.lines.at(-1).kind, 'error');
});

test('ren changes a file name while preserving its contents', () => {
  const initial = createInitialTerminalState();
  const renamed = run(initial, 'ren readme.txt guide.txt');
  assert.equal(renamed.files['C:\\NIGHTSHIFT\\LAB\\guide.txt'], initial.files['C:\\NIGHTSHIFT\\LAB\\readme.txt']);
  assert.equal(renamed.files['C:\\NIGHTSHIFT\\LAB\\readme.txt'], undefined);
});

test('tree prints nested virtual folders and files', () => {
  const state = run(createInitialTerminalState(), 'tree');
  assert.ok(state.lines.some(item => item.text.includes('projects')));
  assert.ok(state.lines.some(item => item.text.includes('todo.txt')));
  assert.ok(state.lines.some(item => item.text.includes('commands.txt')));
});

test('findstr searches file contents without changing them', () => {
  const initial = createInitialTerminalState();
  const found = run(initial, 'findstr Understand readme.txt');
  assert.ok(found.lines.some(item => item.text.includes('Understand the code')));
  assert.equal(found.files, initial.files);
});

test('history survives cls and can be printed from the virtual shell', () => {
  const initial = createInitialTerminalState();
  const first = run(initial, 'pwd');
  const cleared = run(first, 'cls');
  assert.deepEqual(cleared.history, ['pwd', 'cls']);
  const shown = run(cleared, 'history');
  assert.ok(shown.lines.some(item => item.text.includes('pwd')));
  assert.ok(shown.lines.some(item => item.text.includes('history')));
});

test('history is capped at one hundred commands', () => {
  let state = createInitialTerminalState();
  for (let index = 0; index < 105; index += 1) {
    state = run(state, 'echo ' + index);
  }
  assert.equal(state.history.length, 100);
  assert.equal(state.history[0], 'echo 5');
  assert.equal(state.history.at(-1), 'echo 104');
});


test('empty virtual file directory remains empty after reload', () => {
  const storage = createStorage();
  const state = { ...createInitialTerminalState(), files: {} };
  saveTerminalState(state, storage);
  assert.deepEqual(readTerminalState(storage).files, {});
});

test('echo cannot create a file with the same name as a folder', () => {
  const state = run(createInitialTerminalState(), 'echo collision > projects');
  assert.equal(state.files['C:\\NIGHTSHIFT\\LAB\\projects'], undefined);
  assert.equal(state.lines.at(-1).kind, 'error');
});

test('copy cannot create a file with the same name as a folder', () => {
  const state = run(createInitialTerminalState(), 'copy readme.txt projects');
  assert.equal(state.files['C:\\NIGHTSHIFT\\LAB\\projects'], undefined);
  assert.equal(state.lines.at(-1).kind, 'error');
});

test('history numbering starts at 01', () => {
  const state = run(createInitialTerminalState(), 'history');
  assert.ok(state.lines.some(item => item.text.startsWith('01  history')));
});
