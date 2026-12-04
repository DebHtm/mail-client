export type MailColor = 'purple' | 'orange' | 'teal' | 'blue';

export interface Space {
  readonly id: string;
  readonly name: string;
  readonly color: MailColor;
}

export interface CreateSpaceRequest {
  readonly name: string;
  readonly color: MailColor;
}

export const SPACE_COLORS: readonly { value: MailColor; label: string }[] = [
  { value: 'purple', label: 'Фиолетовый' },
  { value: 'orange', label: 'Оранжевый' },
  { value: 'teal', label: 'Бирюзовый' },
];
