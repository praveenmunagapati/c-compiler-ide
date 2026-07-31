import { useEffect, useRef } from 'react';
import { useIDE } from '../hooks/useIDEStore';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';

export default function Modal() {
  const { state, actions } = useIDE();
  const inputRef = useRef(null);

  useEffect(() => {
    if (state.modalOpen && inputRef.current) {
      setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 50);
    }
  }, [state.modalOpen]);

  if (!state.modalOpen || !state.modalConfig) return null;

  const { title, desc, placeholder, defaultValue, confirmText, isDanger, onConfirm } = state.modalConfig;

  const handleConfirm = () => {
    const val = inputRef.current?.value?.trim() || '';
    actions.closeModal();
    if (onConfirm) onConfirm(val);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleConfirm();
    if (e.key === 'Escape') actions.closeModal();
  };

  return (
    <Dialog
      open={state.modalOpen}
      onClose={() => actions.closeModal()}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 6,
          bgcolor: 'surface.containerHigh',
          border: 1,
          borderColor: 'divider',
          boxShadow: 24,
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, fontSize: 17 }}>
          {title || 'Input'}
        </Typography>
        <IconButton size="small" onClick={() => actions.closeModal()} sx={{ color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pb: 1 }}>
        {desc && (
          <Typography
            variant="body2"
            sx={{ color: 'text.secondary', mb: 2 }}
            dangerouslySetInnerHTML={{ __html: desc }}
          />
        )}
        <TextField
          inputRef={inputRef}
          fullWidth
          size="small"
          placeholder={placeholder || ''}
          defaultValue={defaultValue || ''}
          onKeyDown={handleKeyDown}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2, fontFamily: 'monospace' } }}
        />
      </DialogContent>

      <DialogActions sx={{ p: 2.5, pt: 1 }}>
        <Button size="small" onClick={() => actions.closeModal()} color="inherit" sx={{ borderRadius: 9999 }}>
          Cancel
        </Button>
        <Button
          size="small"
          variant="contained"
          color={isDanger ? 'error' : 'primary'}
          onClick={handleConfirm}
          sx={{ borderRadius: 9999, px: 2.5 }}
        >
          {confirmText || 'Confirm'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
