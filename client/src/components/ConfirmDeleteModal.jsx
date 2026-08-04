import React from 'react';
import { Trash2 } from 'lucide-react';
import Modal from './ui/Modal';
import Button from './ui/Button';

const ConfirmDeleteModal = ({
  open,
  title = 'Confirm delete',
  message,
  confirmLabel = 'Delete',
  busyLabel,
  busy = false,
  disabled = false,
  icon: Icon = Trash2,
  onCancel,
  onConfirm,
  children,
}) => (
  <Modal
    open={open}
    onClose={onCancel}
    title={title}
    description={message}
    size="sm"
    footer={
      <>
        <Button variant="secondary" className="w-full sm:w-auto" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant="danger" className="w-full sm:w-auto" onClick={onConfirm} disabled={busy || disabled} loading={busy}>
          {Icon ? <Icon className="h-4 w-4" /> : null}
          {busy ? busyLabel || `${confirmLabel}...` : confirmLabel}
        </Button>
      </>
    }
  >
    {children}
  </Modal>
);

export default ConfirmDeleteModal;
