// HTML escape
export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// File icon mapping
export function fileIcon(path) {
  if (path.endsWith('.c'))    return { icon: 'codicon-file-code', cls: 'icon-c' };
  if (path.endsWith('.h'))    return { icon: 'codicon-file-code', cls: 'icon-header' };
  if (path.endsWith('.i'))    return { icon: 'codicon-file-code', cls: 'icon-header' };
  if (path.endsWith('.ast'))  return { icon: 'codicon-type-hierarchy', cls: 'icon-ast' };
  if (path.endsWith('.wat'))  return { icon: 'codicon-file-binary', cls: 'icon-wasm' };
  if (path.endsWith('.wasm')) return { icon: 'codicon-file-binary', cls: 'icon-wasm' };
  if (path.endsWith('.txt'))  return { icon: 'codicon-output', cls: 'icon-output' };
  return { icon: 'codicon-file', cls: 'icon-default' };
}

// Language from extension
export function langFromExt(path) {
  if (path.endsWith('.c') || path.endsWith('.h') || path.endsWith('.i')) return 'c';
  if (path.endsWith('.wat') || path.endsWith('.wast')) return 'wat';
  return 'plaintext';
}

// cn utility for combining class names
export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
