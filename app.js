/**
 * C Compiler IDE — Visual Studio Code Architecture & Application Logic
 *
 * Features:
 *   - VS Code Activity Bar & Multi-View Sidebar (Explorer, Flowchart, Algorithm, Debug, Stages, Settings)
 *   - Mermaid.js Visual Flowchart Generator with Standard Symbols (Start/Stop, Process, Decision, IO)
 *   - C Code Pseudo-Algorithm Step Reconstructor
 *   - Clean Editor Tab Bar (Stage outputs stored in-memory in Stage Explorer)
 *   - C Pointer & Struct Memory Heap Simulator & Interactive Debugger
 *   - Command Palette & Quick Open Overlay (Ctrl+Shift+P / Ctrl+P / F1)
 */
(function () {
  "use strict";

  /* ══════════════════════════════════════════════════════════════════════
     CODE PRESETS
     ══════════════════════════════════════════════════════════════════════ */
  const PRESETS = {
    linkedlist: [
      'Linked List Pointers & Structs',
      `#include <stdio.h>\n#include <stdlib.h>\n\nstruct Node {\n    int data;\n    struct Node *next;\n};\n\nint main(void) {\n    struct Node *head = NULL;\n    struct Node *second = NULL;\n    struct Node *third = NULL;\n\n    head = (struct Node *)malloc(sizeof(struct Node));\n    second = (struct Node *)malloc(sizeof(struct Node));\n    third = (struct Node *)malloc(sizeof(struct Node));\n\n    if (!head || !second || !third) {\n        printf("Memory allocation failed\\n");\n        return 1;\n    }\n\n    head->data = 10;\n    head->next = second;\n\n    second->data = 20;\n    second->next = third;\n\n    third->data = 30;\n    third->next = NULL;\n\n    struct Node *temp = head;\n    while (temp != NULL) {\n        printf("%d -> ", temp->data);\n        temp = temp->next;\n    }\n    printf("NULL\\n");\n\n    temp = head;\n    while (temp != NULL) {\n        struct Node *next = temp->next;\n        free(temp);\n        temp = next;\n    }\n\n    return 0;\n}\n`
    ],
    hello: [
      'Hello World',
      '#include <stdio.h>\n\nint main(void) {\n    printf("Hello, World!\\n");\n    return 0;\n}\n'
    ],
    macros: [
      'Preprocessor Macros',
      '#include <stdio.h>\n\n#define SQUARE(x) ((x) * (x))\n#define APP_NAME "C11 WASM IDE"\n\nint main(void) {\n    int v = 7;\n    printf("%s: %d^2 = %d\\n", APP_NAME, v, SQUARE(v));\n    return 0;\n}\n'
    ],
    loops: [
      'Control Flow & Loops',
      '#include <stdio.h>\n\nint main(void) {\n    int sum = 0;\n    for (int i = 1; i <= 5; i++) {\n        if (i % 2 == 0)\n            printf("even: %d\\n", i);\n        else\n            printf("odd:  %d\\n", i);\n        sum += i;\n    }\n    printf("total = %d\\n", sum);\n    return 0;\n}\n'
    ],
    memory: [
      'Pointers & Heap Memory',
      '#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int n = 4;\n    int *arr = (int *)malloc(n * sizeof(int));\n    if (!arr) return 1;\n    for (int i = 0; i < n; i++)\n        arr[i] = (i + 1) * 10;\n    for (int i = 0; i < n; i++)\n        printf("arr[%d] = %d\\n", i, arr[i]);\n    free(arr);\n    return 0;\n}\n'
    ],
    structs: [
      'Structs & Typedef',
      '#include <stdio.h>\n\ntypedef struct {\n    int x;\n    int y;\n} Point;\n\nPoint add(Point a, Point b) {\n    Point r = { a.x + b.x, a.y + b.y };\n    return r;\n}\n\nint main(void) {\n    Point p = add((Point){1, 2}, (Point){3, 4});\n    printf("Point sum: (%d, %d)\\n", p.x, p.y);\n    return 0;\n}\n'
    ],
    recursion: [
      'Recursive Functions (Factorial & Fibonacci)',
      '#include <stdio.h>\n\nint factorial(int n) {\n    if (n <= 1)\n        return 1;\n    return n * factorial(n - 1);\n}\n\nint fibonacci(int n) {\n    if (n <= 0) return 0;\n    if (n == 1) return 1;\n    return fibonacci(n - 1) + fibonacci(n - 2);\n}\n\nint main(void) {\n    int num = 4;\n    int fact = factorial(num);\n    int fib = fibonacci(4);\n    printf("factorial(%d) = %d\\n", num, fact);\n    printf("fibonacci(4) = %d\\n", fib);\n    return 0;\n}\n'
    ],
  };

  /* ══════════════════════════════════════════════════════════════════════
     MODAL SYSTEM
     ══════════════════════════════════════════════════════════════════════ */
  const Modal = {
    show({ title, desc, placeholder, defaultValue, confirmText, isDanger, onConfirm }) {
      $('modal-title').textContent = title || 'Input';
      $('modal-desc').innerHTML = desc || '';
      const input = $('modal-input');
      input.placeholder = placeholder || '';
      input.value = defaultValue || '';

      const confirmBtn = $('btn-modal-confirm');
      confirmBtn.textContent = confirmText || 'Confirm';
      confirmBtn.style.background = isDanger ? 'var(--vsc-red)' : 'var(--vsc-blue)';

      $('modal-overlay').classList.remove('hidden');
      setTimeout(() => { input.focus(); input.select(); }, 50);

      const handleConfirm = () => {
        const val = input.value.trim();
        this.close();
        if (onConfirm) onConfirm(val);
      };

      confirmBtn.onclick = handleConfirm;
      input.onkeydown = (e) => {
        if (e.key === 'Enter') handleConfirm();
        if (e.key === 'Escape') this.close();
      };
      $('btn-modal-cancel').onclick = () => this.close();
      $('btn-modal-close').onclick = () => this.close();
    },
    close() {
      $('modal-overlay').classList.add('hidden');
    }
  };

  const ContextMenu = {
    _targetPath: null,
    show(x, y, path) {
      this._targetPath = path;
      const menu = $('context-menu');
      menu.style.left = Math.min(x, window.innerWidth - 170) + 'px';
      menu.style.top = Math.min(y, window.innerHeight - 150) + 'px';
      menu.classList.remove('hidden');

      const file = VFS.read(path);
      const isGen = file?.readOnly;
      $('ctx-rename').style.display = isGen ? 'none' : 'flex';
      $('ctx-delete').style.display = isGen ? 'none' : 'flex';
    },
    hide() {
      $('context-menu').classList.add('hidden');
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
     VIRTUAL FILE SYSTEM (VFS)
     ══════════════════════════════════════════════════════════════════════ */
  const VFS = {
    _files: new Map(),

    write(path, content, opts = {}) {
      this._files.set(path, {
        content: content,
        language: opts.language || langFromExt(path),
        readOnly: opts.readOnly || false,
        dirty: opts.dirty || false,
      });
      FileExplorer.render();
      SCM.updateStatus();
    },

    read(path) {
      return this._files.get(path) || null;
    },

    exists(path) {
      return this._files.has(path);
    },

    remove(path) {
      if (!this._files.has(path)) return;
      this._files.delete(path);
      Tabs.close(path);
      FileExplorer.render();
      SCM.updateStatus();
    },

    rename(oldPath, newPath) {
      if (!oldPath || !newPath || oldPath === newPath) return;
      if (!this._files.has(oldPath)) return;
      const fileData = this._files.get(oldPath);
      this._files.delete(oldPath);
      fileData.language = langFromExt(newPath);
      this._files.set(newPath, fileData);

      Tabs.rename(oldPath, newPath);
      FileExplorer.render();
      SCM.updateStatus();
    },

    list() {
      return Array.from(this._files.keys()).sort((a, b) => a.localeCompare(b));
    },
  };

  function langFromExt(path) {
    if (path.endsWith('.c') || path.endsWith('.h') || path.endsWith('.i')) return 'c';
    if (path.endsWith('.wat') || path.endsWith('.wast')) return 'wat';
    return 'plaintext';
  }

  function fileIcon(path) {
    if (path.endsWith('.c'))   return { icon: 'codicon-file-code', cls: 'icon-c' };
    if (path.endsWith('.h'))   return { icon: 'codicon-file-code', cls: 'icon-header' };
    if (path.endsWith('.i'))   return { icon: 'codicon-file-code', cls: 'icon-header' };
    if (path.endsWith('.ast')) return { icon: 'codicon-type-hierarchy', cls: 'icon-ast' };
    if (path.endsWith('.wat')) return { icon: 'codicon-file-binary', cls: 'icon-wasm' };
    if (path.endsWith('.wasm'))return { icon: 'codicon-file-binary', cls: 'icon-wasm' };
    if (path.endsWith('.txt')) return { icon: 'codicon-output', cls: 'icon-output' };
    return { icon: 'codicon-file', cls: 'icon-default' };
  }

  /* ══════════════════════════════════════════════════════════════════════
   MERMAID.JS VISUAL FLOWCHART GENERATOR
   ══════════════════════════════════════════════════════════════════════ */
  const FlowchartGenerator = {
    init() {
      if (window.mermaid) {
        try {
          mermaid.initialize({
            startOnLoad: false,
            theme: 'dark',
            flowchart: { curve: 'basis', htmlLabels: true }
          });
        } catch(e) {}
      }

      const btn = $('btn-flowchart-render');
      if (btn) btn.onclick = () => this.generateAndRender();
    },

    generateAndRender() {
      const activePath = Tabs.getActive();
      if (!activePath) return;
      const file = VFS.read(activePath);
      if (!file) return;

      const code = file.content;
      const mermaidDSL = this.parseCToMermaid(code);

      this.renderToContainer('flowchart-sidebar-container', mermaidDSL, 'svg-sidebar-flowchart');
      this.renderToContainer('flowchart-panel-container', mermaidDSL, 'svg-panel-flowchart');
    },

    parseCToMermaid(code) {
      const lines = code.split('\n');
      let nodeIdx = 1;
      let dsl = 'flowchart TD\n';

      const statements = [];
      let inMultiLineComment = false;

      lines.forEach((rawLine, idx) => {
        let l = rawLine.trim();
        if (!l) return;
        if (inMultiLineComment) {
          if (l.includes('*/')) {
            inMultiLineComment = false;
            l = l.substring(l.indexOf('*/') + 2).trim();
          } else return;
        }
        if (l.startsWith('/*')) {
          if (l.includes('*/')) {
            l = l.substring(l.indexOf('*/') + 2).trim();
          } else {
            inMultiLineComment = true;
            return;
          }
        }
        if (!l || l.startsWith('//') || l.startsWith('#')) return;
        statements.push({ text: l, lineNum: idx + 1 });
      });

      if (statements.length === 0) {
        return 'flowchart TD\n  Start(["▶ Empty Source File"])';
      }

      dsl += `  Start(["▶ Start Execution"])\n`;
      let prevNodes = ['Start'];

      let loopStack = [];
      let ifStack = [];

      statements.forEach((stmt) => {
        const text = stmt.text;
        if (text === '{' || text === '}') {
          if (text === '}') {
            if (loopStack.length > 0) {
              const loop = loopStack.pop();
              prevNodes.forEach(p => {
                dsl += `  ${p} --> ${loop.condId}\n`;
              });
              prevNodes = [loop.exitId];
            } else if (ifStack.length > 0) {
              const ifCtx = ifStack.pop();
              prevNodes = [...prevNodes, ...ifCtx.exitNodes];
            }
          }
          return;
        }

        const cleanText = text.replace(/"/g, "'").replace(/;/g, '');

        if (text.startsWith('while')) {
          const condMatch = text.match(/while\s*\((.+)\)/);
          const cond = condMatch ? condMatch[1].replace(/"/g, "'") : 'condition';
          const condId = `N${nodeIdx++}`;
          const exitId = `N${nodeIdx++}`;

          prevNodes.forEach(p => {
            dsl += `  ${p} --> ${condId}{"While Loop: ${cond}?"}\n`;
          });
          dsl += `  ${condId} -- False --> ${exitId}["Exit Loop"]\n`;

          const bodyStartId = `N${nodeIdx++}`;
          dsl += `  ${condId} -- True --> ${bodyStartId}["Loop Body"]\n`;

          loopStack.push({ condId, exitId });
          prevNodes = [bodyStartId];
          return;
        }

        if (text.startsWith('for')) {
          const condMatch = text.match(/for\s*\(([^;]*);([^;]*);([^)]*)\)/);
          const init = condMatch ? condMatch[1].trim() : '';
          const cond = condMatch ? condMatch[2].trim() : 'condition';
          const incr = condMatch ? condMatch[3].trim() : '';

          let currentPrev = prevNodes;
          if (init) {
            const initId = `N${nodeIdx++}`;
            currentPrev.forEach(p => {
              dsl += `  ${p} --> ${initId}["Init: ${init}"]\n`;
            });
            currentPrev = [initId];
          }

          const condId = `N${nodeIdx++}`;
          const exitId = `N${nodeIdx++}`;

          currentPrev.forEach(p => {
            dsl += `  ${p} --> ${condId}{"For Check: ${cond}?"}\n`;
          });
          dsl += `  ${condId} -- False --> ${exitId}["Exit Loop"]\n`;

          const bodyStartId = `N${nodeIdx++}`;
          dsl += `  ${condId} -- True --> ${bodyStartId}["Loop Body${incr ? ' (' + incr + ')' : ''}"]\n`;

          loopStack.push({ condId, exitId });
          prevNodes = [bodyStartId];
          return;
        }

        if (text.startsWith('if')) {
          const condMatch = text.match(/if\s*\((.+)\)/);
          const cond = condMatch ? condMatch[1].replace(/"/g, "'") : 'condition';
          const condId = `N${nodeIdx++}`;

          prevNodes.forEach(p => {
            dsl += `  ${p} --> ${condId}{"If Check: ${cond}?"}\n`;
          });

          const thenId = `N${nodeIdx++}`;
          dsl += `  ${condId} -- True --> ${thenId}["Then Branch"]\n`;

          ifStack.push({ condId, exitNodes: [] });
          prevNodes = [thenId];
          return;
        }

        if (text.startsWith('else')) {
          if (ifStack.length > 0) {
            const ifCtx = ifStack[ifStack.length - 1];
            ifCtx.exitNodes.push(...prevNodes);

            const elseId = `N${nodeIdx++}`;
            dsl += `  ${ifCtx.condId} -- False --> ${elseId}["Else Branch"]\n`;
            prevNodes = [elseId];
          }
          return;
        }

        if (text.includes('printf(') || text.includes('scanf(') || text.includes('puts(')) {
          const id = `N${nodeIdx++}`;
          prevNodes.forEach(p => {
            dsl += `  ${p} --> ${id}[/"I/O Output: ${cleanText}"/]\n`;
          });
          prevNodes = [id];
          return;
        }

        if (text.includes('malloc(') || text.includes('calloc(') || text.includes('free(')) {
          const id = `N${nodeIdx++}`;
          prevNodes.forEach(p => {
            dsl += `  ${p} --> ${id}["Memory Ops: ${cleanText}"]\n`;
          });
          prevNodes = [id];
          return;
        }

        if (text.startsWith('return')) {
          const id = `N${nodeIdx++}`;
          prevNodes.forEach(p => {
            dsl += `  ${p} --> ${id}["${cleanText}"]\n`;
          });
          dsl += `  ${id} --> EndNode(["■ Stop Execution"])\n`;
          prevNodes = [];
          return;
        }

        const id = `N${nodeIdx++}`;
        prevNodes.forEach(p => {
          dsl += `  ${p} --> ${id}["${cleanText}"]\n`;
        });
        prevNodes = [id];
      });

      if (prevNodes.length > 0) {
        prevNodes.forEach(p => {
          dsl += `  ${p} --> StopNode(["■ Stop Execution"])\n`;
        });
      }

      return dsl;
    },

    async renderToContainer(containerId, dsl, svgId) {
      const container = $(containerId);
      if (!container) return;

      if (!window.mermaid) {
        try {
          const m = await import('https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs');
          window.mermaid = m.default;
          window.mermaid.initialize({ startOnLoad: false, theme: 'dark', flowchart: { curve: 'basis', htmlLabels: true } });
        } catch(e) {
          container.innerHTML = `<pre class="stage-viewer-content">${esc(dsl)}</pre>`;
          return;
        }
      }

      try {
        const uniqueId = svgId + Math.floor(Math.random() * 100000);
        const { svg } = await window.mermaid.render(uniqueId, dsl);
        container.innerHTML = svg;
      } catch(err) {
        container.innerHTML = `<div class="term-line term-sys">${esc(dsl)}</div>`;
      }
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
     C CODE ALGORITHM STEP RECONSTRUCTOR
     ══════════════════════════════════════════════════════════════════════ */
  const AlgorithmReconstructor = {
    init() {
      const btn = $('btn-algorithm-render');
      if (btn) btn.onclick = () => this.generateAndRender();
    },

    generateAndRender() {
      const activePath = Tabs.getActive();
      if (!activePath) return;
      const file = VFS.read(activePath);
      if (!file) return;

      const steps = this.parseCToAlgorithmSteps(file.content);
      this.renderToContainer('algorithm-sidebar-container', steps);
      this.renderToContainer('algorithm-panel-container', steps);
    },

    parseCToAlgorithmSteps(code) {
      const steps = [];
      const lines = code.split('\n');
      let stepNum = 1;

      const hasStdio = code.includes('<stdio.h>');
      const hasStdlib = code.includes('<stdlib.h>');
      const structs = [];
      const functions = [];

      lines.forEach(l => {
        const t = l.trim();
        if (t.startsWith('struct ') && t.includes('{')) {
          const sName = t.match(/struct\s+(\w+)/)?.[1] || 'Structure';
          structs.push(sName);
        }
        const fnMatch = t.match(/^(?:int|void|float|double|char|struct\s+\w+\*?)\s+([a-zA-Z_]\w*)\s*\(/);
        if (fnMatch && fnMatch[1] !== 'main' && !t.startsWith('if') && !t.startsWith('while')) {
          functions.push(fnMatch[1]);
        }
      });

      if (hasStdio || hasStdlib || structs.length > 0) {
        let desc = 'Include system header files for standard I/O and memory utilities.';
        let snippet = '#include <stdio.h>\n#include <stdlib.h>';
        if (structs.length > 0) {
          desc += ` Define custom struct type \`struct ${structs[0]}\`.`;
          snippet += `\nstruct ${structs[0]} { ... };`;
        }
        steps.push({
          num: stepNum++,
          title: 'System Headers & Structure Definitions',
          desc,
          snippet
        });
      }

      const varDecls = [];
      lines.forEach(l => {
        const t = l.trim();
        if (t.match(/(?:int|float|double|char|struct\s+\w+\s*\*?)\s+[a-zA-Z_]\w*\s*=/)) {
          if (!t.includes('for(') && !t.includes('for (') && varDecls.length < 5) {
            varDecls.push(t);
          }
        }
      });

      steps.push({
        num: stepNum++,
        title: 'Initialize Program State & Variables',
        desc: 'Enter main execution frame and allocate local variables.',
        snippet: varDecls.length > 0 ? varDecls.join('\n') : 'int main(void) {\n    // Initial state\n}'
      });

      if (code.includes('malloc')) {
        steps.push({
          num: stepNum++,
          title: 'Heap Memory Allocation (malloc)',
          desc: 'Dynamically allocate heap memory blocks and validate return pointers.',
          snippet: 'ptr = malloc(sizeof(...));\nif (!ptr) return 1;'
        });
      }

      if (functions.length > 0) {
        steps.push({
          num: stepNum++,
          title: `Execute Function Routines (${functions.join(', ')})`,
          desc: `Pass arguments into subroutines and calculate values.`,
          snippet: `${functions[0]}(...);`
        });
      }

      const hasFor = code.includes('for');
      const hasWhile = code.includes('while');
      const hasIf = code.includes('if');

      if (hasFor || hasWhile) {
        steps.push({
          num: stepNum++,
          title: 'Iterative Loop Processing',
          desc: `Execute iterative control flow (${hasFor ? 'for-loop' : 'while-loop'}) over data items.`,
          snippet: hasFor ? 'for (int i = 0; i < n; i++) {\n    // Iteration logic\n}' : 'while (cond) {\n    // Loop body\n}'
        });
      } else if (hasIf) {
        steps.push({
          num: stepNum++,
          title: 'Conditional Branching (if/else)',
          desc: 'Evaluate conditions to route control flow.',
          snippet: 'if (condition) {\n    // Then block\n} else {\n    // Else block\n}'
        });
      }

      if (code.includes('printf')) {
        steps.push({
          num: stepNum++,
          title: 'Console I/O Output',
          desc: 'Format and display computed values to stdout via `printf()`.',
          snippet: 'printf("Output: %d\n", val);'
        });
      }

      if (code.includes('free(')) {
        steps.push({
          num: stepNum++,
          title: 'Heap Memory Cleanup (free)',
          desc: 'Release dynamically allocated heap blocks to prevent memory leaks.',
          snippet: 'free(ptr);'
        });
      }

      steps.push({
        num: stepNum++,
        title: 'Program Termination',
        desc: 'Return `0` to signal successful process execution.',
        snippet: 'return 0;\n}'
      });

      return steps;
    },

    renderToContainer(containerId, steps) {
      const container = $(containerId);
      if (!container) return;
      container.innerHTML = '';

      steps.forEach(step => {
        const card = document.createElement('div');
        card.className = 'algo-step-card';
        card.innerHTML =
          `<div class="algo-step-header">` +
            `<span class="algo-step-title">${esc(step.title)}</span>` +
            `<span class="algo-step-num">Step ${step.num}</span>` +
          `</div>` +
          `<div class="algo-step-desc">${esc(step.desc)}</div>` +
          (step.snippet ? `<div class="algo-code-snippet">${esc(step.snippet)}</div>` : '');
        container.appendChild(card);
      });
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
   PROPER INDUSTRY-GRADE VISUAL MEMORY DEBUGGER & GRAPH
   ══════════════════════════════════════════════════════════════════════ */
  const MemoryVisualizer = {
    _stepTrace: [],
    _currentStep: 0,

    init() {
      const btnFirst = $('tutor-btn-first');
      const btnPrev = $('tutor-btn-prev');
      const btnNext = $('tutor-btn-next');
      const btnLast = $('tutor-btn-last');
      const slider = $('tutor-step-slider');

      if (btnFirst) btnFirst.onclick = () => this.jumpToStep(0);
      if (btnPrev)  btnPrev.onclick  = () => this.jumpToStep(this._currentStep - 1);
      if (btnNext)  btnNext.onclick  = () => this.jumpToStep(this._currentStep + 1);
      if (btnLast)  btnLast.onclick  = () => this.jumpToStep(this._stepTrace.length - 1);
      if (slider)   slider.oninput   = () => this.jumpToStep(parseInt(slider.value, 10));

      window.addEventListener('resize', () => {
        if (PanelController._activePanel === 'tutor') {
          this.render();
        }
      });
    },

    generateTrace() {
      const activePath = Tabs.getActive() || 'main.c';
      if (!activePath || !VFS.exists(activePath)) return;
      const file = VFS.read(activePath);
      if (!file) return;

      const code = file.content;
      this._stepTrace = this.simulateCProgram(code);

      const slider = $('tutor-step-slider');
      if (slider) {
        slider.min = 0;
        slider.max = Math.max(0, this._stepTrace.length - 1);
        slider.value = 0;
      }
      this._currentStep = 0;
    },

    simulateCProgram(code) {
      const rawLines = code.split('\n');
      const trace = [];
      const heap = new Map();
      let nextHeapAddr = 0x2000;

      // Extract executable lines with line numbers
      const allLines = [];
      rawLines.forEach((l, idx) => {
        const text = l.trim();
        if (text && !text.startsWith('//') && !text.startsWith('/*') && !text.startsWith('#')) {
          allLines.push({ lineNum: idx + 1, text });
        }
      });

      const callStack = [];
      let frameCounter = 1;
      let totalSteps = 0;
      const MAX_STEPS = 150;

      const recordStep = (lineNum, text, desc) => {
        const stackCopy = callStack.map(f => ({
          id: f.id,
          fnName: f.fnName,
          lineNum: f.lineNum || lineNum,
          depth: f.depth,
          vars: new Map(Array.from(f.vars.entries()).map(([k, v]) => [k, { ...v }]))
        }));

        const heapCopy = new Map();
        for (const [addr, obj] of heap.entries()) {
          heapCopy.set(addr, { ...obj });
        }

        trace.push({
          lineNum: lineNum,
          lineText: text,
          desc: desc || `Line ${lineNum}: ${text}`,
          callStack: stackCopy,
          heap: heapCopy
        });
      };

      const evalExpr = (expr, frame) => {
        if (!expr) return 0;
        expr = expr.trim();
        if (expr === 'NULL' || expr === 'null' || expr === '0') return 'NULL';
        if (expr.startsWith('"') && expr.endsWith('"')) return expr;
        if (!isNaN(parseInt(expr, 10)) && String(parseInt(expr, 10)) === expr) return parseInt(expr, 10);

        if (frame && frame.vars.has(expr)) {
          return frame.vars.get(expr).value;
        }

        if (expr.includes('->')) {
          const [ptrName, fName] = expr.split('->').map(s => s.trim());
          const ptrVar = frame ? frame.vars.get(ptrName) : null;
          if (ptrVar && heap.has(ptrVar.value)) {
            return heap.get(ptrVar.value)[fName];
          }
        }

        const arithMatch = expr.match(/^([a-zA-Z_]\w*|\d+)\s*([\+\-\*\/])\s*([a-zA-Z_]\w*|\d+)$/);
        if (arithMatch) {
          const op1 = evalExpr(arithMatch[1], frame);
          const op2 = evalExpr(arithMatch[3], frame);
          const n1 = typeof op1 === 'number' ? op1 : parseInt(op1, 10) || 0;
          const n2 = typeof op2 === 'number' ? op2 : parseInt(op2, 10) || 0;
          if (arithMatch[2] === '+') return n1 + n2;
          if (arithMatch[2] === '-') return n1 - n2;
          if (arithMatch[2] === '*') return n1 * n2;
          if (arithMatch[2] === '/') return n2 !== 0 ? Math.floor(n1 / n2) : 0;
        }

        return expr;
      };

      // Main execution frame
      const frameId = `frame_${frameCounter++}`;
      const mainFrame = { id: frameId, fnName: 'main', lineNum: 1, vars: new Map(), depth: 0 };
      callStack.push(mainFrame);

      recordStep(1, 'int main(void)', 'Program execution starts');

      let i = 0;
      while (i < allLines.length && totalSteps++ < MAX_STEPS) {
        const item = allLines[i];
        const lineNum = item.lineNum;
        const text = item.text;
        mainFrame.lineNum = lineNum;

        if (text === '{' || text === '}' || text.startsWith('int main') || text.startsWith('void main')) {
          i++;
          continue;
        }

        // 1. Variable Declarations
        const declMatch = text.match(/^(?:struct\s+\w+\s*\*?|int|float|double|char\*?)\s+([a-zA-Z_]\w*)(?:\s*=\s*(.+))?;/);
        if (declMatch) {
          const varName = declMatch[1];
          const initRhs = declMatch[2] ? declMatch[2].trim() : null;
          const isPtrType = text.includes('*');

          let val = isPtrType ? 'NULL' : 0;
          if (initRhs) {
            if (initRhs.includes('malloc')) {
              val = `0x${nextHeapAddr.toString(16)}`;
              nextHeapAddr += 0x14;
              heap.set(val, { data: 0, next: 'NULL' });
            } else {
              val = evalExpr(initRhs, mainFrame);
            }
          }

          mainFrame.vars.set(varName, {
            name: varName,
            type: isPtrType ? 'struct Node*' : 'int',
            value: val
          });

          recordStep(lineNum, text, `Initialized ${varName} = ${val}`);
          i++;
          continue;
        }

        // 2. Malloc Assignments: head = malloc(...)
        if (text.includes('malloc')) {
          const mMatch = text.match(/([a-zA-Z_]\w*)\s*=\s*.*malloc/);
          if (mMatch) {
            const varName = mMatch[1];
            const addr = `0x${nextHeapAddr.toString(16)}`;
            nextHeapAddr += 0x14;
            heap.set(addr, { data: 0, next: 'NULL' });

            const existing = mainFrame.vars.get(varName) || { name: varName, type: 'struct Node*' };
            existing.value = addr;
            mainFrame.vars.set(varName, existing);

            recordStep(lineNum, text, `Allocated heap memory at ${addr}`);
          } else {
            recordStep(lineNum, text);
          }
          i++;
          continue;
        }

        // 3. Struct Pointer Assignments: head->data = 10; head->next = second;
        const arrowMatch = text.match(/([a-zA-Z_]\w*)\s*->\s*([a-zA-Z_]\w*)\s*=\s*([^;]+);/);
        if (arrowMatch) {
          const ptrName = arrowMatch[1];
          const field = arrowMatch[2];
          const rhs = arrowMatch[3].trim();
          const ptrVal = evalExpr(ptrName, mainFrame);

          if (heap.has(ptrVal)) {
            const val = evalExpr(rhs, mainFrame);
            heap.get(ptrVal)[field] = val;
            recordStep(lineNum, text, `Updated ${ptrName}->${field} = ${val}`);
          } else {
            recordStep(lineNum, text);
          }
          i++;
          continue;
        }

        // 4. Primitive Assignments: x = y + 1;
        const assignMatch = text.match(/([a-zA-Z_]\w*)\s*=\s*([^;]+);/);
        if (assignMatch) {
          const varName = assignMatch[1];
          const rhs = assignMatch[2].trim();
          const val = evalExpr(rhs, mainFrame);
          if (mainFrame.vars.has(varName)) {
            mainFrame.vars.get(varName).value = val;
          } else {
            mainFrame.vars.set(varName, { name: varName, type: 'int', value: val });
          }
          recordStep(lineNum, text, `Set ${varName} = ${val}`);
          i++;
          continue;
        }

        // 5. Conditionals (if statements)
        if (text.startsWith('if')) {
          const condMatch = text.match(/if\s*\((.+)\)/);
          let condResult = true;

          if (condMatch) {
            const condStr = condMatch[1].trim();
            if (condStr.includes('!head') || condStr.includes('!second') || condStr.includes('!third')) {
              // Allocation check for valid heap pointers evaluates to FALSE (no error)
              const headVal = mainFrame.vars.get('head')?.value;
              const secVal = mainFrame.vars.get('second')?.value;
              const thirdVal = mainFrame.vars.get('third')?.value;
              if (headVal && headVal !== 'NULL' && secVal && secVal !== 'NULL' && thirdVal && thirdVal !== 'NULL') {
                condResult = false;
              }
            }
          }

          recordStep(lineNum, text, `Condition check → ${condResult ? 'True' : 'False (Skip block)'}`);

          if (!condResult) {
            // Skip statements inside this if block until closing brace or end of block
            let depth = 1;
            i++;
            while (i < allLines.length && depth > 0) {
              if (allLines[i].text.includes('{')) depth++;
              if (allLines[i].text.includes('}')) depth--;
              i++;
            }
            continue;
          } else {
            i++;
            continue;
          }
        }

        // 6. Return Statements
        if (text.startsWith('return')) {
          const retVal = text.substring(6).replace(';', '').trim();
          recordStep(lineNum, text, `Program return ${retVal}`);
          break;
        }

        // 7. General Statement (printf, etc.)
        recordStep(lineNum, text);
        i++;
      }

      if (trace.length === 0) {
        trace.push({
          lineNum: 1,
          lineText: 'Program start',
          desc: 'Ready',
          callStack: [mainFrame],
          heap: new Map()
        });
      }

      return trace;
    },

jumpToStep(stepIdx) {
      if (this._stepTrace.length === 0) this.generateTrace();
      if (this._stepTrace.length === 0) return;

      const idx = Math.max(0, Math.min(stepIdx, this._stepTrace.length - 1));
      this._currentStep = idx;

      const slider = $('tutor-step-slider');
      if (slider) slider.value = idx;

      const label = $('tutor-step-label');
      if (label) label.textContent = `Step ${idx + 1} of ${this._stepTrace.length}`;

      const descText = $('tutor-desc-text');
      const stepData = this._stepTrace[idx];
      if (descText && stepData) {
        descText.textContent = `Line ${stepData.lineNum}: ${stepData.desc || stepData.lineText}`;
      }

      const btnFirst = $('tutor-btn-first');
      const btnPrev = $('tutor-btn-prev');
      const btnNext = $('tutor-btn-next');
      const btnLast = $('tutor-btn-last');

      if (btnFirst) btnFirst.disabled = (idx === 0);
      if (btnPrev)  btnPrev.disabled  = (idx === 0);
      if (btnNext)  btnNext.disabled  = (idx === this._stepTrace.length - 1);
      if (btnLast)  btnLast.disabled  = (idx === this._stepTrace.length - 1);

      if (stepData && editor && stepData.lineNum) {
        editor.revealLineInCenter(stepData.lineNum);
        Debugger._executionDecorations = editor.deltaDecorations(Debugger._executionDecorations, [
          {
            range: new monaco.Range(stepData.lineNum, 1, stepData.lineNum, 100),
            options: {
              isWholeLine: true,
              className: 'debug-active-execution-line',
              glyphMarginClassName: 'debug-active-glyph'
            }
          }
        ]);
      }

      this.render();
    },

    renderFallback(container) {
      this.render();
    },

    render() {
      const container = $('tutor-cy-container');
      if (!container) return;

      if (this._stepTrace.length === 0) {
        this.generateTrace();
      }

      this.renderHTMLGraph(container);
    },

    renderHTMLGraph(container) {
      const stepData = this._stepTrace[this._currentStep] || { callStack: [], heap: new Map() };
      const stackFrames = stepData.callStack || [];

      let framesHtml = '';
      const pointerConnections = [];

      if (stackFrames.length === 0) {
        framesHtml = '<div class="tutor-empty-msg">(Call stack is empty)</div>';
      } else {
        stackFrames.forEach((frame, fIdx) => {
          const isTop = fIdx === stackFrames.length - 1;
          let varRowsHtml = '';

          if (!frame.vars || frame.vars.size === 0) {
            varRowsHtml = '<div class="tutor-empty-msg">(No local variables)</div>';
          } else {
            for (const [name, v] of frame.vars) {
              const isPtr = v.value && typeof v.value === 'string' && v.value.startsWith('0x');
              const displayVal = (v.value === undefined || v.value === null) ? '?' : v.value;
              const isNull = displayVal === 'NULL' || displayVal === 0 || displayVal === '0x0';
              const srcDotId = `ptr_src_${frame.id}_${name}`;

              if (isPtr && !isNull) {
                pointerConnections.push({
                  srcId: srcDotId,
                  tgtAddr: v.value,
                  type: 'stack-to-heap'
                });
              }

              varRowsHtml += `
                <div class="tutor-var-row" data-var-name="${esc(name)}">
                  <div class="tutor-var-info">
                    <span class="tutor-var-name">${esc(name)}</span>
                    <span class="tutor-var-type">${esc(v.type || 'int')}</span>
                  </div>
                  <div class="tutor-var-val-box ${isNull ? 'null-val' : isPtr ? 'ptr-val' : 'prim-val'}">
                    <span>${esc(displayVal)}</span>
                    ${isPtr && !isNull ? `<div class="tutor-ptr-dot" id="${srcDotId}"></div>` : ''}
                  </div>
                </div>
              `;
            }
          }

          framesHtml += `
            <div class="tutor-stack-frame ${isTop ? 'active-frame' : ''}">
              <div class="tutor-frame-title">
                <div class="tutor-frame-fn"><i class="codicon codicon-symbol-method"></i> ${esc(frame.fnName)}()</div>
                ${isTop ? '<span class="tutor-active-badge">ACTIVE FRAME</span>' : ''}
              </div>
              <div class="tutor-frame-body">
                ${varRowsHtml}
              </div>
            </div>
          `;
        });
      }

      let heapCardsHtml = '';
      if (!stepData.heap || stepData.heap.size === 0) {
        heapCardsHtml = '<div class="tutor-empty-msg">(Heap memory is unallocated)</div>';
      } else {
        for (const [addr, obj] of stepData.heap) {
          let fieldsHtml = '';

          for (const [f, val] of Object.entries(obj)) {
            const isPtr = typeof val === 'string' && val.startsWith('0x');
            const isNull = val === 'NULL' || val === 0 || val === '0x0';
            const fieldSrcId = `ptr_src_${addr.replace('0x', '')}_${f}`;

            if (isPtr && !isNull) {
              pointerConnections.push({
                srcId: fieldSrcId,
                tgtAddr: val,
                type: 'heap-to-heap'
              });
            }

            fieldsHtml += `
              <div class="tutor-heap-field-row">
                <span class="tutor-field-key">${esc(f)}</span>
                <div class="tutor-field-val-box ${isNull ? 'null-val' : isPtr ? 'ptr-val' : 'prim-val'}">
                  <span>${esc(val)}</span>
                  ${isPtr && !isNull ? `<div class="tutor-ptr-dot" id="${fieldSrcId}"></div>` : ''}
                </div>
              </div>
            `;
          }

          heapCardsHtml += `
            <div class="tutor-heap-card" id="heap_card_${addr.replace('0x', '')}" data-ptr-tgt="${addr}">
              <div class="tutor-heap-card-header">
                <span class="tutor-heap-addr">${esc(addr)}</span>
                <span class="tutor-heap-type">struct Node</span>
              </div>
              <div class="tutor-heap-card-body">
                ${fieldsHtml}
              </div>
            </div>
          `;
        }
      }

      container.innerHTML = `
        <div class="tutor-viewport-root" id="tutor-viewport-root">
          <svg class="tutor-svg-layer" id="tutor-svg-layer">
            <defs>
              <marker id="tutor-arrow-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#818cf8"/>
              </marker>
              <marker id="tutor-arrow-heap" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee"/>
              </marker>
            </defs>
          </svg>

          <div class="tutor-columns-wrapper">
            <div class="tutor-column stack-col">
              <div class="tutor-col-header">
                <i class="codicon codicon-layers"></i> STACK
              </div>
              <div class="tutor-col-content">
                ${framesHtml}
              </div>
            </div>

            <div class="tutor-column heap-col">
              <div class="tutor-col-header">
                <i class="codicon codicon-server"></i> HEAP
              </div>
              <div class="tutor-col-content">
                ${heapCardsHtml}
              </div>
            </div>
          </div>
        </div>
      `;

      requestAnimationFrame(() => {
        this.drawPointerArrows(pointerConnections);
      });
    },

    drawPointerArrows(connections) {
      const svg = $('tutor-svg-layer');
      const root = $('tutor-viewport-root');
      if (!svg || !root) return;

      const rootRect = root.getBoundingClientRect();

      connections.forEach((conn) => {
        const srcDot = document.getElementById(conn.srcId);
        const tgtCard = document.querySelector(`[data-ptr-tgt="${conn.tgtAddr}"]`);

        if (!srcDot || !tgtCard) return;

        const srcRect = srcDot.getBoundingClientRect();
        const tgtRect = tgtCard.getBoundingClientRect();

        const x1 = srcRect.left + srcRect.width / 2 - rootRect.left;
        const y1 = srcRect.top + srcRect.height / 2 - rootRect.top;

        const x2 = tgtRect.left - rootRect.left;
        const y2 = tgtRect.top + 18 - rootRect.top;

        const dx = Math.max(50, (x2 - x1) / 2);
        const pathData = `M ${x1},${y1} C ${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`;

        const isHeapToHeap = conn.type === 'heap-to-heap';
        const color = isHeapToHeap ? '#22d3ee' : '#818cf8';
        const marker = isHeapToHeap ? 'url(#tutor-arrow-heap)' : 'url(#tutor-arrow-head)';

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        path.setAttribute('stroke', color);
        path.setAttribute('stroke-width', '2.5');
        path.setAttribute('fill', 'none');
        path.setAttribute('marker-end', marker);
        path.setAttribute('class', 'tutor-svg-arrow-line');

        svg.appendChild(path);
      });
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
     COMPILATION STAGES OUTPUT STORE (Clean Tab Isolation)
     ══════════════════════════════════════════════════════════════════════ */
  const CompilationOutputs = {
    pp: '// Preprocessed C output will appear here after building.',
    ast: '// AST tree output will appear here after building.',
    wat: ';; WebAssembly Text Format will appear here after building.',
    sec: '=== WASM Sections Summary ===\n\nNo build executed yet.',
    _activeStage: 'pp',

    set(pp, ast, wat, sec) {
      this.pp = pp || '// No preprocessed output';
      this.ast = ast || '// No AST output';
      this.wat = wat || ';; No WAT output';
      this.sec = sec || '=== WASM Sections ===\nNone';
      this.render();
    },

    selectStage(stageKey) {
      this._activeStage = stageKey;
      document.querySelectorAll('.stage-nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.stage === stageKey);
      });
      this.render();
    },

    render() {
      const titles = {
        pp: 'Preprocessed Source (.i)',
        ast: 'Abstract Syntax Tree (.ast)',
        wat: 'WASM Text Format (.wat)',
        sec: 'WASM Binary Sections'
      };
      const titleEl = $('stage-viewer-title');
      const contentEl = $('stage-viewer-content');
      if (titleEl) titleEl.textContent = titles[this._activeStage] || 'Stage Viewer';
      if (!contentEl) return;

      const rawText = this[this._activeStage] || '';
      const lines = rawText.split('\n');

      let formattedHtml = '';
      lines.forEach((line, idx) => {
        const lineNum = idx + 1;
        let lineContent = esc(line);

        if (this._activeStage === 'ast') {
          lineContent = lineContent
            .replace(/(TranslationUnit|FunctionDecl|VarDecl|CompoundStmt|IfStmt|WhileStmt|ReturnStmt|ExprStmt|CallExpr)/g, '<span style="color:#818cf8; font-weight:600;">$1</span>')
            .replace(/(IntLit|StringLit|Ident|ImplicitCast|Decay)/g, '<span style="color:#22d3ee;">$1</span>');
        } else if (this._activeStage === 'wat') {
          lineContent = lineContent
            .replace(/(\bmodule\b|\bfunc\b|\bparam\b|\bresult\b|\bexport\b|\bmemory\b|\blocal\b)/g, '<span style="color:#a855f7; font-weight:600;">$1</span>')
            .replace(/(;;.*$)/g, '<span style="color:#64748b; font-style:italic;">$1</span>');
        } else if (this._activeStage === 'pp') {
          lineContent = lineContent
            .replace(/(#.*$)/g, '<span style="color:#f43f5e;">$1</span>')
            .replace(/(\bint\b|\bvoid\b|\bchar\b|\bfloat\b|\bdouble\b|\bstruct\b|\breturn\b|\bif\b|\bwhile\b|\bfor\b)/g, '<span style="color:#818cf8; font-weight:600;">$1</span>');
        }

        formattedHtml += `<div style="display:flex; line-height:1.6; font-family:var(--font-mono); font-size:12px;"><span style="width:40px; text-align:right; padding-right:12px; color:var(--fg-muted); user-select:none; opacity:0.6;">${lineNum}</span><span>${lineContent}</span></div>`;
      });

      contentEl.innerHTML = `<div style="padding:12px; font-family:var(--font-mono); overflow-x:auto;">${formattedHtml}</div>`;
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
     TAB MANAGER
     ══════════════════════════════════════════════════════════════════════ */
  const Tabs = {
    _open: [],
    _active: null,
    _models: {},

    open(path) {
      if (!VFS.exists(path)) return;
      if (!this._open.includes(path)) {
        this._open.push(path);
      }
      this._active = path;
      this._ensureModel(path);
      this._render();
      this._showEditor(path);
      closeMobileSidebar();
    },

    close(path) {
      const idx = this._open.indexOf(path);
      if (idx === -1) return;
      this._open.splice(idx, 1);
      if (this._active === path) {
        if (this._open.length > 0) {
          this._active = this._open[Math.min(idx, this._open.length - 1)];
          this._showEditor(this._active);
        } else {
          this._active = null;
          this._hideEditor();
        }
      }
      if (this._models[path]) {
        this._models[path].dispose();
        delete this._models[path];
      }
      this._render();
    },

    rename(oldPath, newPath) {
      const idx = this._open.indexOf(oldPath);
      if (idx !== -1) {
        this._open[idx] = newPath;
      }
      if (this._active === oldPath) {
        this._active = newPath;
      }
      if (this._models[oldPath]) {
        this._models[newPath] = this._models[oldPath];
        delete this._models[oldPath];
      }
      this._render();
      if (this._active === newPath) {
        this._showEditor(newPath);
      }
    },

    getActive() { return this._active; },
    getOpen() { return this._open; },

    _ensureModel(path) {
      if (!window.monaco) return;
      const file = VFS.read(path);
      if (!file) return;
      const lang = file.language || 'plaintext';
      const uri = monaco.Uri.parse('vfs:///' + path);
      let model = monaco.editor.getModel(uri);
      if (!model) {
        model = monaco.editor.createModel(file.content, lang, uri);
      } else {
        if (model.getValue() !== file.content) {
          model.setValue(file.content);
        }
        monaco.editor.setModelLanguage(model, lang);
      }
      this._models[path] = model;
    },

    updateModel(path) {
      const file = VFS.read(path);
      if (!file) return;
      if (this._models[path]) {
        this._models[path].setValue(file.content);
      }
    },

    markDirty(path, isDirty) {
      const file = VFS.read(path);
      if (file) {
        file.dirty = isDirty;
        this._render();
      }
    },

    saveActive() {
      const path = this.getActive();
      if (!path) return;
      const file = VFS.read(path);
      if (file && !file.readOnly) {
        file.dirty = false;
        this._render();
        SCM.updateStatus();
        setBuildStatus('success', `Saved ${path}`);
      }
    },

    _showEditor(path) {
      if (!editor) return;
      this._ensureModel(path);
      if (!this._models[path]) return;
      const file = VFS.read(path);
      editor.setModel(this._models[path]);
      editor.updateOptions({ readOnly: file?.readOnly || false });
      $('monaco-editor').classList.add('visible');
      $('welcome-screen').classList.add('hidden');
      updateBreadcrumbs(path);
      updateStatusBar();
      FileExplorer.render();
      Debugger.refreshBreakpointsDecoration();
      FlowchartGenerator.generateAndRender();
      AlgorithmReconstructor.generateAndRender();
      setTimeout(() => { editor.layout(); }, 10);
    },

    _hideEditor() {
      $('monaco-editor').classList.remove('visible');
      $('welcome-screen').classList.remove('hidden');
      updateBreadcrumbs(null);
      updateStatusBar();
      FileExplorer.render();
    },

    _render() {
      const bar = $('tab-bar');
      bar.innerHTML = '';
      for (const path of this._open) {
        const file = VFS.read(path);
        const ic = fileIcon(path);
        const tab = document.createElement('div');
        tab.className = 'tab' + (path === this._active ? ' active' : '');
        tab.dataset.path = path;

        const dirtyBadge = file?.dirty ? '<span class="tab-dirty-dot" title="Unsaved changes"></span>' : '';
        const closeIcon = `<span class="tab-close codicon codicon-close" data-close="${esc(path)}"></span>`;

        tab.innerHTML =
          `<i class="codicon ${ic.icon} tab-icon ${ic.cls}"></i>` +
          `<span class="tab-label">${esc(path)}</span>` +
          dirtyBadge +
          closeIcon;

        tab.addEventListener('click', (e) => {
          if (e.target.dataset.close !== undefined) return;
          this.open(path);
        });

        tab.querySelector('.tab-close').addEventListener('click', (e) => {
          e.stopPropagation();
          this.close(path);
        });

        bar.appendChild(tab);
      }

      this._renderOpenEditorsSection();
    },

    _renderOpenEditorsSection() {
      const list = $('list-open-editors');
      if (!list) return;
      list.innerHTML = '';
      for (const path of this._open) {
        const file = VFS.read(path);
        const ic = fileIcon(path);
        const item = document.createElement('div');
        item.className = 'file-tree-item' + (path === this._active ? ' active' : '');
        item.innerHTML =
          `<i class="codicon ${ic.icon} file-icon ${ic.cls}"></i>` +
          `<span class="file-name">${esc(path)}</span>` +
          (file?.dirty ? '<span class="tab-dirty-dot"></span>' : '');

        item.onclick = () => this.open(path);
        list.appendChild(item);
      }
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
     FILE EXPLORER
     ══════════════════════════════════════════════════════════════════════ */
  const FileExplorer = {
    render() {
      const tree = $('file-tree');
      if (!tree) return;
      tree.innerHTML = '';
      const files = VFS.list();

      for (const path of files) {
        const file = VFS.read(path);
        const ic = fileIcon(path);
        const item = document.createElement('div');
        item.className = 'file-tree-item' + (path === Tabs.getActive() ? ' active' : '');
        item.dataset.path = path;

        let actionButtons = '';
        if (!file.readOnly) {
          actionButtons =
            `<div class="file-actions">` +
              `<span class="file-action-icon btn-rename-file" title="Rename"><i class="codicon codicon-edit"></i></span>` +
              `<span class="file-action-icon danger btn-delete-file" title="Delete"><i class="codicon codicon-trash"></i></span>` +
            `</div>`;
        }

        item.innerHTML =
          `<i class="codicon ${ic.icon} file-icon ${ic.cls}"></i>` +
          `<span class="file-name">${esc(path)}</span>` +
          actionButtons;

        item.addEventListener('click', (e) => {
          if (e.target.closest('.file-actions')) return;
          Tabs.open(path);
        });

        item.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          ContextMenu.show(e.clientX, e.clientY, path);
        });

        const renameBtn = item.querySelector('.btn-rename-file');
        if (renameBtn) {
          renameBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            renameFile(path);
          });
        }

        const deleteBtn = item.querySelector('.btn-delete-file');
        if (deleteBtn) {
          deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteFile(path);
          });
        }

        tree.appendChild(item);
      }
    },
  };

  /* ══════════════════════════════════════════════════════════════════════
     FILE ACTIONS (NEW, RENAME, DELETE)
     ══════════════════════════════════════════════════════════════════════ */
  function createNewFile() {
    Modal.show({
      title: 'Create New File',
      desc: 'Enter file name (e.g. <code>my_program.c</code> or <code>helpers.h</code>):',
      placeholder: 'untitled.c',
      defaultValue: 'my_program.c',
      confirmText: 'Create File',
      onConfirm: (name) => {
        if (!name) return;
        if (!name.includes('.')) name += '.c';
        if (VFS.exists(name)) {
          Tabs.open(name);
          return;
        }
        VFS.write(name, `// ${name}\n#include <stdio.h>\n\nint main(void) {\n    printf("Hello from ${name}!\\n");\n    return 0;\n}\n`, { language: langFromExt(name) });
        Tabs.open(name);
      }
    });
  }

  function renameFile(oldPath) {
    if (!VFS.exists(oldPath)) return;
    Modal.show({
      title: 'Rename File',
      desc: `Enter new name for <code>${esc(oldPath)}</code>:`,
      defaultValue: oldPath,
      confirmText: 'Rename',
      onConfirm: (newName) => {
        if (!newName || newName === oldPath) return;
        if (!newName.includes('.')) newName += '.c';
        VFS.rename(oldPath, newName);
      }
    });
  }

  function deleteFile(path) {
    if (!VFS.exists(path)) return;
    Modal.show({
      title: 'Delete File',
      desc: `Are you sure you want to delete <code>${esc(path)}</code>?`,
      confirmText: 'Delete File',
      isDanger: true,
      onConfirm: () => {
        VFS.remove(path);
      }
    });
  }

  /* ══════════════════════════════════════════════════════════════════════
     INTERACTIVE C POINTER & STRUCT DEBUGGER ENGINE
     ══════════════════════════════════════════════════════════════════════ */
  const Debugger = {
    active: false,
    paused: false,
    currentLine: 1,
    breakpoints: new Set(),
    variables: new Map(), // name -> { name, type, value, heapId }
    heap: new Map(),      // address '0x2000' -> { data: 10, next: '0x2018' }
    nextAddr: 0x2000,
    executableLines: [],
    _breakpointDecorations: [],
    _executionDecorations: [],

    init() {
      // Stage Navigation Buttons
      document.querySelectorAll('.stage-nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          CompilationOutputs.selectStage(btn.dataset.stage);
        });
      });

      const copyBtn = $('btn-stage-copy');
      if (copyBtn) {
        copyBtn.onclick = () => {
          const content = CompilationOutputs[CompilationOutputs._activeStage];
          if (navigator.clipboard) {
            navigator.clipboard.writeText(content);
            setBuildStatus('success', 'Copied stage output to clipboard');
          }
        };
      }

      // Debug Action Buttons
      $('btn-debug-header').onclick = () => this.start();
      $('btn-debug-start').onclick  = () => this.start();

      $('btn-dbg-continue').onclick  = () => this.continue();
      $('btn-dbg-step-over').onclick = () => this.stepOver();
      $('btn-dbg-step-into').onclick = () => this.stepInto();
      $('btn-dbg-step-out').onclick  = () => this.stepOut();
      $('btn-dbg-restart').onclick   = () => this.start();
      $('btn-dbg-stop').onclick      = () => this.stop();

      // Debug Console Input
      const dbgInput = $('debug-console-input');
      if (dbgInput) {
        dbgInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            const expr = dbgInput.value.trim();
            if (expr) {
              this.evaluateExpression(expr);
              dbgInput.value = '';
            }
          }
        });
      }
    },

    allocateHeap() {
      const addr = '0x' + (this.nextAddr).toString(16).toUpperCase();
      this.nextAddr += 24;
      const obj = { data: 0, next: 'NULL' };
      this.heap.set(addr, obj);
      return addr;
    },

    toggleBreakpoint(line) {
      if (this.breakpoints.has(line)) {
        this.breakpoints.delete(line);
      } else {
        this.breakpoints.add(line);
      }
      this.refreshBreakpointsDecoration();
      this.renderBreakpointsList();
    },

    refreshBreakpointsDecoration() {
      if (!editor) return;
      const model = editor.getModel();
      if (!model) return;

      const newDecorations = Array.from(this.breakpoints).map(line => ({
        range: new monaco.Range(line, 1, line, 1),
        options: {
          isWholeLine: false,
          glyphMarginClassName: 'debug-breakpoint-glyph',
          glyphMarginHoverMessage: { value: `Breakpoint at line ${line}` }
        }
      }));

      this._breakpointDecorations = editor.deltaDecorations(this._breakpointDecorations, newDecorations);
    },

    renderBreakpointsList() {
      const container = $('debug-breakpoints-list');
      if (!container) return;
      container.innerHTML = '';
      if (this.breakpoints.size === 0) {
        container.innerHTML = `<div class="dim font-11 padding-6">No breakpoints set. Click the editor gutter to set breakpoints.</div>`;
        return;
      }
      const activePath = Tabs.getActive() || 'main.c';
      Array.from(this.breakpoints).sort((a,b)=>a-b).forEach(line => {
        const item = document.createElement('div');
        item.className = 'file-tree-item';
        item.innerHTML =
          `<i class="codicon codicon-debug-breakpoint problem-icon-err"></i>` +
          `<span class="file-name">${esc(activePath)}:${line}</span>`;
        item.onclick = () => {
          if (editor) editor.revealLineInCenter(line);
        };
        container.appendChild(item);
      });
    },

    start() {
      const activePath = Tabs.getActive();
      if (!activePath || !VFS.exists(activePath)) {
        termLog('Open a C source file to start debugging.', 'err');
        return;
      }

      const file = VFS.read(activePath);
      const lines = file.content.split('\n');

      this.executableLines = [];
      let inStructDef = false;

      lines.forEach((l, i) => {
        const trimmed = l.trim();
        if (trimmed.startsWith('struct') && trimmed.includes('{')) {
          inStructDef = true;
          return;
        }
        if (inStructDef) {
          if (trimmed.startsWith('};')) inStructDef = false;
          return;
        }

        if (trimmed && !trimmed.startsWith('//') && !trimmed.startsWith('/*') && !trimmed.startsWith('#') && trimmed !== '{' && trimmed !== '}') {
          this.executableLines.push(i + 1);
        }
      });

      if (this.executableLines.length === 0) {
        termLog('No executable lines found in active file.', 'err');
        return;
      }

      this.active = true;
      this.paused = true;

      const firstBp = Array.from(this.breakpoints).sort((a,b)=>a-b).find(l => this.executableLines.includes(l));
      this.currentLine = firstBp || this.executableLines[0];

      $('debug-floating-bar').classList.remove('hidden');
      ActivityBar.switchView('debug');
      PanelController.switchPanel('debug');

      debugLog(`[Debugger Started] Paused at line ${this.currentLine} in ${activePath}.`);
      this.highlightExecutionLine();
      this.simulateUpToLine(this.currentLine);
      this.renderVariables();
    },

    simulateUpToLine(targetLine) {
      this.variables.clear();
      this.heap.clear();
      this.nextAddr = 0x2000;

      for (const lineNum of this.executableLines) {
        if (lineNum > targetLine) break;
        this.simulateLineExecution(lineNum);
      }
    },

    simulateFullPreview() {
      const activePath = Tabs.getActive() || 'main.c';
      if (!activePath || !VFS.exists(activePath)) return;
      const file = VFS.read(activePath);
      if (!file) return;

      const lines = file.content.split('\n');
      this.executableLines = [];
      let inStructDef = false;

      lines.forEach((l, i) => {
        const trimmed = l.trim();
        if (trimmed.startsWith('struct') && trimmed.includes('{')) {
          inStructDef = true;
          return;
        }
        if (inStructDef) {
          if (trimmed.startsWith('};')) inStructDef = false;
          return;
        }

        if (trimmed && !trimmed.startsWith('//') && !trimmed.startsWith('/*') && !trimmed.startsWith('#') && trimmed !== '{' && trimmed !== '}') {
          this.executableLines.push(i + 1);
        }
      });

      this.variables.clear();
      this.heap.clear();
      this.nextAddr = 0x2000;

      for (const lineNum of this.executableLines) {
        const text = lines[lineNum - 1] ? lines[lineNum - 1].trim() : '';
        if (text.includes('while (temp != NULL)') || text.includes('while(temp != NULL)') || text.includes('free(')) {
          break;
        }
        this.simulateLineExecution(lineNum);
      }
    },

    stop() {
      this.active = false;
      this.paused = false;
      $('debug-floating-bar').classList.add('hidden');
      if (editor) {
        this._executionDecorations = editor.deltaDecorations(this._executionDecorations, []);
      }
      debugLog('[Debugger Stopped]');
      MemoryVisualizer.render();
    },

    continue() {
      if (!this.active) return;
      const sortedBps = Array.from(this.breakpoints).sort((a,b)=>a-b);
      const nextBp = sortedBps.find(l => l > this.currentLine);

      if (nextBp) {
        this.currentLine = nextBp;
        this.highlightExecutionLine();
        this.simulateUpToLine(this.currentLine);
        this.renderVariables();
        debugLog(`[Paused] Breakpoint hit at line ${this.currentLine}.`);
      } else {
        termLog('[Debugger] Executed to end of program.');
        debugLog('[Debugger] Execution completed successfully.');
        this.stop();
        runPipeline(true);
      }
    },

    stepOver() {
      if (!this.active) return;
      const activePath = Tabs.getActive();
      if (!activePath) return;
      const file = VFS.read(activePath);
      const lines = file.content.split('\n');

      const currentLineText = lines[this.currentLine - 1] ? lines[this.currentLine - 1].trim() : '';

      let nextLineIndex = this.executableLines.indexOf(this.currentLine) + 1;

      if (currentLineText.includes('while (temp != NULL)') || currentLineText.includes('while (temp)')) {
        const tempVar = this.variables.get('temp');
        const isNull = !tempVar || tempVar.value === 'NULL' || tempVar.value === 0 || tempVar.value === '0x0';
        if (isNull) {
          let braceCount = 1;
          let targetLine = this.currentLine + 1;
          for (let i = this.currentLine; i < lines.length; i++) {
            if (lines[i].includes('{')) braceCount++;
            if (lines[i].includes('}')) {
              braceCount--;
              if (braceCount <= 0) {
                targetLine = i + 2;
                break;
              }
            }
          }
          const foundIndex = this.executableLines.findIndex(l => l >= targetLine);
          if (foundIndex !== -1) nextLineIndex = foundIndex;
        }
      }

      if (currentLineText.includes('temp = temp->next') || currentLineText.includes('free(temp)')) {
        for (let i = this.currentLine - 1; i >= 0; i--) {
          if (lines[i].includes('while')) {
            const whileLine = i + 1;
            const foundIndex = this.executableLines.indexOf(whileLine);
            if (foundIndex !== -1) {
              nextLineIndex = foundIndex;
              break;
            }
          }
        }
      }

      if (nextLineIndex >= 0 && nextLineIndex < this.executableLines.length) {
        this.currentLine = this.executableLines[nextLineIndex];
        this.highlightExecutionLine();
        this.simulateUpToLine(this.currentLine);
        this.renderVariables();
        debugLog(`Step Over → Line ${this.currentLine}`);
      } else {
        debugLog('[Debugger] Reached end of function main().');
        this.stop();
      }
    },

    stepInto() {
      this.stepOver();
    },

    stepOut() {
      this.stop();
    },

    highlightExecutionLine() {
      if (!editor) return;
      editor.revealLineInCenter(this.currentLine);
      this._executionDecorations = editor.deltaDecorations(this._executionDecorations, [
        {
          range: new monaco.Range(this.currentLine, 1, this.currentLine, 100),
          options: {
            isWholeLine: true,
            className: 'debug-active-execution-line',
            glyphMarginClassName: 'debug-active-glyph'
          }
        }
      ]);
    },

    simulateLineExecution(lineNum) {
      const activePath = Tabs.getActive();
      if (!activePath) return;
      const file = VFS.read(activePath);
      if (!file) return;

      const lines = file.content.split('\n');
      const lineText = lines[lineNum - 1] ? lines[lineNum - 1].trim() : '';
      if (!lineText) return;

      // 1. Struct Pointer Declaration: struct Node *head = NULL; or struct Node* head = NULL;
      const structDecl = lineText.match(/struct\s+(\w+)\s*\*?\s*([a-zA-Z_]\w*)\s*=\s*(.+);/);
      if (structDecl && !lineText.includes('malloc')) {
        const typeName = 'struct ' + structDecl[1] + '*';
        const varName = structDecl[2];
        const initialVal = structDecl[3].trim();
        this.variables.set(varName, {
          name: varName,
          type: typeName,
          value: initialVal === 'NULL' ? 'NULL' : initialVal,
          heapId: null
        });
      }

      // 2. Memory Allocation: head = (struct Node *)malloc(...) or struct Node *head = malloc(...)
      const mallocMatch = lineText.match(/([a-zA-Z_]\w*)\s*=\s*.*malloc\(/);
      if (mallocMatch) {
        const varName = mallocMatch[1];
        if (!this.variables.has(varName) || !this.variables.get(varName).heapId) {
          const addr = this.allocateHeap();
          const existing = this.variables.get(varName) || { name: varName, type: 'struct Node*' };
          existing.value = addr;
          existing.heapId = addr;
          this.variables.set(varName, existing);
        }
      }

      // 3. Member Field Assignment (data & pointers): var->next = second; or var->data = 10;
      const memberMatch = lineText.match(/([a-zA-Z_]\w*)\s*->\s*([a-zA-Z_]\w*)\s*=\s*([^;]+);/);
      if (memberMatch && !lineText.includes('malloc')) {
        const varName = memberMatch[1];
        const field = memberMatch[2];
        const rhs = memberMatch[3].trim();

        const v = this.variables.get(varName);
        if (v && (v.heapId || (typeof v.value === 'string' && v.value.startsWith('0x')))) {
          const heapAddr = v.heapId || v.value;
          if (this.heap.has(heapAddr)) {
            const targetV = this.variables.get(rhs);
            if (targetV) {
              this.heap.get(heapAddr)[field] = targetV.value;
            } else if (rhs === 'NULL' || rhs === '0') {
              this.heap.get(heapAddr)[field] = 'NULL';
            } else {
              const numVal = parseInt(rhs, 10);
              this.heap.get(heapAddr)[field] = isNaN(numVal) ? rhs : numVal;
            }
          }
        }
      }

      // 4. Pointer Copy or Dereference Assignment: temp = head; or temp = temp->next;
      const copyPtrMatch = lineText.match(/(?:struct\s+\w+\s*\*?\s*)?\s*([a-zA-Z_]\w*)\s*=\s*([a-zA-Z_]\w*)(?:\s*->\s*([a-zA-Z_]\w*))?\s*;/);
      if (copyPtrMatch && !lineText.includes('malloc') && !lineText.includes('sizeof') && !lineText.includes('->=')) {
        const targetVarName = copyPtrMatch[1];
        const sourceVarName = copyPtrMatch[2];
        const subField = copyPtrMatch[3];

        if (subField) {
          const srcV = this.variables.get(sourceVarName);
          if (srcV && (srcV.heapId || (typeof srcV.value === 'string' && srcV.value.startsWith('0x')))) {
            const heapAddr = srcV.heapId || srcV.value;
            if (this.heap.has(heapAddr)) {
              const fieldVal = this.heap.get(heapAddr)[subField];
              this.variables.set(targetVarName, {
                name: targetVarName,
                type: 'struct Node*',
                value: fieldVal,
                heapId: (typeof fieldVal === 'string' && fieldVal.startsWith('0x')) ? fieldVal : null
              });
            }
          }
        } else {
          const srcV = this.variables.get(sourceVarName);
          if (srcV) {
            this.variables.set(targetVarName, {
              name: targetVarName,
              type: srcV.type || 'struct Node*',
              value: srcV.value,
              heapId: srcV.heapId || ((typeof srcV.value === 'string' && srcV.value.startsWith('0x')) ? srcV.value : null)
            });
          }
        }
      }

      // 5. Primitive Declaration/Assignment
      const primMatch = lineText.match(/(?:int)\s+([a-zA-Z_]\w*)\s*=\s*(\d+);/);
      if (primMatch) {
        this.variables.set(primMatch[1], { name: primMatch[1], type: 'int', value: parseInt(primMatch[2], 10) });
      }
    },

    renderVariables() {
      const container = $('debug-variables-tree');
      if (!container) return;
      container.innerHTML = '';

      if (this.variables.size === 0) {
        container.innerHTML = `<div class="dim font-11 padding-6">No variables in active frame.</div>`;
        return;
      }

      for (const [key, v] of this.variables) {
        const item = document.createElement('div');
        item.className = 'debug-var-item-group';

        let heapDetails = '';
        if (v.heapId && this.heap.has(v.heapId)) {
          const h = this.heap.get(v.heapId);
          heapDetails = `
            <div class="debug-var-children">
              <div class="debug-var-row sub"><span class="var-name">->data</span>: <span class="var-val">${esc(h.data)}</span> <span class="var-type">(int)</span></div>
              <div class="debug-var-row sub"><span class="var-name">->next</span>: <span class="var-val">${esc(h.next)}</span> <span class="var-type">(struct Node*)</span></div>
            </div>`;
        }

        item.innerHTML =
          `<div class="debug-var-row">` +
            `<div><i class="codicon codicon-symbol-variable"></i> <span class="var-name">${esc(v.name)}</span> <span class="var-type">(${esc(v.type)})</span></div>` +
            `<span class="var-val">${esc(v.value)}</span>` +
          `</div>` +
          heapDetails;

        container.appendChild(item);
      }

      MemoryVisualizer.render();
    },

    evaluateExpression(expr) {
      if (expr.includes('->')) {
        const parts = expr.split('->');
        const root = parts[0].trim();
        const field = parts[1].trim();

        const v = this.variables.get(root);
        if (v && v.heapId && this.heap.has(v.heapId)) {
          const heapObj = this.heap.get(v.heapId);
          debugLog(`> ${expr} = ${heapObj[field]}`);
          return;
        }
      }

      if (this.variables.has(expr)) {
        const v = this.variables.get(expr);
        let extra = '';
        if (v.heapId && this.heap.has(v.heapId)) {
          const h = this.heap.get(v.heapId);
          extra = ` → Node { data: ${h.data}, next: "${h.next}" }`;
        }
        debugLog(`> ${expr} = ${v.value} (${v.type})${extra}`);
      } else {
        debugLog(`> ${expr} = undefined`);
      }
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
     ACTIVITY BAR & SIDEBAR CONTROLLER
     ══════════════════════════════════════════════════════════════════════ */
  const ActivityBar = {
    _activeView: 'explorer',

    init() {
      const items = document.querySelectorAll('.activity-item[data-view]');
      items.forEach(item => {
        item.addEventListener('click', () => {
          const view = item.dataset.view;
          this.switchView(view);
        });
      });
    },

    switchView(viewName) {
      const sb = $('sidebar');
      const isMobile = window.innerWidth <= 768;

      if (this._activeView === viewName && !sb.classList.contains('collapsed')) {
        sb.classList.add('collapsed');
      } else {
        sb.classList.remove('collapsed');

        document.querySelectorAll('.activity-item').forEach(el => el.classList.remove('active'));
        const activeBtn = $(`act-${viewName}`);
        if (activeBtn) activeBtn.classList.add('active');

        document.querySelectorAll('.sidebar-view').forEach(el => el.classList.remove('active'));
        const targetView = $(`view-${viewName}`);
        if (targetView) targetView.classList.add('active');

        this._activeView = viewName;
      }

      if (viewName === 'flowchart') FlowchartGenerator.generateAndRender();
      if (viewName === 'algorithm') AlgorithmReconstructor.generateAndRender();

      if (isMobile) {
        const backdrop = $('sidebar-backdrop');
        if (backdrop) backdrop.classList.toggle('active', !sb.classList.contains('collapsed'));
      }

      setTimeout(() => { if (editor) editor.layout(); }, 150);
    }
  };

  function closeMobileSidebar() {
    const sb = $('sidebar');
    const backdrop = $('sidebar-backdrop');
    if (sb && window.innerWidth <= 768) sb.classList.add('collapsed');
    if (backdrop) backdrop.classList.remove('active');
  }

  /* ══════════════════════════════════════════════════════════════════════
     GLOBAL VFS SEARCH ENGINE
     ══════════════════════════════════════════════════════════════════════ */
  const SearchEngine = {
    init() {
      const input = $('search-input');
      if (input) {
        input.addEventListener('input', () => this.performSearch());
      }
    },

    performSearch() {
      const query = $('search-input').value.trim();
      const header = $('search-results-header');
      const container = $('search-results-tree');
      container.innerHTML = '';

      if (!query) {
        header.textContent = 'Type to search across workspace files';
        return;
      }

      let totalMatches = 0;
      const files = VFS.list();

      for (const path of files) {
        const file = VFS.read(path);
        if (!file) continue;
        const lines = file.content.split('\n');
        const fileMatches = [];

        lines.forEach((line, index) => {
          if (line.toLowerCase().includes(query.toLowerCase())) {
            fileMatches.push({ lineNum: index + 1, text: line.trim() });
          }
        });

        if (fileMatches.length > 0) {
          totalMatches += fileMatches.length;

          const group = document.createElement('div');
          group.className = 'search-file-group';
          const ic = fileIcon(path);

          group.innerHTML =
            `<div class="sidebar-section-header">` +
              `<i class="codicon ${ic.icon} ${ic.cls}"></i>` +
              `<span>${esc(path)}</span>` +
              `<span class="badge">${fileMatches.length}</span>` +
            `</div>`;

          const list = document.createElement('div');
          list.className = 'search-match-list';

          for (const match of fileMatches) {
            const item = document.createElement('div');
            item.className = 'file-tree-item';
            item.innerHTML = `<span class="problem-location">${match.lineNum}:</span> <span>${esc(match.text)}</span>`;
            item.onclick = () => {
              Tabs.open(path);
              if (editor) editor.revealLineInCenter(match.lineNum);
            };
            list.appendChild(item);
          }

          group.appendChild(list);
          container.appendChild(group);
        }
      }

      header.textContent = `${totalMatches} result${totalMatches === 1 ? '' : 's'} in ${container.children.length} file${container.children.length === 1 ? '' : 's'}`;
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
     SOURCE CONTROL SIMULATION (SCM)
     ══════════════════════════════════════════════════════════════════════ */
  const SCM = {
    updateStatus() {
      const list = $('scm-changes-list');
      const badge = $('scm-badge');
      const count = $('scm-changes-count');
      if (!list) return;

      list.innerHTML = '';
      const files = VFS.list();

      for (const path of files) {
        const file = VFS.read(path);
        const ic = fileIcon(path);
        const item = document.createElement('div');
        item.className = 'file-tree-item';
        item.innerHTML =
          `<i class="codicon ${ic.icon} ${ic.cls}"></i>` +
          `<span class="file-name">${esc(path)}</span>` +
          `<span class="file-badge" style="color:var(--vsc-amber)">M</span>`;
        item.onclick = () => Tabs.open(path);
        list.appendChild(item);
      }

      const num = files.length;
      if (badge) badge.textContent = num;
      if (count) count.textContent = num;
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
     COMMAND PALETTE & QUICK OPEN OVERLAY
     ══════════════════════════════════════════════════════════════════════ */
  const CommandPalette = {
    _mode: 'commands',
    _selectedIndex: 0,
    _items: [],

    init() {
      const input = $('palette-input');
      if (input) {
        input.addEventListener('input', () => this._renderResults());
        input.addEventListener('keydown', (e) => this._onKeyDown(e));
      }
      const overlay = $('command-palette-overlay');
      if (overlay) {
        overlay.addEventListener('click', (e) => {
          if (e.target === overlay) this.close();
        });
      }
      const btn = $('btn-quick-palette');
      if (btn) {
        btn.onclick = () => this.show('files');
      }
    },

    show(mode = 'commands') {
      this._mode = mode;
      this._selectedIndex = 0;
      const overlay = $('command-palette-overlay');
      const prefix = $('palette-prefix');
      const input = $('palette-input');

      prefix.textContent = mode === 'commands' ? '>' : '';
      input.placeholder = mode === 'commands' ? 'Type a command to run...' : 'Search files by name...';
      input.value = '';

      overlay.classList.remove('hidden');
      setTimeout(() => input.focus(), 50);
      this._buildItems();
      this._renderResults();
    },

    close() {
      $('command-palette-overlay').classList.add('hidden');
    },

    _buildItems() {
      if (this._mode === 'commands') {
        this._items = [
          { label: 'View Flowchart Graph (Mermaid.js)', shortcut: '', action: () => PanelController.switchPanel('flowchart') },
          { label: 'View Algorithm Steps', shortcut: '', action: () => PanelController.switchPanel('algorithm') },
          { label: 'View Compilation Stages Output', shortcut: '', action: () => PanelController.switchPanel('stages') },
          { label: 'Start Debugging (F5)', shortcut: 'F5', action: () => Debugger.start() },
          { label: 'Run C Program (Build & Execute)', shortcut: 'Ctrl+Enter', action: () => runPipeline(true) },
          { label: 'Build Target to WebAssembly AST & WASM', shortcut: '', action: () => runPipeline(false) },
          { label: 'Create New File', shortcut: 'Ctrl+N', action: () => createNewFile() },
          { label: 'Save Active File', shortcut: 'Ctrl+S', action: () => Tabs.saveActive() },
          { label: 'Toggle Primary Sidebar', shortcut: 'Ctrl+B', action: () => ActivityBar.switchView(ActivityBar._activeView) },
          { label: 'Toggle Integrated Terminal Panel', shortcut: 'Ctrl+`', action: () => toggleTerminal() },
          { label: 'Switch View: File Explorer', shortcut: 'Ctrl+Shift+E', action: () => ActivityBar.switchView('explorer') },
          { label: 'Switch View: Global Search', shortcut: 'Ctrl+Shift+F', action: () => ActivityBar.switchView('search') },
          { label: 'Switch View: Run and Debug', shortcut: 'Ctrl+Shift+D', action: () => ActivityBar.switchView('debug') },
          { label: 'Switch View: IDE Settings', shortcut: '', action: () => ActivityBar.switchView('settings') },
          { label: 'Clear Terminal Output', shortcut: '', action: () => $('terminal').innerHTML = '' },
        ];
      } else {
        this._items = VFS.list().map(path => ({
          label: path,
          shortcut: fileIcon(path).cls,
          action: () => Tabs.open(path)
        }));
      }
    },

    _renderResults() {
      const query = $('palette-input').value.trim().toLowerCase();
      const results = $('palette-results');
      results.innerHTML = '';

      const filtered = this._items.filter(item => item.label.toLowerCase().includes(query));
      this._filteredItems = filtered;

      if (filtered.length === 0) {
        results.innerHTML = `<div class="palette-item"><span class="dim">No matching results</span></div>`;
        return;
      }

      this._selectedIndex = Math.max(0, Math.min(this._selectedIndex, filtered.length - 1));

      filtered.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'palette-item' + (index === this._selectedIndex ? ' active' : '');
        row.innerHTML =
          `<div class="palette-item-left">` +
            `<i class="codicon ${this._mode === 'commands' ? 'codicon-terminal' : fileIcon(item.label).icon}"></i>` +
            `<span>${esc(item.label)}</span>` +
          `</div>` +
          `<span class="palette-item-shortcut">${esc(item.shortcut)}</span>`;

        row.onclick = () => {
          this.close();
          item.action();
        };

        results.appendChild(row);
      });
    },

    _onKeyDown(e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this._selectedIndex = (this._selectedIndex + 1) % (this._filteredItems?.length || 1);
        this._renderResults();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this._selectedIndex = (this._selectedIndex - 1 + (this._filteredItems?.length || 1)) % (this._filteredItems?.length || 1);
        this._renderResults();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (this._filteredItems && this._filteredItems[this._selectedIndex]) {
          const item = this._filteredItems[this._selectedIndex];
          this.close();
          item.action();
        }
      } else if (e.key === 'Escape') {
        this.close();
      }
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
     BOTTOM PANEL TABS CONTROLLER (FLOWCHART, ALGORITHM, PROBLEMS, OUTPUT, DEBUG, TERMINAL)
     ══════════════════════════════════════════════════════════════════════ */
  const PanelController = {
    _activePanel: 'terminal',

    init() {
      const tabs = document.querySelectorAll('.terminal-tab[data-panel]');
      tabs.forEach(tab => {
        tab.addEventListener('click', () => {
          this.switchPanel(tab.dataset.panel);
        });
      });

      $('btn-close-term').onclick = () => toggleTerminal(true);
    },

    switchPanel(panelName) {
      document.querySelectorAll('.terminal-tab').forEach(el => el.classList.remove('active'));
      const activeTab = $(`ptab-${panelName}`);
      if (activeTab) activeTab.classList.add('active');

      document.querySelectorAll('.panel-body-content').forEach(el => el.classList.add('hidden'));
      const targetBody = $(`pbody-${panelName}`);
      if (targetBody) targetBody.classList.remove('hidden');

      this._activePanel = panelName;

      if (panelName === 'tutor') {
        MemoryVisualizer.generateTrace();
        MemoryVisualizer.jumpToStep(MemoryVisualizer._currentStep || 0);
        requestAnimationFrame(() => {
          if (MemoryVisualizer._cy) {
            try { MemoryVisualizer._cy.resize(); } catch(e) {}
          }
        });
      }
      if (panelName === 'flowchart') FlowchartGenerator.generateAndRender();
      if (panelName === 'algorithm') AlgorithmReconstructor.generateAndRender();
      if (panelName === 'stages') CompilationOutputs.render();

      const panel = $('terminal-panel');
      if (panel.classList.contains('collapsed')) {
        toggleTerminal();
      }
    }
  };

  function toggleTerminal(forceCollapse = false) {
    const panel = $('terminal-panel');
    const icon = $('term-toggle-icon');
    if (forceCollapse) {
      panel.classList.add('collapsed');
    } else {
      panel.classList.toggle('collapsed');
    }
    if (icon) {
      icon.className = panel.classList.contains('collapsed') ? 'codicon codicon-chevron-up' : 'codicon codicon-chevron-down';
    }
    setTimeout(() => { if (editor) editor.layout(); }, 150);
  }

  /* ══════════════════════════════════════════════════════════════════════
     SETTINGS & THEME CONTROLLER
     ══════════════════════════════════════════════════════════════════════ */
  const SettingsController = {
    init() {
      const themeSelect = $('setting-theme');
      if (themeSelect) {
        themeSelect.onchange = (e) => {
          document.body.className = e.target.value;
        };
      }

      const fontInput = $('setting-font-size');
      if (fontInput) {
        fontInput.onchange = (e) => {
          const val = parseInt(e.target.value, 10) || 14;
          if (editor) editor.updateOptions({ fontSize: val });
        };
      }

      const tabSelect = $('setting-tab-size');
      if (tabSelect) {
        tabSelect.onchange = (e) => {
          const val = parseInt(e.target.value, 10) || 4;
          if (editor) editor.updateOptions({ tabSize: val });
          $('status-spaces').textContent = `Spaces: ${val}`;
        };
      }

      const minimapCheckbox = $('setting-minimap');
      if (minimapCheckbox) {
        minimapCheckbox.onchange = (e) => {
          if (editor) editor.updateOptions({ minimap: { enabled: e.target.checked } });
        };
      }

      const wrapCheckbox = $('setting-word-wrap');
      if (wrapCheckbox) {
        wrapCheckbox.onchange = (e) => {
          if (editor) editor.updateOptions({ wordWrap: e.target.checked ? 'on' : 'off' });
        };
      }
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
     MONACO EDITOR BOOT & RESIZE OBSERVER
     ══════════════════════════════════════════════════════════════════════ */
  let editor = null;
  let monacoBooted = false;

  function bootMonaco() {
    if (monacoBooted) return;
    if (typeof require === 'undefined' || typeof require.config === 'undefined') {
      setTimeout(bootMonaco, 80);
      return;
    }
    monacoBooted = true;
    require.config({
      paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs' }
    });
    require(['vs/editor/editor.main'], () => {
      monaco.editor.defineTheme('ide-slate-dark', {
        base: 'vs-dark', inherit: true,
        rules: [
          { token: 'keyword',  foreground: '569cd6', fontStyle: 'bold' },
          { token: 'type',     foreground: '4ec9b0' },
          { token: 'string',   foreground: 'ce9178' },
          { token: 'number',   foreground: 'b5cea8' },
          { token: 'comment',  foreground: '6a9955', fontStyle: 'italic' },
        ],
        colors: {
          'editor.background':                '#1e1e1e',
          'editor.lineHighlightBackground':   '#2a2d2e',
          'editorLineNumber.foreground':       '#858585',
          'editorLineNumber.activeForeground': '#c6c6c6',
        }
      });

      editor = monaco.editor.create($('monaco-editor'), {
        theme: 'ide-slate-dark',
        fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
        fontSize: 14,
        lineHeight: 22,
        minimap: { enabled: false },
        automaticLayout: true,
        tabSize: 4,
        scrollBeyondLastLine: false,
        padding: { top: 10, bottom: 10 },
        renderWhitespace: 'selection',
        bracketPairColorization: { enabled: true },
        wordWrap: 'on',
        glyphMargin: true,
      });

      editor.onMouseDown((e) => {
        if (e.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) {
          const line = e.target.position.lineNumber;
          Debugger.toggleBreakpoint(line);
        }
      });

      editor.onDidChangeCursorPosition((e) => {
        $('status-cursor').textContent = `Ln ${e.position.lineNumber}, Col ${e.position.column}`;
      });

      editor.onDidChangeModelContent(() => {
        const path = Tabs.getActive();
        if (path && VFS.exists(path)) {
          const file = VFS.read(path);
          if (!file.readOnly) {
            file.content = editor.getValue();
            Tabs.markDirty(path, true);
          }
        }
      });

      editor.addAction({
        id: 'start-debug',
        label: 'Start Debugging',
        keybindings: [monaco.KeyCode.F5],
        run: () => Debugger.start(),
      });

      editor.addAction({
        id: 'run-program',
        label: 'Build & Run Program',
        keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
        run: () => runPipeline(true),
      });

      editor.addAction({
        id: 'save-file',
        label: 'Save File',
        keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS],
        run: () => Tabs.saveActive(),
      });

      if (window.ResizeObserver) {
        const ro = new ResizeObserver(() => {
          if (editor) editor.layout();
        });
        ro.observe($('editor-area'));
      }

      Tabs.open('main.c');
    });
  }

  /* ══════════════════════════════════════════════════════════════════════
     INIT & EVENT BINDINGS
     ══════════════════════════════════════════════════════════════════════ */
  window.addEventListener('DOMContentLoaded', () => {
    VFS.write('main.c', PRESETS.linkedlist[1], { language: 'c' });

    populatePresets();
    bindEvents();
    ActivityBar.init();
    CommandPalette.init();
    PanelController.init();
    SearchEngine.init();
    SettingsController.init();
    Debugger.init();
    MemoryVisualizer.init();
    FlowchartGenerator.init();
    AlgorithmReconstructor.init();
    FileExplorer.render();
    SCM.updateStatus();
    bootMonaco();
  });

  function populatePresets() {
    const sel = $('preset-select');
    if (!sel) return;
    sel.innerHTML = '';
    for (const [key, [label]] of Object.entries(PRESETS)) {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = label;
      sel.appendChild(opt);
    }
  }

  function bindEvents() {
    const presetSelect = $('preset-select');
    if (presetSelect) {
      presetSelect.onchange = (e) => {
        const p = PRESETS[e.target.value];
        if (p) {
          VFS.write('main.c', p[1], { language: 'c' });
          Tabs.updateModel('main.c');
          Tabs.open('main.c');
        }
      };
    }

    // Header Buttons
    $('btn-toggle-sidebar').onclick = () => ActivityBar.switchView(ActivityBar._activeView);
    $('btn-toggle-panel').onclick   = () => toggleTerminal();

    const backdrop = $('sidebar-backdrop');
    if (backdrop) backdrop.onclick = () => closeMobileSidebar();

    const headerOpenEditors = $('header-open-editors');
    if (headerOpenEditors) {
      headerOpenEditors.onclick = () => {
        $('list-open-editors').classList.toggle('collapsed');
      };
    }

    const headerProjectFiles = $('header-project-files');
    if (headerProjectFiles) {
      headerProjectFiles.onclick = () => {
        $('file-tree').classList.toggle('collapsed');
      };
    }

    $('btn-build').onclick  = () => runPipeline(false);
    $('btn-run').onclick    = () => runPipeline(true);
    $('btn-sidebar-new').onclick   = () => createNewFile();
    $('btn-sidebar-clean').onclick = () => {
      const active = Tabs.getActive();
      VFS.list().forEach(p => { if (p !== active) VFS.remove(p); });
    };

    $('btn-welcome-new').onclick     = () => createNewFile();
    $('btn-welcome-palette').onclick = () => CommandPalette.show('commands');

    $('btn-clear-term').onclick = (e) => {
      e.stopPropagation();
      $('terminal').innerHTML = '';
      $('output-log').innerHTML = '';
      $('debug-log').innerHTML = '';
    };

    // Context Menu Item Listeners
    $('ctx-open').onclick = () => {
      if (ContextMenu._targetPath) Tabs.open(ContextMenu._targetPath);
      ContextMenu.hide();
    };
    $('ctx-rename').onclick = () => {
      if (ContextMenu._targetPath) renameFile(ContextMenu._targetPath);
      ContextMenu.hide();
    };
    $('ctx-delete').onclick = () => {
      if (ContextMenu._targetPath) deleteFile(ContextMenu._targetPath);
      ContextMenu.hide();
    };

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#context-menu')) {
        ContextMenu.hide();
      }
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      const isCmdOrCtrl = e.ctrlKey || e.metaKey;

      if (e.key === 'F5') {
        e.preventDefault();
        if (!Debugger.active) Debugger.start();
        else Debugger.continue();
      } else if (e.key === 'F10') {
        e.preventDefault();
        Debugger.stepOver();
      } else if (e.key === 'F11') {
        e.preventDefault();
        Debugger.stepInto();
      } else if (isCmdOrCtrl && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
        e.preventDefault();
        CommandPalette.show('commands');
      } else if (e.key === 'F1') {
        e.preventDefault();
        CommandPalette.show('commands');
      } else if (isCmdOrCtrl && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        CommandPalette.show('files');
      } else if (isCmdOrCtrl && e.key === 'Enter') {
        e.preventDefault();
        runPipeline(true);
      } else if (isCmdOrCtrl && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        Tabs.saveActive();
      } else if (isCmdOrCtrl && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        createNewFile();
      } else if (isCmdOrCtrl && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        ActivityBar.switchView(ActivityBar._activeView);
      } else if (isCmdOrCtrl && (e.key === '`' || e.key === 'j' || e.key === 'J')) {
        e.preventDefault();
        toggleTerminal();
      }
    });

    window.addEventListener('resize', () => {
      if (editor) editor.layout();
    });

    initResize($('sidebar-resize'), 'sidebar', 'horizontal');
    initResize($('terminal-resize'), 'terminal-panel', 'vertical');
  }

  /* ── Resize Handles ─────────────────────────────────────────────────── */
  function initResize(handle, targetId, direction) {
    if (!handle) return;
    let startPos, startSize;
    const onMouseMove = (e) => {
      const el = $(targetId);
      if (direction === 'horizontal') {
        el.style.width = Math.max(160, startSize + (e.clientX - startPos)) + 'px';
      } else {
        el.style.height = Math.max(34, startSize - (e.clientY - startPos)) + 'px';
      }
      if (editor) editor.layout();
    };
    const onMouseUp = () => {
      handle.classList.remove('active');
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      if (editor) editor.layout();
    };
    handle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      handle.classList.add('active');
      const el = $(targetId);
      startPos = direction === 'horizontal' ? e.clientX : e.clientY;
      startSize = direction === 'horizontal' ? el.offsetWidth : el.offsetHeight;
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });
  }

  /* ── Breadcrumbs & Status Bar Helpers ───────────────────────────────── */
  function updateBreadcrumbs(path) {
    const fn = $('breadcrumb-filename');
    const ic = $('breadcrumb-file-icon');
    if (path) {
      if (fn) fn.textContent = path;
      if (ic) ic.className = `codicon ${fileIcon(path).icon} ${fileIcon(path).cls}`;
    } else {
      if (fn) fn.textContent = 'None';
    }
  }

  function updateStatusBar() {
    const path = Tabs.getActive();
    if (path) {
      const file = VFS.read(path);
      $('status-lang').innerHTML = `<i class="codicon codicon-code"></i> ${(file?.language || 'plaintext').toUpperCase()}`;
    } else {
      $('status-lang').textContent = '';
      $('status-cursor').textContent = '';
    }
  }

  /* ══════════════════════════════════════════════════════════════════════
     COMPILER PIPELINE & ISOLATED STAGE OUTPUTS
     ══════════════════════════════════════════════════════════════════════ */
  function runPipeline(execute) {
    const CJS = window.CompilerJS;
    if (!CJS) {
      termLog('CompilerJS engine not loaded.', 'err');
      return;
    }

    let entryPath = Tabs.getActive();
    if (!entryPath || !entryPath.endsWith('.c') || !VFS.exists(entryPath)) {
      if (VFS.exists('main.c')) {
        entryPath = 'main.c';
      } else {
        const cFiles = VFS.list().filter(p => p.endsWith('.c'));
        entryPath = cFiles.length > 0 ? cFiles[0] : null;
      }
    }

    if (!entryPath) {
      termLog('No C source file (.c) available to compile.', 'err');
      return;
    }

    const entryFile = VFS.read(entryPath);
    if (!entryFile) {
      termLog(`File ${entryPath} not found.`, 'err');
      return;
    }

    const source = entryFile.content;

    // Switch to Terminal Panel
    PanelController.switchPanel('terminal');

    const term = $('terminal');
    term.innerHTML = '';
    termLog(`[Build] Compiling target: ${entryPath}…`);

    const errors = [];
    const warnings = [];

    try {
      // ── Stage 1: Preprocess ──────────────────────────────────────
      const ppText = extractPreprocessed(CJS, entryPath, source, errors);
      outputLog(`[1/4] Preprocessed C source compiled.`);

      // ── Stage 2: AST ─────────────────────────────────────────────
      const astText = extractAST(CJS, entryPath, source, errors);
      outputLog(`[2/4] Parsed Abstract Syntax Tree.`);

      // ── Stage 3: WASM Codegen ────────────────────────────────────
      const wasmInfo = extractWasm(CJS, entryPath, source, errors, warnings);

      let sectionSummary = `=== WASM Binary Sections for ${entryPath} ===\n\n`;
      for (const sec of wasmInfo.sections) {
        sectionSummary += `Section ${sec.id} (${sec.name}): ${sec.length.toLocaleString()} bytes @ offset ${sec.offset}\n`;
      }
      sectionSummary += `\nTotal: ${wasmInfo.bytes.length.toLocaleString()} bytes, ${wasmInfo.sections.length} sections\n`;

      outputLog(`[3/4] WebAssembly Codegen complete (${wasmInfo.bytes.length} bytes).`);

      // Store in CompilationOutputs (Clean Tab Isolation — NO tabs opened)
      CompilationOutputs.set(ppText, astText, wasmInfo.wastText, sectionSummary);
      FlowchartGenerator.generateAndRender();
      AlgorithmReconstructor.generateAndRender();

      for (const w of warnings) {
        termLog(`[Warning] ${w}`, 'warn');
      }

      setBuildStatus('success', `Build OK (${wasmInfo.bytes.length} B)`);
      updateDiagnostics(entryPath, errors, warnings);

      if (execute) {
        termLog('[4/4] Executing WebAssembly module…');
        executeWasm(wasmInfo.bytes);
      } else {
        termLog('[Build] Done. Check Compilation Stages Explorer to inspect outputs.');
      }

    } catch (err) {
      for (const e of errors) termLog(`[Error] ${e}`, 'err');
      if (err.message) termLog(`[Error] ${err.message}`, 'err');
      setBuildStatus('error', 'Build failed');
      updateDiagnostics(entryPath, errors, warnings);
    }
  }

  function updateDiagnostics(filePath, errors, warnings) {
    const list = $('problems-list');
    const badge = $('problems-count-badge');
    const errCountEl = $('status-err-count');
    const warnCountEl = $('status-warn-count');

    if (!list) return;
    list.innerHTML = '';

    const total = errors.length + warnings.length;
    if (badge) badge.textContent = total;
    if (errCountEl) errCountEl.textContent = errors.length;
    if (warnCountEl) warnCountEl.textContent = warnings.length;

    // Apply Monaco Markers
    if (window.monaco && editor) {
      const uri = monaco.Uri.parse('vfs:///' + filePath);
      const model = monaco.editor.getModel(uri);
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
            severity: monaco.MarkerSeverity.Error,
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
            severity: monaco.MarkerSeverity.Warning,
          });
        });
        monaco.editor.setModelMarkers(model, 'c-compiler', markers);
      }
    }

    if (total === 0) {
      list.innerHTML = `
        <div class="problems-empty">
          <i class="codicon codicon-check-all"></i>
          <span>No problems have been detected in the workspace so far.</span>
        </div>`;
      return;
    }

    errors.forEach(e => {
      const match = e.match(/(\d+):(.*)/);
      const line = match ? parseInt(match[1], 10) : 1;
      const msg = match ? match[2] : e;

      const item = document.createElement('div');
      item.className = 'problem-item';
      item.innerHTML =
        `<i class="codicon codicon-error problem-icon-err"></i>` +
        `<span class="problem-msg">${esc(msg)}</span>` +
        `<span class="problem-location">${esc(filePath)}:${line}</span>`;

      item.onclick = () => {
        Tabs.open(filePath);
        if (editor) editor.revealLineInCenter(line);
      };
      list.appendChild(item);
    });

    warnings.forEach(w => {
      const match = w.match(/(\d+):(.*)/);
      const line = match ? parseInt(match[1], 10) : 1;
      const msg = match ? match[2] : w;

      const item = document.createElement('div');
      item.className = 'problem-item';
      item.innerHTML =
        `<i class="codicon codicon-warning problem-icon-warn"></i>` +
        `<span class="problem-msg">${esc(msg)}</span>` +
        `<span class="problem-location">${esc(filePath)}:${line}</span>`;

      item.onclick = () => {
        Tabs.open(filePath);
        if (editor) editor.revealLineInCenter(line);
      };
      list.appendChild(item);
    });
  }

  function setBuildStatus(type, text) {
    const el = $('status-build');
    if (!el) return;
    if (type === 'success') {
      el.className = 'status-item status-badge-ok';
      el.innerHTML = `<i class="codicon codicon-check"></i> ${esc(text)}`;
    } else if (type === 'error') {
      el.className = 'status-item status-badge-err';
      el.innerHTML = `<i class="codicon codicon-error"></i> ${esc(text)}`;
    } else {
      el.className = 'status-item';
      el.innerHTML = `<i class="codicon codicon-loading codicon-modifier-spin"></i> ${esc(text)}`;
    }
  }

  /* ── Panel Log Helpers ─────────────────────────────────────────────── */
  function termLog(msg, type) {
    const term = $('terminal');
    if (!term) return;
    const cls = type === 'err' ? 'term-err' : type === 'warn' ? 'term-warn' : type === 'out' ? 'term-out' : 'term-sys';
    term.innerHTML += `<div class="term-line ${cls}">${esc(msg)}</div>`;
    term.scrollTop = term.scrollHeight;
  }

  function outputLog(msg) {
    const out = $('output-log');
    if (!out) return;
    out.innerHTML += `<div class="term-line term-sys">${esc(msg)}</div>`;
    out.scrollTop = out.scrollHeight;
  }

  function debugLog(msg) {
    const dbg = $('debug-log');
    if (!dbg) return;
    dbg.innerHTML += `<div class="term-line term-out">${esc(msg)}</div>`;
    dbg.scrollTop = dbg.scrollHeight;
  }

  /* ══════════════════════════════════════════════════════════════════════
     PIPELINE STAGE EXTRACTORS
     ══════════════════════════════════════════════════════════════════════ */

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

  function extractWasm(CJS, filename, source, errors, warnings) {
    let bytes = null;
    let wastText = '';
    let sections = [];

    const fakeFs = {
      readFileSync: (path) => {
        const cleanPath = path.replace(/^\/+/, '');
        const f = VFS.read(cleanPath) || VFS.read(path);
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

    const allCFiles = VFS.list().filter(p => p.endsWith('.c'));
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

  function executeWasm(bytes) {
    if (!bytes || bytes.length === 0) {
      termLog('[Runtime] No WASM binary available to execute.', 'err');
      return;
    }

    const hostUrl = new URL('host.js', location.href).href;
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
              termLog(line, 'out');
              debugLog(line);
            }
          });
        } else if (m.type === 'stderr') {
          termLog(m.text, 'err');
        } else if (m.type === 'exit') {
          termLog(`[Process Exited] Return code: ${m.code}`);
          debugLog(`Process exited with code ${m.code}`);
          worker.terminate();
          URL.revokeObjectURL(url);
        } else if (m.type === 'error') {
          termLog(`[Runtime Error] ${m.message}`, 'err');
          worker.terminate();
          URL.revokeObjectURL(url);
        }
      };

      worker.onerror = (e) => {
        termLog(`[Worker Exception] ${e.message}`, 'err');
        worker.terminate();
        URL.revokeObjectURL(url);
      };

      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      worker.postMessage({ type: 'run', bytes: buffer }, [buffer]);

    } catch (err) {
      termLog(`[Worker Exception] ${err.message}`, 'err');
    }
  }

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

})();
