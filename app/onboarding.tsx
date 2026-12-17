import { ProfileForm, type ProfileFormValues } from '@/components/profile-form';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { profileQueryKey } from '@/hooks/use-profile';
import { supabase } from '@/lib/supabase';
import { useAuth, useUser } from '@clerk/expo';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Onboarding: the only screen a signed-in user without a profile row can reach.
 * Saving creates the row; the root layout guard then sends the user to Home.
 */
export default function OnboardingScreen() {
  const { userId, signOut } = useAuth();
  const { user } = useUser();
  const queryClient = useQueryClient();
  // Real status bar / home indicator heights, so content never sits under them.
  const insets = useSafeAreaInsets();

  const createProfile = useMutation({
    mutationFn: async (values: ProfileFormValues) => {
      // No `id`: the database fills it in from the Clerk token (auth.jwt() ->> 'sub').
      const { error } = await supabase.from('profiles').insert(values);
      if (error) throw error;
    },
    // Refetch the profile the guard is reading. Returning the promise keeps the
    // button in its "Saving…" state until the guard has the new row.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profileQueryKey(userId) }),
  });

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="sm:flex-1 items-center justify-center p-4 sm:p-6"
      contentContainerStyle={{ paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 }}
      keyboardDismissMode="interactive">
      <View className="w-full max-w-sm gap-8">
        <View className="gap-2">
          <Text variant="h3">Welcome to Next Roll</Text>
          <Text className="text-muted-foreground">
            Tell us a bit about your training. You can change this later.
          </Text>
        </View>

        <ProfileForm
          initialValues={{
            display_name: user?.firstName ?? '',
            belt_color: 'white',
            belt_stripes: 0,
            promotion_date: null,
          }}
          submitLabel="Continue"
          isSubmitting={createProfile.isPending}
          submitError={createProfile.error ? createProfile.error.message : null}
          onSubmit={(values) => createProfile.mutate(values)}
        />

        <Button variant="link" className="mx-auto" onPress={() => signOut()}>
          <Text>Not you? Sign out</Text>
        </Button>
      </View>
    </ScrollView>
  );
}
