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
    lines: [...initial.lines, { kind: 'command', text: 'dir', prompt: 'guest@nightshift:~$' }]
  };
  assert.equal(saveTerminalState(state, storage), true);
  const restored = readTerminalState(storage);
  assert.equal(restored.cwd, state.cwd);
  assert.equal(restored.files['C:\\NIGHTSHIFT\\LAB\\notes\\new.txt'], 'saved note');
  assert.equal(restored.lines.at(-1).text, 'dir');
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
