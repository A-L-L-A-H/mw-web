export const themes = {
  light: {
    name: 'Light (Default)',
    background: 'var(--mw-paper, #FDF8F0)',
    text: 'var(--mw-ink, #1A1A1A)',
    accent: 'var(--mw-vermilion, var(--mw-destructive, #C41E3A))',
  },
  dark: {
    name: 'Dark',
    background: 'var(--mw-dark-paper, #0D0D0D)',
    text: 'var(--mw-dark-ink, #F5F0E8)',
    accent: 'var(--mw-vermilion-light, #EA5F72)',
  },
  sepia: {
    name: 'Sepia (Reading Mode)',
    background: 'var(--mw-paper, #FDF8F0)',
    text: 'var(--mw-sepia-ink, #2D261F)',
    accent: 'var(--mw-vermilion-deep, #A02838)',
  },
} as const;
