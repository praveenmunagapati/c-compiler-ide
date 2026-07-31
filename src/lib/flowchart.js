import { esc } from './utils';

// ── Flowchart Generator (Mermaid DSL) ──────────────────────────────────

export function parseCToMermaid(code) {
  const lines = code.split('\n');
  let nodeIdx = 1;
  let dsl = 'flowchart TD\n';
  const statements = [];
  let inMultiLineComment = false;

  lines.forEach((rawLine) => {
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
    statements.push({ text: l });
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
          prevNodes.forEach(p => { dsl += `  ${p} --> ${loop.condId}\n`; });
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
      prevNodes.forEach(p => { dsl += `  ${p} --> ${condId}{"While Loop: ${cond}?"}\n`; });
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
        currentPrev.forEach(p => { dsl += `  ${p} --> ${initId}["Init: ${init}"]\n`; });
        currentPrev = [initId];
      }
      const condId = `N${nodeIdx++}`;
      const exitId = `N${nodeIdx++}`;
      currentPrev.forEach(p => { dsl += `  ${p} --> ${condId}{"For Check: ${cond}?"}\n`; });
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
      prevNodes.forEach(p => { dsl += `  ${p} --> ${condId}{"If Check: ${cond}?"}\n`; });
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
      prevNodes.forEach(p => { dsl += `  ${p} --> ${id}[/"I/O Output: ${cleanText}"/]\n`; });
      prevNodes = [id];
      return;
    }

    if (text.includes('malloc(') || text.includes('calloc(') || text.includes('free(')) {
      const id = `N${nodeIdx++}`;
      prevNodes.forEach(p => { dsl += `  ${p} --> ${id}["Memory Ops: ${cleanText}"]\n`; });
      prevNodes = [id];
      return;
    }

    if (text.startsWith('return')) {
      const id = `N${nodeIdx++}`;
      prevNodes.forEach(p => { dsl += `  ${p} --> ${id}["${cleanText}"]\n`; });
      dsl += `  ${id} --> EndNode(["■ Stop Execution"])\n`;
      prevNodes = [];
      return;
    }

    const id = `N${nodeIdx++}`;
    prevNodes.forEach(p => { dsl += `  ${p} --> ${id}["${cleanText}"]\n`; });
    prevNodes = [id];
  });

  if (prevNodes.length > 0) {
    prevNodes.forEach(p => { dsl += `  ${p} --> StopNode(["■ Stop Execution"])\n`; });
  }

  return dsl;
}

export async function renderMermaid(container, dsl, svgId) {
  if (!container) return;
  if (!window.mermaid) {
    try {
      const m = await import('https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs');
      window.mermaid = m.default;
      window.mermaid.initialize({ startOnLoad: false, theme: 'dark', flowchart: { curve: 'basis', htmlLabels: true } });
    } catch (e) {
      container.innerHTML = `<pre style="color:#9a9ab4;padding:12px;font-size:12px;">${esc(dsl)}</pre>`;
      return;
    }
  }
  try {
    const uniqueId = svgId + Math.floor(Math.random() * 100000);
    const { svg } = await window.mermaid.render(uniqueId, dsl);
    container.innerHTML = svg;
  } catch (err) {
    container.innerHTML = `<pre style="color:#9a9ab4;padding:12px;font-size:12px;">${esc(dsl)}</pre>`;
  }
}
