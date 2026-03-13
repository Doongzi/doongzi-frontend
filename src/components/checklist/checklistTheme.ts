import type { CSSProperties } from 'react';
import { COLORS } from './checklistContent';
import type { ChecklistColors, ChecklistSummaryColors } from './types';

export const CHECKLIST_PAGE_SHELL_STYLE: CSSProperties = {
  minHeight: '100vh',
  backgroundColor: COLORS.bgMain,
  paddingBottom: '80px',
};

export const CHECKLIST_CONTENT_WRAPPER_STYLE: CSSProperties = {
  maxWidth: '1000px',
  margin: '-30px auto 60px',
  padding: '0 20px',
  position: 'relative',
  zIndex: 10,
};

export const CHECKLIST_CARD_SHELL_STYLE: CSSProperties = {
  backgroundColor: '#FFFFFF',
  borderRadius: '16px',
  boxShadow: '0 8px 32px rgba(166, 130, 99, 0.1)',
  overflow: 'hidden',
};

export const CHECKLIST_ITEM_LIST_STYLE: CSSProperties = {
  padding: '20px 28px 28px',
};

export const CHECKLIST_SUMMARY_COLORS: ChecklistSummaryColors = {
  bgSub: COLORS.bgSub,
  border: COLORS.border,
  primary: COLORS.primary,
  textMain: COLORS.textMain,
  textSub: COLORS.textSub,
  whyBg: COLORS.whyBg,
};

export const CHECKLIST_ITEM_COLORS: ChecklistColors = {
  bgCard: COLORS.bgCard,
  bgSub: COLORS.bgSub,
  primary: COLORS.primary,
  accent: COLORS.accent,
  textMain: COLORS.textMain,
  textSub: COLORS.textSub,
  border: COLORS.border,
  iconBg: COLORS.iconBg,
  infoBg: COLORS.infoBg,
  infoIcon: COLORS.infoIcon,
  whyBg: COLORS.whyBg,
  whyIcon: COLORS.whyIcon,
  noteBg: COLORS.noteBg,
  noteBorder: COLORS.noteBorder,
};
