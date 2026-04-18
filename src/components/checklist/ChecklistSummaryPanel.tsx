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
  actionNotice: ActionNotice | null;
  onTabChange: (tabId: ChecklistTabId) => void;
  colors: ChecklistSummaryColors;
};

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
  actionNotice,
  onTabChange,
  colors,
}: ChecklistSummaryPanelProps) {
  return (
    <div>
      {/* sticky: 탭 + 프로그레스바 */}
      <div
        style={{
          position: 'sticky',
          top: '82px',
          zIndex: 20,
          backgroundColor: '#FFFFFF',
          padding: '16px 20px',
          borderBottom: `1px solid ${colors.border}`,
          boxShadow: '0 4px 12px rgba(64,34,17,0.06)',
          borderRadius: '16px 16px 0 0',
        }}
      >
        {/* 탭 */}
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

        {/* 프로그레스바 */}
        <div
          style={{
            position: 'relative',
            marginLeft: '3%',
            marginBottom: '12px',
          }}
        >
          <div
            style={{
              height: '14px',
              backgroundColor: colors.bgSub,
              borderRadius: '16px',
              width: '85%',
              marginTop: '28px',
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
      </div>

      {/* 비sticky: 알림 + 완료 배너 */}
      {(actionNotice || isAllCompleted) && (
        <div style={{ padding: '16px 20px 0' }}>
          {actionNotice && (
            <div
              style={{
                marginBottom: '12px',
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
          )}
          {isAllCompleted && (
            <div
              style={{
                textAlign: 'center',
                padding: '8px',
                backgroundColor: colors.whyBg,
                borderRadius: '8px',
              }}
            >
              <span style={{ fontSize: '14px', color: colors.textMain, fontWeight: '600' }}>
                {COMPLETE_BANNER}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
