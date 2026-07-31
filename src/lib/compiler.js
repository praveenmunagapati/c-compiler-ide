// ── Compiler Pipeline ──────────────────────────────────────────────────

export function runPipeline(execute, vfs, actions, editorRef) {
  const CJS = window.CompilerJS;
  if (!CJS) {
    actions.termLog('CompilerJS engine not loaded.', 'err');
    return;
  }

  let entryPath = null;
  // Try active tab first
  const activeTab = actions.getActiveTab?.() || null;
  if (activeTab && activeTab.endsWith('.c') && vfs.exists(activeTab)) {
    entryPath = activeTab;
  }
  if (!entryPath && vfs.exists('main.c')) {
    entryPath = 'main.c';
  }
  if (!entryPath) {
    const cFiles = vfs.list().filter(p => p.endsWith('.c'));
    entryPath = cFiles.length > 0 ? cFiles[0] : null;
  }

  if (!entryPath) {
    actions.termLog('No C source file (.c) available to compile.', 'err');
    return;
  }

  const entryFile = vfs.read(entryPath);
  if (!entryFile) {
    actions.termLog(`File ${entryPath} not found.`, 'err');
    return;
  }

  const source = entryFile.content;
  actions.switchPanelTab('terminal');
  actions.setTerminalLines([]);
  actions.termLog(`[Build] Compiling target: ${entryPath}…`);

  const errors = [];
  const warnings = [];

  try {
    const ppText = extractPreprocessed(CJS, entryPath, source, errors);
    actions.outputLog('[1/4] Preprocessed C source compiled.');

    const astText = extractAST(CJS, entryPath, source, errors);
    actions.outputLog('[2/4] Parsed Abstract Syntax Tree.');

    const wasmInfo = extractWasm(CJS, entryPath, source, errors, warnings, vfs);

    let sectionSummary = `=== WASM Binary Sections for ${entryPath} ===\n\n`;
    for (const sec of wasmInfo.sections) {
      sectionSummary += `Section ${sec.id} (${sec.name}): ${sec.length.toLocaleString()} bytes @ offset ${sec.offset}\n`;
    }
    sectionSummary += `\nTotal: ${wasmInfo.bytes.length.toLocaleString()} bytes, ${wasmInfo.sections.length} sections\n`;

    actions.outputLog(`[3/4] WebAssembly Codegen complete (${wasmInfo.bytes.length} bytes).`);

    actions.setCompilationOutputs({
      pp: ppText,
      ast: astText,
      wat: wasmInfo.wastText,
      sec: sectionSummary,
    });

    for (const w of warnings) {
      actions.termLog(`[Warning] ${w}`, 'warn');
    }

    actions.setBuildStatus('success', `Build OK (${wasmInfo.bytes.length} B)`);
    actions.setDiagnostics(errors, warnings);

    // Apply Monaco markers
    if (window.monaco && editorRef?.current) {
      const uri = window.monaco.Uri.parse('vfs:///' + entryPath);
      const model = window.monaco.editor.getModel(uri);
      if (model) {
        const markers = [];
        errors.forEach(e => {
          const match = e.match(/(\d+):(.*)/);
          const line = match ? parseInt(match[1], 10) : 1;
          const msg = match ? match[2] : e;
          markers.push({
            startLineNumber: line, startColumn: 1,
            endLineNumber: line, endColumn: 100,
            message: msg,
            severity: window.monaco.MarkerSeverity.Error,
          });
        });
        warnings.forEach(w => {
          const match = w.match(/(\d+):(.*)/);
          const line = match ? parseInt(match[1], 10) : 1;
          const msg = match ? match[2] : w;
          markers.push({
            startLineNumber: line, startColumn: 1,
            endLineNumber: line, endColumn: 100,
            message: msg,
            severity: window.monaco.MarkerSeverity.Warning,
          });
        });
        window.monaco.editor.setModelMarkers(model, 'c-compiler', markers);
      }
    }

    if (execute) {
      actions.termLog('[4/4] Executing WebAssembly module…');
      executeWasm(wasmInfo.bytes, actions);
    } else {
      actions.termLog('[Build] Done. Check Compilation Stages Explorer to inspect outputs.');
    }
  } catch (err) {
    for (const e of errors) actions.termLog(`[Error] ${e}`, 'err');
    if (err.message) actions.termLog(`[Error] ${err.message}`, 'err');
    actions.setBuildStatus('error', 'Build failed');
    actions.setDiagnostics(errors, warnings);
  }
}

