/** Legal documents linked from the Information screen. A null url shows the entry greyed out, with no link. */
export const LEGAL_LINKS = [
  { key: 'privacyPolicy', url: null },
  { key: 'termsOfService', url: null },
] as const satisfies readonly { key: 'privacyPolicy' | 'termsOfService'; url: string | null }[];
