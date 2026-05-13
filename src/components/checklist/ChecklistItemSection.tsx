import { ChevronDown, ChevronUp, ExternalLink, Lock } from 'lucide-react';
import InlineFeedback from '../common/InlineFeedback';
import type { ActionNotice, ChecklistActionButton, ChecklistColors, ChecklistItem, ChecklistSubItem } from './types';

type ChecklistItemSectionProps = {
  item: ChecklistItem;
  isExpanded: boolean;
  expandedItems: Set<string>;
  groupCompleted: boolean;
  actionNotice: ActionNotice | null;
  onToggleExpand: (id: string) => void;
  onToggleItem: (id: string) => void;
  onToggleSubItem: (parentId: string, subItemId: string) => void;
  onActionButtonClick: (
    button: ChecklistActionButton,
    sourceStatusId: string,
    sourceItemKey?: string,
  ) => void;
  colors: ChecklistColors;
};

const WHAT_IS_IT_LABEL = '이게 뭐예요?';
const WHY_LABEL = '왜 해야 하나요?';
const NOTE_LABEL = '참고';

export default function ChecklistItemSection({
  item,
  isExpanded,
  expandedItems,
  groupCompleted,
  actionNotice,
  onToggleExpand,
  onToggleItem,
  onToggleSubItem,
  onActionButtonClick,
  colors,
}: ChecklistItemSectionProps) {
  const renderActionButtons = (
    buttons: ChecklistActionButton[],
    paddingH: string,
    sourceStatusId: string,
    sourceItemKey?: string,
  ) => {
    const primaryButtons = buttons.filter((b) => b.type === 'primary');
    const secondaryButtons = buttons.filter((b) => b.type !== 'primary');

    return (
      <div style={{ padding: `0 ${paddingH} 20px` }}>
        {secondaryButtons.length > 0 ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: primaryButtons.length > 0 ? '10px' : '0',
              paddingLeft: '30px',
            }}
          >
            {secondaryButtons.map((button, index) => (
              <a
                key={`secondary-${index}`}
                href={button.url ?? '#'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={button.url ? undefined : (e) => { e.preventDefault(); onActionButtonClick(button, sourceStatusId, sourceItemKey); }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '13px',
                  color: colors.primary,
                  textDecoration: 'underline',
                  textUnderlineOffset: '2px',
                  cursor: 'pointer',
                }}
              >
                <ExternalLink size={12} />
                {button.label}
              </a>
            ))}
          </div>
        ) : null}

        {primaryButtons.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {primaryButtons.map((button, index) => (
              <button
                key={`primary-${index}`}
                onClick={() => onActionButtonClick(button, sourceStatusId, sourceItemKey)}
                style={{
                  flex: '1 1 auto',
                  padding: '12px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: colors.accent,
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                {button.label}
              </button>
            ))}
          </div>
        ) : null}
        {actionNotice?.sourceItemId === sourceStatusId ? (
          <div style={{ marginTop: '10px' }}>
            <InlineFeedback kind={actionNotice.kind} message={actionNotice.message} size="md" />
          </div>
        ) : null}
      </div>
    );
  };

  const renderInfoBlock = ({
    title,
    body,
  }: {
    title: string;
    body?: string;
  }) => {
    if (!body) {
      return null;
    }

    const isWhat = title === WHAT_IS_IT_LABEL;
    const borderColor = isWhat ? '#A68263' : '#C4A882';

    return (
      <div
        style={{
          borderLeft: `3px solid ${borderColor}`,
          backgroundColor: '#FAFAF8',
          borderRadius: '0 8px 8px 0',
          padding: '16px 24px',
          marginTop: '14px',
          marginBottom: '12px',
        }}
      >
        <p
          style={{
            fontSize: '11px',
            fontWeight: '700',
            color: borderColor,
            margin: '0 0 5px 0',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
          }}
        >
          {title}
        </p>
        <p
          style={{
            fontSize: '13px',
            color: '#666666',
            lineHeight: '1.7',
            margin: 0,
          }}
        >
          {body}
        </p>
      </div>
    );
  };

  const renderSubItem = (subItem: ChecklistSubItem) => {
    const subItemExpanded = expandedItems.has(subItem.id);
    const isLocked = subItem.isLocked ?? false;

    return (
      <div
        key={subItem.id}
        style={{
          marginBottom: '10px',
          borderRadius: '10px',
          overflow: 'hidden',
          backgroundColor: isLocked ? '#EDE5DC' : subItem.completed ? '#EFEFEF' : 'transparent',
          border: `1px solid ${isLocked ? '#C4B5A8' : subItem.completed ? '#DEDEDE' : '#C8B8AC'}`,
          marginLeft: '8px',
          marginRight: '8px',
          opacity: isLocked ? 0.85 : 1,
        }}
      >
        <div
          style={{
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            cursor: isLocked ? 'default' : 'pointer',
          }}
          onClick={isLocked ? undefined : () => onToggleExpand(subItem.id)}
        >
          {/* 좌측: 체크박스 or 잠금 아이콘 */}
          {isLocked ? (
            <Lock size={16} style={{ flexShrink: 0, color: '#7A6355' }} />
          ) : (
            <input
              type="checkbox"
              checked={subItem.completed}
              onChange={() => onToggleSubItem(item.id, subItem.id)}
              onClick={(event) => event.stopPropagation()}
              style={{
                width: '20px',
                height: '20px',
                cursor: 'pointer',
                accentColor: colors.primary,
                flexShrink: 0,
              }}
            />
          )}

          {/* 중앙: 제목 */}
          <div style={{ flex: 1 }}>
            <h5
              style={{
                fontSize: '15px',
                fontWeight: '700',
                color: isLocked ? '#7A6355' : subItem.completed ? '#AAAAAA' : colors.textMain,
                margin: 0,
              }}
            >
              {isLocked || subItem.completed ? subItem.title : (
                <span style={{ position: 'relative', display: 'inline-block', paddingLeft: '3px', paddingRight: '6px' }}>
                  <span style={{
                    position: 'absolute',
                    bottom: '-10%',
                    left: 0,
                    right: 0,
                    height: '67%',
                    backgroundColor: 'rgba(196,168,130,0.35)',
                    zIndex: 0,
                  }} />
                  <span style={{ position: 'relative', zIndex: 1 }}>{subItem.title}</span>
                </span>
              )}
            </h5>
            {isLocked && subItem.lockedMessage ? (
              <p style={{ fontSize: '12px', color: '#8A6F5E', margin: '4px 0 0 0' }}>
                {subItem.lockedMessage}
              </p>
            ) : null}
          </div>

          {/* 우측: 설명 토글 */}
          {!isLocked ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', color: '#C0AFA2', fontSize: '11px', flexShrink: 0, letterSpacing: '-0.01em' }}>
              {subItemExpanded ? '닫기' : '설명보기'}
              {subItemExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </span>
          ) : null}
        </div>

        {subItemExpanded ? (
          <div
            style={{
              padding: '0 20px 20px',
              borderTop: `1px solid ${colors.border}`,
            }}
          >
            {renderInfoBlock({
              title: WHAT_IS_IT_LABEL,
              body: subItem.whatIsIt,
            })}

            {renderInfoBlock({
              title: WHY_LABEL,
              body: subItem.whyDoIt,
            })}

            {subItem.additionalNote ? (
              <div
                style={{
                  backgroundColor: colors.noteBg,
                  borderRadius: '8px',
                  padding: '12px',
                  marginBottom: '12px',
                  borderLeft: `3px solid ${colors.noteBorder}`,
                }}
              >
                <p
                  style={{
                    fontSize: '12px',
                    color: colors.textMain,
                    lineHeight: '1.5',
                    margin: 0,
                    fontWeight: '500',
                  }}
                >
                  {NOTE_LABEL} {subItem.additionalNote}
                </p>
              </div>
            ) : null}

            {subItem.completed && subItem.buttons && subItem.buttons.length > 0
              ? renderActionButtons(subItem.buttons, '0px', subItem.id, subItem.itemKey)
              : null}
          </div>
        ) : null}

        {!isLocked && !subItem.completed && subItem.buttons && subItem.buttons.length > 0
          ? renderActionButtons(subItem.buttons, '18px', subItem.id, subItem.itemKey)
          : null}
      </div>
    );
  };

  if (item.isGroup && item.subItems) {
    const isGroupLocked = item.isLocked ?? false;

    return (
      <div
        style={{
          marginBottom: '24px',
          backgroundColor: isGroupLocked ? '#F3EEE9' : '#FFFFFF',
          borderRadius: '12px',
          border: `1px solid ${isGroupLocked ? '#C4B5A8' : colors.border}`,
          paddingLeft: '14px',
          paddingRight: '14px',
          boxShadow: isGroupLocked ? 'none' : '0 2px 12px rgba(64,34,17,0.07)',
          opacity: isGroupLocked ? 0.7 : 1,
        }}
      >
        <div
          style={{
            padding: '16px 8px',
            borderRadius: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            {isGroupLocked ? (
              <Lock size={16} style={{ flexShrink: 0, color: '#7A6355' }} />
            ) : null}

            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h4
                style={{
                  fontSize: '15px',
                  fontWeight: '700',
                  color: isGroupLocked ? '#7A6355' : groupCompleted ? '#AAAAAA' : colors.primary,
                  margin: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                {item.title}
              </h4>
              <span style={{
                flex: 1,
                height: '2px',
                backgroundColor: isGroupLocked ? '#C4B5A8' : groupCompleted ? '#DEDEDE' : colors.border,
              }} />
              {isGroupLocked && item.lockedMessage ? (
                <p style={{ fontSize: '12px', color: '#8A6F5E', margin: '4px 0 0 0' }}>
                  {item.lockedMessage}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {isExpanded ? (
          <div style={{ padding: '0 4px 14px' }}>
            {item.subItems.map(renderSubItem)}
          </div>
        ) : null}

        {!isGroupLocked && !groupCompleted && item.buttons && item.buttons.length > 0
          ? renderActionButtons(item.buttons, '10px', item.id, item.itemKey)
          : null}
      </div>
    );
  }

  const isItemLocked = item.isLocked ?? false;

  return (
    <div
      style={{
        marginBottom: '16px',
        borderRadius: '12px',
        overflow: 'hidden',
        backgroundColor: isItemLocked ? '#EDE5DC' : item.completed ? '#EFEFEF' : '#FFFFFF',
        border: `1px solid ${isItemLocked ? '#C4B5A8' : item.completed ? '#DEDEDE' : colors.border}`,
        boxShadow: isItemLocked || item.completed ? 'none' : '0 2px 10px rgba(64,34,17,0.07)',
        opacity: isItemLocked ? 0.85 : 1,
      }}
    >
      <div
        style={{
          padding: '16px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          cursor: isItemLocked ? 'default' : 'pointer',
        }}
        onClick={isItemLocked ? undefined : () => onToggleExpand(item.id)}
      >
        {/* 좌측: 체크박스 or 잠금 아이콘 */}
        {isItemLocked ? (
          <Lock size={18} style={{ flexShrink: 0, color: '#7A6355' }} />
        ) : (
          <input
            type="checkbox"
            checked={item.completed || false}
            onChange={() => onToggleItem(item.id)}
            onClick={(event) => event.stopPropagation()}
            style={{
              width: '20px',
              height: '20px',
              cursor: 'pointer',
              accentColor: colors.primary,
              flexShrink: 0,
            }}
          />
        )}

        {/* 중앙: 제목 */}
        <div
          style={{ flex: 1 }}
        >
          <h4
            style={{
              fontSize: '15px',
              fontWeight: '700',
              color: isItemLocked ? '#7A6355' : item.completed ? '#AAAAAA' : colors.textMain,
              margin: 0,
            }}
          >
            {isItemLocked || item.completed ? item.title : (
              <span style={{ position: 'relative', display: 'inline-block', paddingLeft: '3px', paddingRight: '6px' }}>
                <span style={{
                  position: 'absolute',
                  bottom: '-10%',
                  left: 0,
                  right: 0,
                  height: '67%',
                  backgroundColor: 'rgba(196,168,130,0.35)',
                  zIndex: 0,
                }} />
                <span style={{ position: 'relative', zIndex: 1 }}>{item.title}</span>
              </span>
            )}
          </h4>
          {isItemLocked && item.lockedMessage ? (
            <p style={{ fontSize: '12px', color: '#8A6F5E', margin: '4px 0 0 0' }}>
              {item.lockedMessage}
            </p>
          ) : null}
        </div>

        {/* 우측: 설명 토글 */}
        {!isItemLocked ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', color: '#C0AFA2', fontSize: '11px', flexShrink: 0, letterSpacing: '-0.01em' }}>
            {isExpanded ? '닫기' : '설명보기'}
            {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </span>
        ) : null}
      </div>

      {!isItemLocked && isExpanded ? (
        <div
          style={{
            padding: '0 18px 18px',
            borderTop: `1px solid ${colors.border}`,
          }}
        >
          {renderInfoBlock({
            title: WHAT_IS_IT_LABEL,
            body: item.whatIsIt,
          })}

          {renderInfoBlock({
            title: WHY_LABEL,
            body: item.whyDoIt,
          })}

          {item.completed && item.buttons && item.buttons.length > 0
            ? renderActionButtons(item.buttons, '0px', item.id, item.itemKey)
            : null}
        </div>
      ) : null}

      {!isItemLocked && !item.completed && item.buttons && item.buttons.length > 0
        ? renderActionButtons(item.buttons, '14px', item.id, item.itemKey)
        : null}
    </div>
  );
}