function extractPreprocessed(CJS, filename, source, errors) {
  const pp = CJS.createDefaultPPRegistry();
  const result = CJS.tokenize(CJS.intern(filename), source, pp);

  if (result.errors && result.errors.length > 0) {
    for (const err of result.errors)
      errors.push(`${err.filename || filename}:${err.line}: ${err.message}`);
    return '// Preprocessing failed — see terminal for details.';
  }

  const tokens = result.tokens;
  let out = '';
  let prevLine = -1;
  let prevFile = '';

  for (const t of tokens) {
    if (t.kind === CJS.TokenKind.EOS) continue;
    if (t.filename !== prevFile) {
      if (out.length > 0 && !out.endsWith('\n')) out += '\n';
      out += `# ${t.line} "${t.filename}"\n`;
      prevFile = t.filename;
      prevLine = t.line;
    } else if (t.line > prevLine) {
      const diff = t.line - prevLine;
      if (diff > 5) {
        out += `\n# ${t.line} "${t.filename}"\n`;
      } else {
        out += '\n'.repeat(diff);
      }
      prevLine = t.line;
    }
    if (t.flags && t.flags.hasSpace && !out.endsWith('\n') && !out.endsWith(' ')) {
      out += ' ';
    }
    out += t.text;
  }

  return out || '// Preprocessor produced no output.';
}

function extractAST(CJS, filename, source, errors) {
  const pp = CJS.createDefaultPPRegistry();
  const result = CJS.parseSource(CJS.intern(filename), source, pp);

  if (result.errors && result.errors.length > 0) {
    for (const err of result.errors)
      errors.push(`${err.filename || filename}:${err.line}: ${err.message}`);
    return '// Parsing failed — see terminal for details.';
  }

  const rawAst = CJS.dumpAst([result.translationUnit]);
  return formatAST(rawAst);
}

function formatAST(rawAstText) {
  if (!rawAstText || typeof rawAstText !== 'string') return rawAstText;

  const lines = rawAstText.split('\n');
  const parsedNodes = [];
  let importedCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;

    const match = line.match(/^(\s*)(.*)/);
    const indent = match && match[1] ? match[1].length : 0;
    const depth = Math.floor(indent / 2);
    const content = match ? match[2] : line;

    if (content.includes('(import)') && depth === 1) {
      importedCount++;
      while (i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        const nextMatch = nextLine.match(/^(\s*)/);
        const nextIndent = nextMatch && nextMatch[1] ? nextMatch[1].length : 0;
        if (Math.floor(nextIndent / 2) > depth) { i++; } else { break; }
      }
      continue;
    }

    parsedNodes.push({ depth, content });
  }

  if (parsedNodes.length === 0) return rawAstText;

  if (importedCount > 0) {
    parsedNodes.splice(1, 0, {
      depth: 1,
      content: `[${importedCount} stdlib imports collapsed]`,
    });
  }

  const out = [];
  for (let i = 0; i < parsedNodes.length; i++) {
    const node = parsedNodes[i];
    const depth = node.depth;
    let cleanContent = simplifyAstContent(node.content);

    if (depth === 0) { out.push('📦 ' + cleanContent); continue; }

    let isLast = true;
    for (let j = i + 1; j < parsedNodes.length; j++) {
      if (parsedNodes[j].depth === depth) { isLast = false; break; }
      if (parsedNodes[j].depth < depth) break;
    }

    let prefix = '';
    for (let d = 1; d < depth; d++) {
      let hasMore = false;
      for (let j = i + 1; j < parsedNodes.length; j++) {
        if (parsedNodes[j].depth === d) { hasMore = true; break; }
        if (parsedNodes[j].depth < d) break;
      }
      prefix += hasMore ? '│  ' : '   ';
    }
    out.push(prefix + (isLast ? '└─ ' : '├─ ') + cleanContent);
  }
  return out.join('\n');
}

