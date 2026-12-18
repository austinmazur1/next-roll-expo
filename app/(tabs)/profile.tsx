import { BeltBar } from '@/components/belt-bar';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useProfile } from '@/hooks/use-profile';
import { formatDateOnly } from '@/lib/dates';
import { beltLabel } from '@/lib/profile-schema';
import { useAuth } from '@clerk/expo';
import { Link } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** The user's profile, with Edit profile, Sign out and Delete account. */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  // The root layout only shows the tabs once the profile is loaded.
  const { data: profile } = useProfile();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-8 px-4 pb-8"
      contentContainerStyle={{ paddingTop: insets.top + 16 }}>
      <View className="flex-row items-center justify-between">
        <Text variant="h3">Profile</Text>
        <ThemeToggle />
      </View>

      {profile ? (
        <View className="gap-4 rounded-xl border border-border bg-card p-4">
          <Text className="text-2xl font-heading">{profile.display_name}</Text>
          <View className="gap-2">
            <BeltBar belt={profile.belt_color} stripes={profile.belt_stripes} />
            <Text className="text-sm text-muted-foreground">
              {beltLabel(profile.belt_color)} belt · {profile.belt_stripes}{' '}
              {profile.belt_stripes === 1 ? 'stripe' : 'stripes'}
            </Text>
          </View>
          <Detail
            label="Last promotion"
            value={profile.promotion_date ? formatDateOnly(profile.promotion_date) : 'Not set'}
          />
          <Link href="/edit-profile" asChild>
            <Button variant="outline" className="self-start">
              <Text>Edit profile</Text>
            </Button>
          </Link>
        </View>
      ) : null}

      <Button variant="outline" onPress={() => signOut()}>
        <Text>Sign out</Text>
      </Button>

      <View className="gap-2 border-t border-border pt-6">
        <Text className="text-sm text-muted-foreground">
          Deleting your account permanently removes all your sessions and focus items.
        </Text>
        <Link href="/delete-account" asChild>
          <Button variant="ghost" className="self-start px-0">
            <Text className="text-destructive">Delete account</Text>
          </Button>
        </Link>
      </View>
    </ScrollView>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View className="gap-0.5">
      <Text className="text-sm text-muted-foreground">{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}
