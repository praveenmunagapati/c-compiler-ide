import { useEffect, useRef } from 'react';
import { useIDE } from '../hooks/useIDEStore';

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
    <div className="modal-overlay" onClick={() => actions.closeModal()}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title || 'Input'}</h3>
          <button className="modal-close-btn" onClick={() => actions.closeModal()}>&times;</button>
        </div>
        <div className="modal-body">
          {desc && <p dangerouslySetInnerHTML={{ __html: desc }}></p>}
          <input
            ref={inputRef}
            type="text"
            className="modal-input"
            placeholder={placeholder || ''}
            defaultValue={defaultValue || ''}
            onKeyDown={handleKeyDown}
            spellCheck="false"
            autoComplete="off"
          />
        </div>
        <div className="modal-footer">
          <button className="modal-btn" onClick={() => actions.closeModal()}>Cancel</button>
          <button
            className={`modal-btn ${isDanger ? 'modal-btn-danger' : 'modal-btn-primary'}`}
            onClick={handleConfirm}
          >
            {confirmText || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
