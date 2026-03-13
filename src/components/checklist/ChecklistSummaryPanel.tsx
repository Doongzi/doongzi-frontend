import { Download, Mail } from 'lucide-react';
import type {
  ActionNotice,
  ChecklistSummaryColors,
  ChecklistTabId,
} from './types';

type ChecklistSummaryPanelProps = {
  activeTab: ChecklistTabId;
  tabs: Array<{ id: ChecklistTabId; name: string }>;
  currentTabCompleted: number;
  currentTabItems: number;
  currentTabProgress: number;
  isAllCompleted: boolean;
  isExportingPDF: boolean;
  isSendingEmail: boolean;
  persistenceNotice?: string | null;
  actionNotice: ActionNotice | null;
  onExportPDF: () => void;
  onSendEmail: () => void;
  onTabChange: (tabId: ChecklistTabId) => void;
  colors: ChecklistSummaryColors;
};

const TITLE = '\uC804\uC6D4\uC138 \uACC4\uC57D \uCCB4\uD06C\uB9AC\uC2A4\uD2B8';
const EXPORTING_LABEL = '\uC0DD\uC131 \uC911...';
const SENDING_LABEL = '\uC804\uC1A1 \uC911...';
const MAIL_LABEL = '\uBA54\uC77C';
const PROGRESS_ALT = '\uC9C4\uD589 \uC911 \uC544\uC774\uCF58';
const NEST_ALT = '\uB465\uC9C0 \uC544\uC774\uCF58';
const COMPLETE_LABEL = '\uC644\uB8CC';
const COMPLETE_BANNER = '\uCD95\uD558\uD569\uB2C8\uB2E4. \uC544\uAE30\uC0C8\uAC00 \uB465\uC9C0\uC5D0 \uC548\uCC29\uD588\uC5B4\uC694.';

export default function ChecklistSummaryPanel({
  activeTab,
  tabs,
  currentTabCompleted,
  currentTabItems,
  currentTabProgress,
  isAllCompleted,
  isExportingPDF,
  isSendingEmail,
  persistenceNotice,
  actionNotice,
  onExportPDF,
  onSendEmail,
  onTabChange,
  colors,
}: ChecklistSummaryPanelProps) {
  return (
    <div
      style={{
        padding: '24px 28px',
        borderBottom: `1px solid ${colors.border}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}
      >
        <h3
          style={{
            fontSize: '16px',
            fontWeight: '600',
            color: '#2C2C2C',
          }}
        >
          {TITLE}
        </h3>
        <div
          style={{
            display: 'flex',
            gap: '8px',
          }}
        >
          <button
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              backgroundColor: '#FFFFFF',
              border: `1px solid ${colors.primary}`,
              borderRadius: '20px',
              color: colors.primary,
              fontSize: '13px',
              fontWeight: '600',
              cursor: isExportingPDF ? 'not-allowed' : 'pointer',
              opacity: isExportingPDF ? 0.7 : 1,
            }}
            onClick={onExportPDF}
            disabled={isExportingPDF}
          >
            {isExportingPDF ? (
              <>
                <div
                  style={{
                    width: '14px',
                    height: '14px',
                    border: `2px solid ${colors.primary}`,
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                  }}
                />
                {EXPORTING_LABEL}
              </>
            ) : (
              <>
                <Download size={14} />
                PDF
              </>
            )}
          </button>
          <button
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              backgroundColor: colors.primary,
              border: 'none',
              borderRadius: '20px',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: '600',
              cursor: isSendingEmail ? 'not-allowed' : 'pointer',
              opacity: isSendingEmail ? 0.7 : 1,
            }}
            onClick={onSendEmail}
            disabled={isSendingEmail}
          >
            {isSendingEmail ? (
              <>
                <div
                  style={{
                    width: '14px',
                    height: '14px',
                    border: '2px solid #FFFFFF',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                  }}
                />
                {SENDING_LABEL}
              </>
            ) : (
              <>
                <Mail size={14} />
                {MAIL_LABEL}
              </>
            )}
          </button>
        </div>
      </div>

      {persistenceNotice ? (
        <div
          style={{
            marginBottom: '12px',
            padding: '14px 16px',
            borderRadius: '12px',
            backgroundColor: 'rgba(120, 144, 156, 0.12)',
            color: '#5F6F7A',
            fontSize: '13px',
            lineHeight: '1.6',
          }}
        >
          {persistenceNotice}
        </div>
      ) : null}

      {actionNotice ? (
        <div
          style={{
            marginBottom: '20px',
            padding: '14px 16px',
            borderRadius: '12px',
            backgroundColor:
              actionNotice.kind === 'success'
                ? 'rgba(59, 122, 87, 0.08)'
                : actionNotice.kind === 'error'
                  ? 'rgba(140, 7, 7, 0.08)'
                  : 'rgba(120, 144, 156, 0.12)',
            color:
              actionNotice.kind === 'success'
                ? '#3B7A57'
                : actionNotice.kind === 'error'
                  ? '#8C0707'
                  : '#5F6F7A',
            fontSize: '13px',
            lineHeight: '1.6',
          }}
        >
          {actionNotice.message}
        </div>
      ) : null}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '8px',
          marginBottom: '20px',
        }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            style={{
              padding: '12px',
              backgroundColor: activeTab === tab.id ? colors.primary : '#FFFFFF',
              color: activeTab === tab.id ? '#FFFFFF' : '#666666',
              border: activeTab === tab.id ? 'none' : `1px solid ${colors.border}`,
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: activeTab === tab.id ? '700' : '500',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            {tab.name}
          </button>
        ))}
      </div>

      <div
        style={{
          position: 'relative',
          marginBottom: '32px',
          marginTop: '12px',
          marginLeft: '3%',
        }}
      >
        <div
          style={{
            height: '14px',
            backgroundColor: colors.bgSub,
            borderRadius: '16px',
            width: '85%',
            marginTop: '32px',
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              height: '100%',
              width: `${currentTabProgress}%`,
              backgroundColor: colors.primary,
              transition: 'width 0.3s ease',
              borderRadius: '16px',
            }}
          />
          {currentTabProgress < 100 ? (
            <img
              src="/baby.png"
              alt={PROGRESS_ALT}
              style={{
                position: 'absolute',
                left: `calc(${currentTabProgress}% - 25px)`,
                top: '50%',
                transform: 'translateY(-50%)',
                width: '52px',
                height: '52px',
                objectFit: 'contain',
                zIndex: 2,
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.15))',
                transition: 'left 0.3s ease',
              }}
            />
          ) : null}
          <img
            src={currentTabProgress >= 100 ? '/rest.png' : '/nest.png'}
            alt={NEST_ALT}
            style={{
              position: 'absolute',
              right: '-20px',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '58px',
              height: '58px',
              objectFit: 'contain',
              zIndex: 1,
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))',
            }}
          />
        </div>
        <div
          style={{
            position: 'absolute',
            right: '3%',
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: '15px',
            fontWeight: '700',
            color: colors.textSub,
          }}
        >
          {currentTabCompleted} / {currentTabItems} {COMPLETE_LABEL}
        </div>
      </div>

      {isAllCompleted ? (
        <div
          style={{
            textAlign: 'center',
            padding: '8px',
            backgroundColor: colors.whyBg,
            borderRadius: '8px',
            marginTop: '12px',
          }}
        >
          <span
            style={{
              fontSize: '14px',
              color: colors.textMain,
              fontWeight: '600',
            }}
          >
            {COMPLETE_BANNER}
          </span>
        </div>
      ) : null}
    </div>
  );
}