function simplifyAstContent(raw) {
  let s = raw;
  s = s.replace(/\s*\$\d+/g, '');
  s = s.replace(/\s*\(def=\$\d+\)/g, '');
  s = s.replace(/\s*\(decl=\$\d+,\s*defn=\$\d+\)/g, '');
  s = s.replace(/\s*\(decl=\$\d+\)/g, '');

  if (s.startsWith('Translation Unit '))
    return 'TranslationUnit <' + s.substring(17).trim() + '>';
  if (s.startsWith('Decl DFunc'))
    return 'FunctionDecl ' + s.substring(s.indexOf('DFunc') + 5).trim();
  if (s.startsWith('Decl DVar'))
    return 'VarDecl ' + s.substring(s.indexOf('DVar') + 4).trim();
  if (s.endsWith(' parameters'))
    return 'Params(' + s.split(' ')[0] + ')';
  if (s.startsWith('Stmt SCompound:'))
    return 'CompoundStmt {' + s.substring(14).trim() + '}';
  if (s.startsWith('Stmt SExpr:')) return 'ExprStmt';
  if (s.startsWith('Stmt SReturn:')) return 'ReturnStmt';
  if (s.startsWith('Stmt SIf:')) return 'IfStmt';
  if (s.startsWith('Stmt SWhile:')) return 'WhileStmt';

  if (s.startsWith('Expr: Type=')) {
    const typeEnd = s.indexOf(' ', 11);
    const typeStr = typeEnd > -1 ? s.substring(11, typeEnd) : '';
    const rest = typeEnd > -1 ? s.substring(typeEnd + 1).trim() : s.substring(11);
    if (rest.startsWith('CALL ')) return 'CallExpr (' + rest.substring(5) + ') → ' + typeStr;
    if (rest.startsWith('IDENT ')) return 'Ident "' + rest.substring(6) + '" : ' + typeStr;
    if (rest.startsWith('STRING ')) return 'StringLit ' + rest.substring(7);
    if (rest.startsWith('INT ')) return 'IntLit ' + rest.substring(4);
    if (rest.startsWith('IMPLICIT_CAST ')) return 'ImplicitCast → ' + typeStr;
    if (rest.startsWith('DECAY ')) return 'Decay → ' + typeStr;
    return 'Expr ' + rest + ' : ' + typeStr;
  }

  return s;
}

function extractWasm(CJS, filename, source, errors, warnings, vfs) {
  let bytes = null;
  let wastText = '';
  let sections = [];

  const fakeFs = {
    readFileSync: (path) => {
      const cleanPath = path.replace(/^\/+/, '');
      const f = vfs.read(cleanPath) || vfs.read(path);
      if (f) return f.content;
      throw new Error('File not found: ' + path);
    }
  };

  const pp = CJS.createDefaultPPRegistry();
  const compileErrors = [];
  const writeErr = (s) => { compileErrors.push(s.replace(/\n$/, '')); };

  const compilerOptions = {
    allowImplicitFunctionDecl: true,
    allowEmptyParams: true,
  };

  const allCFiles = vfs.list().filter(p => p.endsWith('.c'));
  const compileUnits = [filename].concat(allCFiles.filter(p => p !== filename));

  try {
    const units = CJS.parseAllUnits(fakeFs, pp, compileUnits, {
      warningFlags: { pointerDecay: false, circularDependency: false },
      compilerOptions,
      writeErr,
    });

    const linkResult = CJS.linkTranslationUnits(units, compilerOptions);
    if (linkResult.errors && linkResult.errors.length > 0) {
      for (const err of linkResult.errors) errors.push('Link Error: ' + err.message);
      return { bytes: new Uint8Array(0), wastText: ';; Linking failed', sections: [] };
    }

    bytes = CJS.generateCode(units, 'a.wasm', { compilerOptions });
  } catch (e) {
    if (e.compilationFailed && compileErrors.length > 0) {
      for (const msg of compileErrors) errors.push(msg);
    } else {
      errors.push(e.message || String(e));
    }
  }

  if (bytes && bytes.length > 0) {
    sections = parseWasmSections(bytes);
    wastText = generateWastSummary(sections, bytes);
  } else {
    bytes = new Uint8Array(0);
    wastText = wastText || ';; (no WASM bytes produced)';
  }

  return { bytes, wastText, sections };
}

const SECTION_NAMES = {
  0:'Custom',1:'Type',2:'Import',3:'Function',4:'Table',5:'Memory',
  6:'Global',7:'Export',8:'Start',9:'Element',10:'Code',11:'Data',12:'DataCount',
};

