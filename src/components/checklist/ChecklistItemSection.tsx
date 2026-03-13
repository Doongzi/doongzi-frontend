import type { ReactNode } from 'react';
import { ChevronDown, ChevronUp, HelpCircle, Lightbulb } from 'lucide-react';

type ChecklistActionButton = {
  label: string;
  url?: string;
  type?: 'primary' | 'secondary' | 'modal';
};

type ChecklistSubItem = {
  id: string;
  title: string;
  whatIsIt?: string;
  whyDoIt?: string;
  additionalNote?: string;
  completed: boolean;
};

type ChecklistItem = {
  id: string;
  title: string;
  completed: boolean;
  whatIsIt?: string;
  whyDoIt?: string;
  subItems?: ChecklistSubItem[];
  buttons?: ChecklistActionButton[];
  isGroup?: boolean;
};

type ChecklistColors = {
  bgCard: string;
  bgSub: string;
  primary: string;
  accent: string;
  textMain: string;
  textSub: string;
  border: string;
  iconBg: string;
  infoBg: string;
  infoIcon: string;
  whyBg: string;
  whyIcon: string;
  noteBg: string;
  noteBorder: string;
};

type ChecklistItemSectionProps = {
  item: ChecklistItem;
  isExpanded: boolean;
  expandedItems: Set<string>;
  groupCompleted: boolean;
  getItemIcon: (title: string) => ReactNode;
  onToggleExpand: (id: string) => void;
  onToggleItem: (id: string) => void;
  onToggleSubItem: (parentId: string, subItemId: string) => void;
  onActionButtonClick: (button: ChecklistActionButton) => void;
  colors: ChecklistColors;
};

const WHAT_IS_IT_LABEL = '\uC774\uAC8C \uBB50\uC608\uC694?';
const WHY_LABEL = '\uC65C \uD574\uC57C \uD558\uB098\uC694?';
const NOTE_LABEL = '\uCC38\uACE0';

