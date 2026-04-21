import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle, Info } from 'lucide-react';
import { WARM_THEME_COLORS } from '../../styles/theme';

export type FeedbackKind = 'success' | 'error' | 'info';
export type FeedbackSize = 'sm' | 'md' | 'lg';

interface InlineFeedbackProps {
  kind: FeedbackKind;
  message: ReactNode;
  size?: FeedbackSize;
  icon?: boolean;
  id?: string;
}

const SIZE_TOKENS: Record<FeedbackSize, {
  padding: string;
  fontSize: number;
  borderRadius: number;
  gap: number;
  iconSize: number;
}> = {
  sm: { padding: '8px 12px', fontSize: 12, borderRadius: 6, gap: 6, iconSize: 12 },
  md: { padding: '12px 14px', fontSize: 13, borderRadius: 8, gap: 8, iconSize: 14 },
  lg: { padding: '14px 16px', fontSize: 13, borderRadius: 12, gap: 10, iconSize: 16 },
};

const KIND_TOKENS: Record<FeedbackKind, {
  bg: string;
  color: string;
  Icon: typeof CheckCircle;
}> = {
  success: { bg: WARM_THEME_COLORS.successBg, color: WARM_THEME_COLORS.successText, Icon: CheckCircle },
  error: { bg: WARM_THEME_COLORS.errorBg, color: WARM_THEME_COLORS.errorText, Icon: AlertCircle },
  info: { bg: WARM_THEME_COLORS.infoBg, color: WARM_THEME_COLORS.info, Icon: Info },
};

export default function InlineFeedback({
  kind,
  message,
  size = 'md',
  icon = false,
  id,
}: InlineFeedbackProps) {
  const sizeToken = SIZE_TOKENS[size];
  const kindToken = KIND_TOKENS[kind];
  const Icon = kindToken.Icon;
  const isError = kind === 'error';

  return (
    <div
      id={id}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? undefined : 'polite'}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: `${sizeToken.gap}px`,
        padding: sizeToken.padding,
        borderRadius: `${sizeToken.borderRadius}px`,
        backgroundColor: kindToken.bg,
        color: kindToken.color,
        fontSize: `${sizeToken.fontSize}px`,
        lineHeight: 1.6,
        whiteSpace: 'pre-line',
        wordBreak: 'keep-all',
        margin: 0,
      }}
    >
      {icon ? (
        <Icon
          size={sizeToken.iconSize}
          style={{ flexShrink: 0, marginTop: '0.15em' }}
          aria-hidden
        />
      ) : null}
      <span>{message}</span>
    </div>
  );
}
