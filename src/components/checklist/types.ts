export type ChecklistTabId = 'before' | 'during' | 'after';
export type ChecklistPersistenceMode = 'server' | 'local-fallback';
export type DocumentActionMode = 'analysis' | 'issuance';

export type ActionNotice = {
  kind: 'success' | 'error' | 'info';
  message: string;
};

export type ChecklistActionId =
  | 'insurance'
  | 'risk'
  | 'registryIssue'
  | 'registryAnalysis'
  | 'registry'
  | 'building'
  | 'contractUpload'
  | 'contractAnalyze';

export type ChecklistActionButton = {
  label: string;
  url?: string;
  type?: 'primary' | 'secondary' | 'modal';
  actionId?: ChecklistActionId;
};

export type ChecklistSubItem = {
  id: string;
  title: string;
  whatIsIt?: string;
  whyDoIt?: string;
  additionalNote?: string;
  completed: boolean;
  isLocked?: boolean;
  lockedMessage?: string;
  buttons?: ChecklistActionButton[];
};

export type ChecklistItem = {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  helpKeyword?: string;
  whatIsIt?: string;
  whyDoIt?: string;
  additionalNote?: string;
  subItems?: ChecklistSubItem[];
  buttons?: ChecklistActionButton[];
  isGroup?: boolean;
  isLocked?: boolean;
  lockedMessage?: string;
};

export type ChecklistTab = {
  id: ChecklistTabId;
  name: string;
  items: ChecklistItem[];
};

export type ChecklistColors = {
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

export type ChecklistSummaryColors = {
  bgSub: string;
  border: string;
  primary: string;
  textMain: string;
  textSub: string;
  whyBg: string;
};
