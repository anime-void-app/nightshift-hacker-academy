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
  const { id, code } = event.data || {};
  if (!id || typeof code !== 'string') return;

  try {
    const pyodide = await getRuntime(id);
    self.postMessage({ type: 'status', id, status: 'running' });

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
