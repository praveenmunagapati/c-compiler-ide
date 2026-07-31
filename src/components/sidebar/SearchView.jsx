import { useState } from 'react';
import { useIDE } from '../../hooks/useIDEStore';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import SearchIcon from '@mui/icons-material/Search';
import ClearAllIcon from '@mui/icons-material/ClearAll';
import CodeIcon from '@mui/icons-material/Code';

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
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1, color: 'primary.main', fontSize: 11 }}>
          SEARCH
        </Typography>
        <Tooltip title="Clear Search">
          <IconButton size="small" onClick={() => setQuery('')} sx={{ color: 'text.secondary' }}>
            <ClearAllIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ p: 2 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search workspace (e.g. main, printf)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              </InputAdornment>
            ),
          }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 9999, bgcolor: 'surface.containerLowest' } }}
        />
        <Typography variant="caption" sx={{ display: 'block', mt: 1.5, color: 'text.secondary' }}>
          {query.trim()
            ? `${totalMatches} result${totalMatches === 1 ? '' : 's'} in ${results.length} file${results.length === 1 ? '' : 's'}`
            : 'Type to search across workspace files'
          }
        </Typography>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', px: 1 }}>
        {results.map(({ path, matches }) => (
          <Box key={path} sx={{ mb: 1.5 }}>
            <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1, py: 0.5, color: 'primary.main', fontSize: 12, fontWeight: 600 }}>
              <CodeIcon fontSize="small" /> {path}
            </Typography>
            <List disablePadding>
              {matches.map((m, idx) => (
                <ListItemButton
                  key={idx}
                  onClick={() => {
                    actions.openTab(path);
                    const editor = actions.getEditor();
                    if (editor) editor.revealLineInCenter(m.lineNum);
                  }}
                  sx={{ py: 0.4, px: 2, borderRadius: 2 }}
                >
                  <ListItemText
                    primary={`${m.lineNum}: ${m.text}`}
                    primaryTypographyProps={{ fontSize: 12, noWrap: true, fontFamily: 'monospace' }}
                  />
                </ListItemButton>
              ))}
            </List>
          </Box>
        ))}
      </Box>
    </>
  );
}
