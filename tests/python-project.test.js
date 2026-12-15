import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PYTHON_CODE_KEY,
  PYTHON_PROJECT_KEY,
  readPythonProject,
  savePythonProject,
  normalizePythonProject
} from '../src/lib/storage.js';

function createStorage(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    values
  };
}

test('migrates the previous single-file Python editor into main.py', () => {
  const storage = createStorage({
    [PYTHON_CODE_KEY]: 'print("old project")'
  });
  const project = readPythonProject('print("default")', storage);
  assert.equal(project.activeFile, 'main.py');
  assert.deepEqual(project.files, [{ name: 'main.py', content: 'print("old project")' }]);
});

test('uses the starter example when no previous Python code exists', () => {
  const project = readPythonProject('print("starter")', createStorage());
  assert.deepEqual(project.files, [{ name: 'main.py', content: 'print("starter")' }]);
});

test('saves and restores multiple project files and active tab', () => {
  const storage = createStorage();
  const project = {
    activeFile: 'helpers.py',
    files: [
      { name: 'main.py', content: 'from helpers import greet\nprint(greet())' },
      { name: 'helpers.py', content: 'def greet():\n    return "hello"' }
    ]
  };
  assert.equal(savePythonProject(project, storage), true);
  assert.deepEqual(readPythonProject('', storage), project);
  assert.equal(storage.values.has(PYTHON_PROJECT_KEY), true);
  assert.equal(storage.values.get(PYTHON_CODE_KEY), project.files[0].content);
});

test('rejects unsafe paths, invalid extensions and duplicate names', () => {
  const project = normalizePythonProject({
    activeFile: '../secret.py',
    files: [
      { name: '../secret.py', content: 'bad' },
      { name: 'main.txt', content: 'bad' },
      { name: 'main.py', content: 'print(1)' },
      { name: 'MAIN.PY', content: 'print(2)' },
      { name: 'helpers.py', content: 'print(3)' }
    ]
  });
  assert.deepEqual(project.files.map(file => file.name), ['main.py', 'helpers.py']);
  assert.equal(project.activeFile, 'main.py');
});

test('limits the number and size of saved files', () => {
  const files = Array.from({ length: 25 }, (_, index) => ({
    name: 'file' + index + '.py',
    content: 'x'.repeat(60000)
  }));
  const project = normalizePythonProject({ activeFile: 'file24.py', files });
  assert.equal(project.files.length, 20);
  assert.equal(project.files[0].content.length, 50000);
  assert.equal(project.activeFile, 'file0.py');
});

test('falls back to main.py when saved project has no valid files', () => {
  const project = normalizePythonProject({
    activeFile: 'bad.py',
    files: [{ name: '../../bad.py', content: 'invalid' }]
  }, 'print("safe")');
  assert.deepEqual(project, {
    activeFile: 'main.py',
    files: [{ name: 'main.py', content: 'print("safe")' }]
  });
});

test('storage quota failures do not crash Python project saving', () => {
  const brokenStorage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota exceeded'); }
  };
  assert.equal(savePythonProject({
    activeFile: 'main.py',
    files: [{ name: 'main.py', content: 'print(1)' }]
  }, brokenStorage), false);
});
