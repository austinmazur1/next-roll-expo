import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useProfile } from '@/hooks/use-profile';
import { useAuth } from '@clerk/expo';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * PLACEHOLDER (step 4): shows the basics plus Sign out and the theme toggle, which
 * moved here when the template header was removed. Edit profile and Delete
 * account are built in step 6.
 */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const { data: profile } = useProfile();

  return (
    <View className="flex-1 gap-6 bg-background px-4" style={{ paddingTop: insets.top + 16 }}>
      <View className="flex-row items-center justify-between">
        <Text variant="h3">Profile</Text>
        <ThemeToggle />
      </View>
      {profile ? (
        <View className="gap-1">
          <Text className="text-lg font-medium">{profile.display_name}</Text>
          <Text className="capitalize text-muted-foreground">
            {profile.belt_color} belt · {profile.belt_stripes}{' '}
            {profile.belt_stripes === 1 ? 'stripe' : 'stripes'}
          </Text>
        </View>
      ) : null}
      <Button variant="outline" className="self-start" onPress={() => signOut()}>
        <Text>Sign out</Text>
      </Button>
    </View>
  );
}
