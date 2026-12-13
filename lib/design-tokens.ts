/**
 * Commun.dev Design System Tokens
 * Defines the shared visual language for the developer social platform.
 */

export const tokens = {
  brand: {
    name: 'Commun',
    tagline: 'Build. Share. Learn. Together.',
    mission:
      'Give developers a place to share technical knowledge, find collaborators, and grow through the work they do together.',
    supportText:
      'Commun.dev is a developer community for publishing, learning, discovering projects, and collaborating.',
  },
  colors: {
    // Warm printed palette. Mirrors app/globals.css so design decisions have
    // one documented source even outside Tailwind.
    light: {
      background: 'hsl(36, 27%, 90%)', // #EDE7DE
      foreground: 'hsl(357, 21%, 18%)', // #372425
      surface: 'hsl(40, 37%, 97%)', // #FBF9F5
      surfaceHover: 'hsl(38, 33%, 94%)',
      elevated: 'hsl(36, 26%, 86%)', // #E4DCCF
      border: 'hsl(36, 29%, 86%)', // #E5DDD0
      borderSubtle: 'hsl(36, 28%, 89%)',
      borderStrong: 'hsl(35, 22%, 76%)', // #CFC4B4
      primary: 'hsl(0, 30%, 13%)', // #2B1717
      primaryHover: 'hsl(357, 21%, 18%)', // #372425
      secondary: 'hsl(38, 24%, 45%)', // #8F7B59
      accentLight: 'hsl(36, 31%, 58%)',
      lightBlue: 'hsl(40, 37%, 97%)', // legacy alias
      darkBlue: 'hsl(357, 21%, 18%)', // legacy alias
      darkText: 'hsl(357, 21%, 18%)', // #372425
      secondaryText: 'hsl(0, 0%, 30%)', // #4C4C4C
      // Semantic aliases retained for existing components.
      accent: 'hsl(0, 30%, 13%)', // cocoa action surface
      accentMuted: 'hsla(38, 24%, 45%, 0.12)',
      accentHover: 'hsl(357, 21%, 18%)',
      accentForeground: 'hsl(40, 33%, 93%)', // #EBE2D1
      muted: 'hsl(0, 0%, 30%)', // #4C4C4C
      subtle: 'hsl(38, 24%, 45%)', // #8F7B59
      card: 'hsl(40, 37%, 97%)',
      cardBorder: 'hsl(36, 29%, 86%)',
      highlightIndigo: 'hsl(243, 75%, 45%)',
      highlightEmerald: 'hsl(160, 84%, 28%)',
      highlightSky: 'hsl(201, 90%, 32%)',
      highlightViolet: 'hsl(262, 60%, 45%)',
    },
  },
  typography: {
    fontSans: 'Geist, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    fontMono: '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    fontDisplay: 'Geist, ui-sans-serif, system-ui, sans-serif',
  },
  radii: {
    sm: '0.375rem', // 6px
    md: '0.5rem', // 8px
    lg: '0.75rem', // 12px
    xl: '1rem', // 16px
    '2xl': '1.5rem', // 24px
    full: '9999px',
  },
  shadows: {
    subtle: '0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px -1px rgb(15 23 42 / 0.06)',
    elevated: '0 12px 32px -16px rgb(15 23 42 / 0.18)',
      glow: 'none',
      card: 'none',
      header: 'none',
  },
  breakpoints: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1536px',
  },
} as const

export type DesignTokens = typeof tokens

