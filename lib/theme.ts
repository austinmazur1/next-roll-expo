import { DarkTheme, DefaultTheme, type Theme } from 'expo-router/react-navigation';
import { FONT } from '@/lib/fonts';

/** The "Jade" palette for code that can't use Tailwind classes. Keep in sync with global.css. */
export const THEME = {
  light: {
    background: 'hsl(150 20% 98%)',
    foreground: 'hsl(160 25% 8%)',
    card: 'hsl(0 0% 100%)',
    cardForeground: 'hsl(160 25% 8%)',
    popover: 'hsl(0 0% 100%)',
    popoverForeground: 'hsl(160 25% 8%)',
    primary: 'hsl(161 80% 26%)',
    primaryForeground: 'hsl(0 0% 100%)',
    secondary: 'hsl(155 15% 93%)',
    secondaryForeground: 'hsl(160 25% 8%)',
    muted: 'hsl(155 15% 93%)',
    mutedForeground: 'hsl(158 8% 36%)',
    accent: 'hsl(155 15% 91%)',
    accentForeground: 'hsl(160 25% 8%)',
    destructive: 'hsl(0 72% 48%)',
    border: 'hsl(155 12% 86%)',
    input: 'hsl(155 12% 82%)',
    ring: 'hsl(161 80% 26%)',
    radius: '0.875rem',
    chart1: 'hsl(161 80% 26%)',
    chart2: 'hsl(213 80% 50%)',
    chart3: 'hsl(38 90% 50%)',
    chart4: 'hsl(280 60% 55%)',
    chart5: 'hsl(340 70% 52%)',
  },
  dark: {
    background: 'hsl(150 14% 4.5%)',
    foreground: 'hsl(156 20% 94%)',
    card: 'hsl(156 12% 8.5%)',
    cardForeground: 'hsl(156 20% 94%)',
    popover: 'hsl(156 12% 8.5%)',
    popoverForeground: 'hsl(156 20% 94%)',
    primary: 'hsl(161 64% 52%)',
    primaryForeground: 'hsl(158 67% 5%)',
    secondary: 'hsl(156 10% 13%)',
    secondaryForeground: 'hsl(156 20% 94%)',
    muted: 'hsl(156 10% 13%)',
    mutedForeground: 'hsl(154 8% 62%)',
    accent: 'hsl(156 10% 15%)',
    accentForeground: 'hsl(156 20% 94%)',
    destructive: 'hsl(0 72% 60%)',
    border: 'hsl(158 10% 15%)',
    input: 'hsl(158 10% 18%)',
    ring: 'hsl(161 64% 52%)',
    radius: '0.875rem',
    chart1: 'hsl(161 64% 52%)',
    chart2: 'hsl(213 90% 68%)',
    chart3: 'hsl(38 92% 62%)',
    chart4: 'hsl(280 75% 72%)',
    chart5: 'hsl(340 80% 70%)',
  },
};

// Headers and the tab bar draw their own text, so give them Inter too.
// fontWeight stays 'normal': the weight is in the font file (see lib/fonts.ts).
const NAV_FONTS: Theme['fonts'] = {
  regular: { fontFamily: FONT.regular, fontWeight: 'normal' },
  medium: { fontFamily: FONT.medium, fontWeight: 'normal' },
  bold: { fontFamily: FONT.semibold, fontWeight: 'normal' },
  heavy: { fontFamily: FONT.bold, fontWeight: 'normal' },
};

export const NAV_THEME: Record<'light' | 'dark', Theme> = {
  light: {
    ...DefaultTheme,
    fonts: NAV_FONTS,
    colors: {
      background: THEME.light.background,
      border: THEME.light.border,
      card: THEME.light.card,
      notification: THEME.light.destructive,
      primary: THEME.light.primary,
      text: THEME.light.foreground,
    },
  },
  dark: {
    ...DarkTheme,
    fonts: NAV_FONTS,
    colors: {
      background: THEME.dark.background,
      border: THEME.dark.border,
      card: THEME.dark.card,
      notification: THEME.dark.destructive,
      primary: THEME.dark.primary,
      text: THEME.dark.foreground,
    },
  },
};
