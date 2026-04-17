interface AreaPickerModalProps {
  isOpen: boolean;
  candidates: string[];
  onSelect: (dong: string) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

const COLORS = {
  bgCard: '#FFFFFF',
  bgSub: '#F9F7F5',
  primary: '#A68263',
  primaryHover: '#8C6A4F',
  textMain: '#402211',
  textSub: '#857162',
  border: '#E6D8CC',
} as const;

export default function AreaPickerModal({
  isOpen,
  candidates,
  onSelect,
  onCancel,
  isSubmitting = false,
}: AreaPickerModalProps) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1100,
        padding: '20px',
      }}
      onClick={isSubmitting ? undefined : onCancel}
    >
      <div
        style={{
          backgroundColor: COLORS.bgCard,
          borderRadius: '16px',
          width: '100%',
          maxWidth: '380px',
          padding: '24px',
          boxShadow: '0 20px 48px rgba(0, 0, 0, 0.28)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          style={{
            margin: '0 0 8px',
            color: COLORS.textMain,
            fontSize: '17px',
            fontWeight: 800,
          }}
        >
          동을 선택해 주세요
        </h3>
        <p
          style={{
            margin: '0 0 16px',
            color: COLORS.textSub,
            fontSize: '13px',
            lineHeight: 1.6,
          }}
        >
          같은 호수를 가진 동이 여러 개 있어 전용면적을 특정할 수 없어요. 해당하는 동을 선택하면 전용면적을 계산합니다.
        </p>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginBottom: '20px',
            maxHeight: '240px',
            overflowY: 'auto',
          }}
        >
          {candidates.map((dong) => (
            <button
              key={dong}
              type="button"
              onClick={() => onSelect(dong)}
              disabled={isSubmitting}
              style={{
                minHeight: '44px',
                padding: '0 16px',
                borderRadius: '10px',
                border: `1px solid ${COLORS.border}`,
                backgroundColor: COLORS.bgSub,
                color: COLORS.textMain,
                fontSize: '14px',
                fontWeight: 700,
                textAlign: 'left',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                opacity: isSubmitting ? 0.6 : 1,
              }}
            >
              {dong}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            style={{
              minHeight: '40px',
              padding: '0 16px',
              borderRadius: '8px',
              border: `1px solid ${COLORS.border}`,
              backgroundColor: COLORS.bgCard,
              color: COLORS.textMain,
              fontSize: '13px',
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.6 : 1,
            }}
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}
