import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useToggleColorScheme } from '@/lib/color-scheme';
import { MoonStarIcon, SunIcon } from 'lucide-react-native';

const THEME_ICONS = {
  light: SunIcon,
  dark: MoonStarIcon,
};

export function ThemeToggle() {
  const { colorScheme, toggle } = useToggleColorScheme();

  return (
    <Button
      onPress={toggle}
      size="icon"
      variant="ghost"
      className="rounded-full"
      accessibilityLabel="Toggle light and dark mode">
      <Icon as={THEME_ICONS[colorScheme]} className="size-6" />
    </Button>
  );
}
