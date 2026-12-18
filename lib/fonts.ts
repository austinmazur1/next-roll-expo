// Per-weight imports so only these five files are bundled (the package index
// would pull in every weight and italic).
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { useFonts } from 'expo-font';

/**
 * In React Native each weight is its own font file with its own name, so
 * "semibold" means "use the Inter_600SemiBold file", not fontWeight: 600.
 * tailwind.config.js maps font-normal / font-medium / font-semibold / font-bold
 * (and font-heading) to these names; the names must match the keys loaded below.
 */
export const FONT = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heading: 'SpaceGrotesk_700Bold',
} as const;

/** Loads the app's fonts. Returns true once they're ready (or failed: fall back to system). */
export function useAppFonts() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_700Bold,
  });
  return loaded || !!error;
}
