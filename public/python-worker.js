let runtimePromise;

async function getRuntime(id) {
  if (!runtimePromise) {
    self.postMessage({ type: 'status', id, status: 'loading' });
    runtimePromise = import('https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.mjs')
      .then(({ loadPyodide }) => loadPyodide({
        indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/'
      }));
  }
  return runtimePromise;
}

self.onmessage = async (event) => {
  const { id, code, files = [], activeFile = 'main.py' } = event.data || {};
  if (!id || typeof code !== 'string') return;

  try {
    const pyodide = await getRuntime(id);
    self.postMessage({ type: 'status', id, status: 'running' });

    const workspace = '/home/pyodide/nightshift';
    pyodide.FS.mkdirTree(workspace);

    for (const entry of pyodide.FS.readdir(workspace)) {
      if (entry === '.' || entry === '..') continue;
      try {
        pyodide.FS.unlink(workspace + '/' + entry);
      } catch {
        // Only regular project files are created in this workspace.
      }
    }

    const safeFiles = Array.isArray(files)
      ? files.filter(file =>
          file &&
          typeof file.name === 'string' &&
          /^[A-Za-z_][A-Za-z0-9_-]{0,31}\.py$/.test(file.name) &&
          typeof file.content === 'string' &&
          file.content.length <= 50000
        ).slice(0, 20)
      : [];

    const safeActiveFile = typeof activeFile === 'string' && /^[A-Za-z_][A-Za-z0-9_-]{0,31}\.py$/.test(activeFile)
      ? activeFile
      : 'main.py';
    const active = safeFiles.find(file => file.name === safeActiveFile);
    if (active) active.content = code;
    else if (safeFiles.length < 20) safeFiles.push({ name: safeActiveFile, content: code });
    else safeFiles[0] = { name: safeActiveFile, content: code };

    for (const file of safeFiles) {
      pyodide.FS.writeFile(workspace + '/' + file.name, file.content);
    }

    const modules = safeFiles
      .map(file => file.name.replace(/\.py$/i, ''))
      .filter(name => name !== '__init__');
    const setup = [
      'import os, sys, importlib',
      'workspace = ' + JSON.stringify(workspace),
      'os.chdir(workspace)',
      'if workspace not in sys.path: sys.path.insert(0, workspace)',
      'for module_name in ' + JSON.stringify(modules) + ':',
      '    sys.modules.pop(module_name, None)',
      'importlib.invalidate_caches()'
    ].join('\n');
    pyodide.runPython(setup);

    let output = '';
    let errors = '';
    pyodide.setStdout({ batched: (message) => { output += message + '\n'; } });
    pyodide.setStderr({ batched: (message) => { errors += message + '\n'; } });

    await pyodide.runPythonAsync(code);

    self.postMessage({
      type: 'result',
      id,
      output: output.trimEnd(),
      errors: errors.trimEnd()
    });
  } catch (error) {
    self.postMessage({
      type: 'result',
      id,
      output: '',
      errors: '',
      error: error && error.message ? error.message : String(error)
    });
  }
};
