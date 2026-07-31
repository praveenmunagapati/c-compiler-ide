import { useIDE } from '../../hooks/useIDEStore';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';

export default function SettingsView() {
  const { state, actions } = useIDE();

  return (
    <>
      <Box sx={{ px: 2, py: 1.2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1, color: 'primary.main', fontSize: 11 }}>
          SETTINGS
        </Typography>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        {/* Theme Select */}
        <FormControl fullWidth size="small">
          <InputLabel>Color Theme</InputLabel>
          <Select
            value={state.settings.theme}
            label="Color Theme"
            onChange={(e) => {
              actions.setSettings({ theme: e.target.value });
              document.body.className = e.target.value;
            }}
            sx={{ borderRadius: 2 }}
          >
            <MenuItem value="vscode-theme-dark-modern">VS Code Dark Modern</MenuItem>
            <MenuItem value="vscode-theme-dark-plus">VS Code Dark+</MenuItem>
            <MenuItem value="vscode-theme-monokai">Monokai</MenuItem>
            <MenuItem value="vscode-theme-light-plus">VS Code Light+</MenuItem>
          </Select>
        </FormControl>

        {/* Font Size */}
        <TextField
          fullWidth
          size="small"
          type="number"
          label="Font Size (px)"
          value={state.settings.fontSize}
          onChange={(e) => {
            const val = parseInt(e.target.value, 10) || 14;
            actions.setSettings({ fontSize: val });
            const editor = actions.getEditor();
            if (editor) editor.updateOptions({ fontSize: val });
          }}
          inputProps={{ min: 10, max: 24 }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
        />

        {/* Tab Size */}
        <FormControl fullWidth size="small">
          <InputLabel>Tab Size (Spaces)</InputLabel>
          <Select
            value={state.settings.tabSize}
            label="Tab Size (Spaces)"
            onChange={(e) => {
              const val = parseInt(e.target.value, 10) || 4;
              actions.setSettings({ tabSize: val });
              const editor = actions.getEditor();
              if (editor) editor.updateOptions({ tabSize: val });
            }}
            sx={{ borderRadius: 2 }}
          >
            <MenuItem value={2}>2 Spaces</MenuItem>
            <MenuItem value={4}>4 Spaces</MenuItem>
            <MenuItem value={8}>8 Spaces</MenuItem>
          </Select>
        </FormControl>

        {/* Enable Minimap Switch */}
        <FormControlLabel
          control={
            <Switch
              checked={state.settings.minimap}
              onChange={(e) => {
                actions.setSettings({ minimap: e.target.checked });
                const editor = actions.getEditor();
                if (editor) editor.updateOptions({ minimap: { enabled: e.target.checked } });
              }}
              color="primary"
            />
          }
          label={<Typography variant="body2" sx={{ fontSize: 13, color: 'text.primary' }}>Enable Editor Minimap</Typography>}
        />

        {/* Word Wrap Switch */}
        <FormControlLabel
          control={
            <Switch
              checked={state.settings.wordWrap}
              onChange={(e) => {
                actions.setSettings({ wordWrap: e.target.checked });
                const editor = actions.getEditor();
                if (editor) editor.updateOptions({ wordWrap: e.target.checked ? 'on' : 'off' });
              }}
              color="primary"
            />
          }
          label={<Typography variant="body2" sx={{ fontSize: 13, color: 'text.primary' }}>Word Wrap Code</Typography>}
        />
      </Box>
    </>
  );
}
