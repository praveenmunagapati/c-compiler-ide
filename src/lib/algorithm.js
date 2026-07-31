// ── Algorithm Step Reconstructor ───────────────────────────────────────

export function parseCToAlgorithmSteps(code) {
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
    steps.push({ num: stepNum++, title: 'System Headers & Structure Definitions', desc, snippet });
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
      desc: 'Pass arguments into subroutines and calculate values.',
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
      snippet: 'printf("Output: %d\\n", val);'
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
}
