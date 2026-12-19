import '@/global.css';

import { NAV_THEME } from '@/lib/theme';
import { ClerkProvider, useAuth } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { ThemeProvider } from 'expo-router/react-navigation';
import { PortalHost } from '@rn-primitives/portal';
import { FullScreenSpinner, ProfileLoadError } from '@/components/gate-screens';
import { useProfile } from '@/hooks/use-profile';
import { useRestoreColorScheme } from '@/lib/color-scheme';
import { useAppFonts } from '@/lib/fonts';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import * as React from 'react';

const publishableKey = getPublishableKey();

// One cache for all server data (profiles, sessions, focus items), shared by every screen.
const queryClient = new QueryClient();

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export default function RootLayout() {
  const { colorScheme } = useColorScheme();
  // Keep the splash screen up until the fonts and the saved light/dark choice
  // are ready, so the first frame is already in the right font and theme.
  const fontsReady = useAppFonts();
  const schemeReady = useRestoreColorScheme();

  if (!fontsReady || !schemeReady) {
    return null;
  }

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={NAV_THEME[colorScheme ?? 'light']}>
          <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
          <Routes />
          <PortalHost />
        </ThemeProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function getPublishableKey() {
  const key = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!key) {
    throw new Error('Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY');
  }

  return key;
}

SplashScreen.preventAutoHideAsync();

function Routes() {
  const { isSignedIn, isLoaded } = useAuth();
  const queryClient = useQueryClient();
  const profile = useProfile();

  React.useEffect(() => {
    if (isLoaded) {
      SplashScreen.hideAsync();
    }
  }, [isLoaded]);

  // Whenever nobody is signed in, drop all cached server data so the next
  // person to sign in on this device never sees the previous user's data.
  React.useEffect(() => {
    if (isLoaded && !isSignedIn) {
      queryClient.clear();
    }
  }, [isLoaded, isSignedIn, queryClient]);

  if (!isLoaded) {
    return null;
  }

  // Signed in, but we don't know yet whether a profile exists.
  if (isSignedIn && profile.isPending) {
    return <FullScreenSpinner />;
  }

  // The check failed: "unknown" is not "no profile", so retry instead of onboarding.
  if (isSignedIn && profile.isError) {
    return (
      <ProfileLoadError
        message={profile.error.message}
        onRetry={() => profile.refetch()}
        isRetrying={profile.isFetching}
      />
    );
  }

  const hasProfile = !!profile.data;

  return (
    <Stack>
      {/* Screens only shown when the user is NOT signed in */}
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)/sign-in" options={SIGN_IN_SCREEN_OPTIONS} />
        <Stack.Screen name="(auth)/sign-up" options={SIGN_UP_SCREEN_OPTIONS} />
        <Stack.Screen name="(auth)/reset-password" options={DEFAULT_AUTH_SCREEN_OPTIONS} />
        <Stack.Screen name="(auth)/forgot-password" options={DEFAULT_AUTH_SCREEN_OPTIONS} />
      </Stack.Protected>

      {/* Signed in without a profile row: onboarding is the only screen */}
      <Stack.Protected guard={!!isSignedIn && !hasProfile}>
        <Stack.Screen name="onboarding" options={ONBOARDING_SCREEN_OPTIONS} />
      </Stack.Protected>

      {/* Signed in and onboarded */}
      <Stack.Protected guard={!!isSignedIn && hasProfile}>
        <Stack.Screen name="(tabs)" options={TABS_SCREEN_OPTIONS} />
        <Stack.Screen name="log-session" options={LOG_SESSION_SCREEN_OPTIONS} />
        <Stack.Screen name="session-logged" options={SESSION_LOGGED_SCREEN_OPTIONS} />
        <Stack.Screen name="session/[id]/index" options={SESSION_DETAIL_SCREEN_OPTIONS} />
        <Stack.Screen name="session/[id]/edit" options={EDIT_SESSION_SCREEN_OPTIONS} />
        <Stack.Screen name="edit-profile" options={EDIT_PROFILE_SCREEN_OPTIONS} />
        <Stack.Screen name="delete-account" options={DELETE_ACCOUNT_SCREEN_OPTIONS} />
      </Stack.Protected>

      {/* Screens outside the guards are accessible to everyone (e.g. not found) */}
    </Stack>
  );
}

const TABS_SCREEN_OPTIONS = {
  headerShown: false,
  title: 'Home',
};

// The detail screen sets its own title (the session's date) once loaded.
const SESSION_DETAIL_SCREEN_OPTIONS = {
  title: '',
  headerBackTitle: 'Back',
};

const EDIT_PROFILE_SCREEN_OPTIONS = {
  presentation: 'fullScreenModal',
  headerShown: false,
  title: 'Edit profile',
} as const;

const DELETE_ACCOUNT_SCREEN_OPTIONS = {
  presentation: 'fullScreenModal',
  headerShown: false,
  title: 'Delete account',
  // No swipe-to-dismiss while a deletion might be in progress.
  gestureEnabled: false,
} as const;

const EDIT_SESSION_SCREEN_OPTIONS = {
  presentation: 'fullScreenModal',
  headerShown: false,
  title: 'Edit session',
} as const;

// Replaces the log form after a save; Done (or a swipe down) returns to Home.
const SESSION_LOGGED_SCREEN_OPTIONS = {
  presentation: 'fullScreenModal',
  headerShown: false,
  title: 'Session logged',
} as const;

const LOG_SESSION_SCREEN_OPTIONS = {
  presentation: 'fullScreenModal',
  headerShown: false,
  title: 'Log session',
} as const;

const ONBOARDING_SCREEN_OPTIONS = {
  headerShown: false,
  title: 'Welcome',
};

const SIGN_IN_SCREEN_OPTIONS = {
  headerShown: false,
  title: 'Sign in',
};

const SIGN_UP_SCREEN_OPTIONS = {
  presentation: 'modal',
  title: '',
  headerTransparent: true,
  gestureEnabled: false,
} as const;

const DEFAULT_AUTH_SCREEN_OPTIONS = {
  title: '',
  headerShadowVisible: false,
  headerTransparent: true,
};
