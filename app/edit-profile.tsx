import { ProfileForm } from '@/components/profile-form';
import { ScreenScrollView } from '@/components/screen-scroll-view';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useProfile } from '@/hooks/use-profile';
import { useUpdateProfile } from '@/hooks/use-update-profile';
import { router } from 'expo-router';
import { View } from 'react-native';

/** Full-screen modal: edit the profile with the same form as onboarding. */
export default function EditProfileScreen() {
  // The root layout only allows this screen once the profile is loaded.
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();

  if (!profile) return null;

  return (
    <ScreenScrollView topInset="status-bar" className="gap-8">
      <View className="flex-row items-center justify-between">
        <Text variant="h3">Edit profile</Text>
        <Button variant="ghost" size="sm" onPress={() => router.back()}>
          <Text>Cancel</Text>
        </Button>
      </View>

      <ProfileForm
        initialValues={{
          display_name: profile.display_name,
          belt_color: profile.belt_color,
          belt_stripes: profile.belt_stripes,
          promotion_date: profile.promotion_date,
        }}
        submitLabel="Save changes"
        isSubmitting={updateProfile.isPending}
        submitError={updateProfile.error?.message ?? null}
        onSubmit={(values) => updateProfile.mutate(values, { onSuccess: () => router.back() })}
      />
    </ScreenScrollView>
  );
}
