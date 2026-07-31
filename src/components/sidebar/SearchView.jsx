import { useState } from 'react';
import { useIDE } from '../../hooks/useIDEStore';
import { fileIcon, esc } from '../../lib/utils';

export default function SearchView() {
  const { state, actions } = useIDE();
  const [query, setQuery] = useState('');

  const results = [];
  if (query.trim()) {
    for (const path of state.fileList) {
      const file = actions.vfs.read(path);
      if (!file) continue;
      const lines = file.content.split('\n');
      const matches = [];
      lines.forEach((line, index) => {
        if (line.toLowerCase().includes(query.toLowerCase())) {
          matches.push({ lineNum: index + 1, text: line.trim() });
        }
      });
      if (matches.length > 0) {
        results.push({ path, matches });
      }
    }
  }

  const totalMatches = results.reduce((sum, r) => sum + r.matches.length, 0);

  return (
    <>
      <div className="sidebar-header">
        <span className="sidebar-title">SEARCH</span>
        <div className="sidebar-actions">
          <button className="sidebar-action-btn" title="Clear Search" onClick={() => setQuery('')}>
            <i className="codicon codicon-clear-all"></i>
          </button>
        </div>
      </div>
      <div className="sidebar-view-content">
        <div className="search-box-wrapper">
          <div className="input-with-icon">
            <i className="codicon codicon-search search-input-icon"></i>
            <input
              type="text"
              className="vscode-input"
              placeholder="Search (e.g. main, printf, int)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
              spellCheck="false"
            />
          </div>
        </div>
        <div className="search-results-header">
          {query.trim()
            ? `${totalMatches} result${totalMatches === 1 ? '' : 's'} in ${results.length} file${results.length === 1 ? '' : 's'}`
            : 'Type to search across workspace files'
          }
        </div>
        <div className="search-results-tree">
          {results.map(({ path, matches }) => {
            const ic = fileIcon(path);
            return (
              <div key={path} className="search-file-group">
                <div className="sidebar-section-header">
                  <i className={`codicon ${ic.icon} ${ic.cls}`}></i>
                  <span>{path}</span>
                  <span className="badge">{matches.length}</span>
                </div>
                <div className="search-match-list">
                  {matches.map((m, idx) => (
                    <div
                      key={idx}
                      className="file-tree-item"
                      onClick={() => {
                        actions.openTab(path);
                        const editor = actions.getEditor();
                        if (editor) editor.revealLineInCenter(m.lineNum);
                      }}
                    >
                      <span className="problem-location">{m.lineNum}:</span>
                      <span>{m.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
