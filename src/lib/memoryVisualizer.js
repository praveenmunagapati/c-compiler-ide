// ── Memory Visualizer (C Execution Trace Simulator) ────────────────────

export function simulateCProgram(code) {
  const rawLines = code.split('\n');
  const trace = [];
  const heap = new Map();
  let nextHeapAddr = 0x2000;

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
      lineNum,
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
      mainFrame.vars.set(varName, { name: varName, type: isPtrType ? 'struct Node*' : 'int', value: val });
      recordStep(lineNum, text, `Initialized ${varName} = ${val}`);
      i++;
      continue;
    }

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

    if (text.startsWith('if')) {
      const condMatch = text.match(/if\s*\((.+)\)/);
      let condResult = true;
      if (condMatch) {
        const condStr = condMatch[1].trim();
        if (condStr.includes('!head') || condStr.includes('!second') || condStr.includes('!third')) {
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

    if (text.startsWith('return')) {
      const retVal = text.substring(6).replace(';', '').trim();
      recordStep(lineNum, text, `Program return ${retVal}`);
      break;
    }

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
}
