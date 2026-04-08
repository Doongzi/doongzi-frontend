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

const TITLE = '전월세 계약 체크리스트';
const EXPORTING_LABEL = '생성 중...';
const SENDING_LABEL = '전송 중...';
const MAIL_LABEL = '메일';
const PROGRESS_ALT = '진행 중 아이콘';
const NEST_ALT = '둥지 아이콘';
const COMPLETE_LABEL = '완료';
const COMPLETE_BANNER = '축하합니다. 아기새가 둥지에 안착했어요.';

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
    <div>
      {/* 비sticky 영역: 타이틀 + PDF/메일 버튼 */}
      <div
        style={{
          borderRadius: '16px 16px 0 0',
          padding: '20px 28px 16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '14px',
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

      </div>

      {/* sticky 영역: 탭만 */}
      <div
        style={{
          position: 'sticky',
          top: '82px',
          zIndex: 20,
          backgroundColor: '#FFFFFF',
          padding: '0 28px 16px',
          borderBottom: `1px solid ${colors.border}`,
          boxShadow: '0 4px 12px rgba(64,34,17,0.06)',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '8px',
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
      </div>

      {/* 비sticky 영역: 알림 + 진행률 */}
      <div style={{ padding: '20px 28px 0' }}>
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
    </div>
  );
}
