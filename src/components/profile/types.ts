export type ProfileActionIcon = 'checklist' | 'scan' | 'nest';

export type ProfileActionCard = {
  title: string;
  description: string;
  buttonLabel: string;
  route: string;
  icon: ProfileActionIcon;
};