function parseWasmSections(bytes) {
  const result = [];
  if (bytes.length < 8) return result;
  const magic = (bytes[0]<<24)|(bytes[1]<<16)|(bytes[2]<<8)|bytes[3];
  if (magic !== 0x0061736d) return result;
  let pos = 8;
  while (pos < bytes.length) {
    const id = bytes[pos++];
    let len = 0, shift = 0;
    while (pos < bytes.length) {
      const b = bytes[pos++];
      len |= (b & 0x7f) << shift;
      if (!(b & 0x80)) break;
      shift += 7;
    }
    result.push({ id, name: SECTION_NAMES[id]||`Unknown(${id})`, offset: pos, length: len });
    pos += len;
  }
  return result;
}

function generateWastSummary(sections, bytes) {
  let out = ';; WebAssembly Module\n';
  out += `;; Size: ${bytes.length} bytes | Sections: ${sections.length}\n\n`;
  out += '(module\n';
  for (const sec of sections) {
    out += `  ;; Section ${sec.id}: ${sec.name} (${sec.length} bytes @ ${sec.offset})\n`;
    if (sec.id === 2) out += '  ;; (host imports: libc, memory)\n';
    if (sec.id === 5) out += '  (memory (export "memory") 2)\n';
    if (sec.id === 7) out += '  ;; (exports: _start/main, memory)\n';
    if (sec.id === 10) out += `  ;; (${sec.length} bytes of function bodies)\n`;
    if (sec.id === 11) out += `  ;; (${sec.length} bytes of data segments)\n`;
  }
  out += ')\n';
  return out;
}

function executeWasm(bytes, actions) {
  if (!bytes || bytes.length === 0) {
    actions.termLog('[Runtime] No WASM binary available to execute.', 'err');
    return;
  }

  const hostUrl = new URL('host.js', window.location.href).href;
  const workerCode = `
    importScripts('${hostUrl}');
    self.onmessage = async function(e) {
      if (e.data.type !== 'run') return;
      const bytes = new Uint8Array(e.data.bytes);
      const decoder = new TextDecoder();
      try {
        const store = new self.BLOCK_FS.MemoryByteStore(1024 * 1024);
        const blockFS = self.BLOCK_FS.create(store);
        try { blockFS.mkdir('/tmp', 511); } catch(err) {}
        const exitCode = await runModule({
          bytes: bytes,
          args: ['a.out'],
          blockFsFactory: async function(ctx) {
            return { c: blockFS.toWasmEnv(ctx) };
          },
          writeOut: function(buf) {
            const text = (buf instanceof Uint8Array) ? decoder.decode(buf) : String(buf);
            self.postMessage({ type: 'stdout', text: text });
          },
          writeErr: function(buf) {
            const text = (buf instanceof Uint8Array) ? decoder.decode(buf) : String(buf);
            self.postMessage({ type: 'stderr', text: text });
          },
        });
        self.postMessage({ type: 'exit', code: exitCode });
      } catch(err) {
        self.postMessage({ type: 'error', message: err.message });
      }
    };
  `;

  try {
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'stdout') {
        m.text.split('\n').forEach((line, i, arr) => {
          if (line || i < arr.length - 1) {
            actions.termLog(line, 'out');
            actions.debugLog(line);
          }
        });
      } else if (m.type === 'stderr') {
        actions.termLog(m.text, 'err');
      } else if (m.type === 'exit') {
        actions.termLog(`[Process Exited] Return code: ${m.code}`);
        actions.debugLog(`Process exited with code ${m.code}`);
        worker.terminate();
        URL.revokeObjectURL(url);
      } else if (m.type === 'error') {
        actions.termLog(`[Runtime Error] ${m.message}`, 'err');
        worker.terminate();
        URL.revokeObjectURL(url);
      }
    };

    worker.onerror = (e) => {
      actions.termLog(`[Worker Exception] ${e.message}`, 'err');
      worker.terminate();
      URL.revokeObjectURL(url);
    };

    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    worker.postMessage({ type: 'run', bytes: buffer }, [buffer]);
  } catch (err) {
    actions.termLog(`[Worker Exception] ${err.message}`, 'err');
  }
}