export default function ChecklistItemSection({
  item,
  isExpanded,
  expandedItems,
  groupCompleted,
  getItemIcon,
  onToggleExpand,
  onToggleItem,
  onToggleSubItem,
  onActionButtonClick,
  colors,
}: ChecklistItemSectionProps) {
  const renderActionButtons = (buttons: ChecklistActionButton[], grouped: boolean) => (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '10px',
        marginTop: grouped ? '12px' : undefined,
        marginLeft: grouped ? '4px' : undefined,
        marginBottom: '12px',
      }}
    >
      {buttons.map((button, index) => (
        <button
          key={`${button.label}-${index}`}
          onClick={() => onActionButtonClick(button)}
          style={{
            flex: '1 1 auto',
            minWidth: '140px',
            padding: '12px 20px',
            borderRadius: '8px',
            border: button.type === 'primary' ? 'none' : `1px solid ${colors.accent}`,
            backgroundColor: button.type === 'primary' ? colors.accent : '#FFFFFF',
            color: button.type === 'primary' ? '#FFFFFF' : colors.accent,
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          {button.label}
        </button>
      ))}
    </div>
  );

  const renderInfoBlock = ({
    title,
    body,
    backgroundColor,
    iconColor,
    compact,
  }: {
    title: string;
    body?: string;
    backgroundColor: string;
    iconColor: string;
    compact?: boolean;
  }) => {
    if (!body) {
      return null;
    }

    const Icon = title === WHAT_IS_IT_LABEL ? HelpCircle : Lightbulb;

    return (
      <div
        style={{
          backgroundColor,
          borderRadius: '8px',
          padding: compact ? '14px' : '16px',
          marginTop: compact ? '14px' : '16px',
          marginBottom: compact ? '10px' : '12px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
          }}
        >
          <div
            style={{
              width: compact ? '22px' : '24px',
              height: compact ? '22px' : '24px',
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              color: iconColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: compact ? '11px' : '12px',
              fontWeight: '700',
              flexShrink: 0,
              border: `1px solid ${iconColor}`,
            }}
          >
            <Icon size={14} strokeWidth={3} />
          </div>
          <div style={{ flex: 1 }}>
            {compact ? (
              <h6
                style={{
                  fontSize: '12px',
                  fontWeight: '700',
                  color: colors.textMain,
                  margin: '0 0 6px 0',
                }}
              >
                {title}
              </h6>
            ) : (
              <h5
                style={{
                  fontSize: '13px',
                  fontWeight: '700',
                  color: colors.textMain,
                  margin: '0 0 8px 0',
                }}
              >
                {title}
              </h5>
            )}
            <p
              style={{
                fontSize: compact ? '12px' : '13px',
                color: '#555555',
                lineHeight: '1.6',
                margin: 0,
              }}
            >
              {body}
            </p>
          </div>
        </div>
      </div>
    );
  };

  const renderSubItem = (subItem: ChecklistSubItem) => {
    const subItemExpanded = expandedItems.has(subItem.id);

    return (
      <div
        key={subItem.id}
        style={{
          marginBottom: '8px',
          marginLeft: '4px',
          border: `1px solid ${colors.border}`,
          borderRadius: '12px',
          overflow: 'hidden',
          backgroundColor: subItem.completed ? colors.bgSub : colors.bgCard,
        }}
      >
        <div
          style={{
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            onClick={(event) => {
              event.stopPropagation();
              onToggleSubItem(item.id, subItem.id);
            }}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: subItem.completed ? colors.primary : colors.iconBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              cursor: 'pointer',
              color: subItem.completed ? '#FFFFFF' : colors.textSub,
              transition: 'background-color 0.2s',
            }}
          >
            {getItemIcon(subItem.title)}
          </div>

          <div
            onClick={() => onToggleExpand(subItem.id)}
            style={{
              flex: 1,
              cursor: 'pointer',
            }}
          >
            <h5
              style={{
                fontSize: '14px',
                fontWeight: '600',
                color: subItem.completed ? '#999999' : colors.textMain,
                textDecoration: subItem.completed ? 'line-through' : 'none',
                margin: 0,
              }}
            >
              {subItem.title}
            </h5>
          </div>

          <div
            onClick={() => onToggleExpand(subItem.id)}
            style={{
              color: '#999999',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {subItemExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </div>

          <input
            type="checkbox"
            checked={subItem.completed}
            onChange={(event) => {
              event.stopPropagation();
              onToggleSubItem(item.id, subItem.id);
            }}
            style={{
              width: '18px',
              height: '18px',
              cursor: 'pointer',
              accentColor: colors.primary,
              flexShrink: 0,
            }}
          />
        </div>

        {subItemExpanded ? (
          <div
            style={{
              padding: '0 18px 16px',
              borderTop: `1px solid ${colors.border}`,
            }}
          >
            {renderInfoBlock({
              title: WHAT_IS_IT_LABEL,
              body: subItem.whatIsIt,
              backgroundColor: colors.infoBg,
              iconColor: colors.infoIcon,
              compact: true,
            })}

            {renderInfoBlock({
              title: WHY_LABEL,
              body: subItem.whyDoIt,
              backgroundColor: colors.whyBg,
              iconColor: colors.whyIcon,
              compact: true,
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
          </div>
        ) : null}
      </div>
    );
  };

  if (item.isGroup && item.subItems) {
    return (
      <div
        style={{
          marginBottom: '16px',
          borderLeft: `4px solid ${colors.primary}`,
          borderTop: `1px solid ${colors.border}`,
          borderRight: `1px solid ${colors.border}`,
          borderBottom: `1px solid ${colors.border}`,
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          paddingLeft: '16px',
          paddingRight: '16px',
          marginRight: '2px',
        }}
      >
        <div
          style={{
            padding: '16px 4px 16px 4px',
            borderRadius: '12px',
            marginBottom: isExpanded ? '12px' : '0',
            cursor: 'pointer',
          }}
          onClick={() => onToggleExpand(item.id)}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: groupCompleted ? colors.primary : '#DBCBBF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                color: '#FFFFFF',
              }}
            >
              {getItemIcon(item.title)}
            </div>

            <div style={{ flex: 1 }}>
              <h4
                style={{
                  fontSize: '15px',
                  fontWeight: '700',
                  color: groupCompleted ? '#999999' : colors.textMain,
                  textDecoration: groupCompleted ? 'line-through' : 'none',
                  margin: 0,
                }}
              >
                {item.title}
              </h4>
            </div>

            <div style={{ color: colors.textSub }}>
              {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </div>
          </div>
        </div>

        {isExpanded ? (
          <>
            {item.subItems.map(renderSubItem)}
            {item.buttons && item.buttons.length > 0 ? renderActionButtons(item.buttons, true) : null}
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div
      style={{
        marginBottom: '12px',
        border: `1px solid ${colors.border}`,
        borderRadius: '12px',
        overflow: 'hidden',
        backgroundColor: item.completed ? colors.bgSub : '#FFFFFF',
      }}
    >
      <div
        style={{
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          cursor: 'pointer',
        }}
        onClick={() => onToggleExpand(item.id)}
      >
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            backgroundColor: item.completed ? colors.primary : colors.iconBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            color: item.completed ? '#FFFFFF' : colors.textSub,
          }}
        >
          {getItemIcon(item.title)}
        </div>

        <div style={{ flex: 1 }}>
          <h4
            style={{
              fontSize: '15px',
              fontWeight: '600',
              color: item.completed ? '#999999' : colors.textMain,
              textDecoration: item.completed ? 'line-through' : 'none',
              margin: 0,
            }}
          >
            {item.title}
          </h4>
        </div>

        <div style={{ color: '#999999' }}>
          {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </div>

        <input
          type="checkbox"
          checked={item.completed || false}
          onChange={(event) => {
            event.stopPropagation();
            onToggleItem(item.id);
          }}
          style={{
            width: '20px',
            height: '20px',
            cursor: 'pointer',
            accentColor: colors.primary,
            flexShrink: 0,
          }}
        />
      </div>

      {isExpanded ? (
        <div
          style={{
            padding: '0 20px 20px',
            borderTop: `1px solid ${colors.border}`,
          }}
        >
          {renderInfoBlock({
            title: WHAT_IS_IT_LABEL,
            body: item.whatIsIt,
            backgroundColor: colors.infoBg,
            iconColor: colors.infoIcon,
          })}

          {renderInfoBlock({
            title: WHY_LABEL,
            body: item.whyDoIt,
            backgroundColor: colors.whyBg,
            iconColor: colors.whyIcon,
          })}

          {item.buttons && item.buttons.length > 0 ? renderActionButtons(item.buttons, false) : null}
        </div>
      ) : null}
    </div>
  );
}
