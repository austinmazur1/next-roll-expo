import AsyncStorage from '@react-native-async-storage/async-storage';
import { colorScheme, useColorScheme } from 'nativewind';
import * as React from 'react';

/**
 * Dark-first: the app starts dark unless the user picked light with the toggle,
 * and that choice is remembered on the device.
 */
type Scheme = 'light' | 'dark';

const STORAGE_KEY = 'next-roll:color-scheme';
const DEFAULT_SCHEME: Scheme = 'dark';

/** Apply the saved (or default) scheme once at startup. True when applied. */
export function useRestoreColorScheme() {
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved): Scheme => (saved === 'light' || saved === 'dark' ? saved : DEFAULT_SCHEME))
      .catch((): Scheme => DEFAULT_SCHEME)
      .then((scheme) => {
        if (!active) return;
        colorScheme.set(scheme);
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return ready;
}

/** The current scheme and a toggle that also saves the choice. */
export function useToggleColorScheme() {
  const { colorScheme: current } = useColorScheme();

  function toggle() {
    const next: Scheme = current === 'dark' ? 'light' : 'dark';
    colorScheme.set(next);
    // Saving is best effort: if it fails, the app just starts dark next time.
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }

  return { colorScheme: current ?? DEFAULT_SCHEME, toggle };
}
