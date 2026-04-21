import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { WARM_THEME_COLORS, WARM_THEME_RADII } from '../../styles/theme';

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  confirmVariant?: 'primary' | 'danger';
  isConfirming?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel = '취소',
  confirmVariant = 'primary',
  isConfirming = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const confirmBg = confirmVariant === 'danger' ? COLORS.error : COLORS.primary;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: COLORS.overlay,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1100,
        padding: '20px',
      }}
    >
      <div
        style={{
          position: 'relative',
          backgroundColor: COLORS.card,
          borderRadius: '20px',
          width: '100%',
          maxWidth: '380px',
          padding: '28px 24px 20px',
          boxShadow: '0 20px 48px rgba(0, 0, 0, 0.28)',
        }}
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="닫기"
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '32px',
            height: '32px',
            border: 'none',
            borderRadius: RADII.md,
            backgroundColor: 'transparent',
            color: COLORS.textSub,
            cursor: 'pointer',
          }}
        >
          <X size={18} />
        </button>
        <h3
          style={{
            margin: '0 0 10px',
            color: COLORS.textMain,
            fontSize: '17px',
            fontWeight: 800,
          }}
        >
          {title}
        </h3>
        <div
          style={{
            margin: '0 0 20px',
            color: COLORS.textSub,
            fontSize: '13px',
            lineHeight: 1.6,
          }}
        >
          {message}
        </div>
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onCancel}
            disabled={isConfirming}
            style={{
              minHeight: '40px',
              padding: '0 16px',
              borderRadius: RADII.md,
              border: `1px solid ${COLORS.border}`,
              backgroundColor: COLORS.card,
              color: COLORS.textMain,
              fontSize: '13px',
              fontWeight: 700,
              cursor: isConfirming ? 'not-allowed' : 'pointer',
            }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isConfirming}
            style={{
              minHeight: '40px',
              padding: '0 16px',
              borderRadius: RADII.md,
              border: 'none',
              backgroundColor: confirmBg,
              color: COLORS.white,
              fontSize: '13px',
              fontWeight: 700,
              cursor: isConfirming ? 'not-allowed' : 'pointer',
              opacity: isConfirming ? 0.7 : 1,
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
