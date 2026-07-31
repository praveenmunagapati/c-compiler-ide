import { langFromExt } from './utils';

// Create a new VFS instance (plain object store with event callbacks)
export function createVFS() {
  const files = new Map();
  const listeners = new Set();

  function notify() {
    listeners.forEach(fn => fn());
  }

  return {
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    write(path, content, opts = {}) {
      files.set(path, {
        content,
        language: opts.language || langFromExt(path),
        readOnly: opts.readOnly || false,
        dirty: opts.dirty || false,
      });
      notify();
    },

    read(path) {
      return files.get(path) || null;
    },

    exists(path) {
      return files.has(path);
    },

    remove(path) {
      if (!files.has(path)) return;
      files.delete(path);
      notify();
    },

    rename(oldPath, newPath) {
      if (!oldPath || !newPath || oldPath === newPath) return;
      if (!files.has(oldPath)) return;
      const fileData = files.get(oldPath);
      files.delete(oldPath);
      fileData.language = langFromExt(newPath);
      files.set(newPath, fileData);
      notify();
    },

    list() {
      return Array.from(files.keys()).sort((a, b) => a.localeCompare(b));
    },

    getFiles() {
      return files;
    },
  };
}
