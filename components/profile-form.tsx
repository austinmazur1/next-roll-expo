import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import type { Enums } from '@/lib/database.types';
import { cn } from '@/lib/utils';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as React from 'react';
import { Platform, View } from 'react-native';

type BeltColor = Enums<'belt_color'>;

export type ProfileFormValues = {
  display_name: string;
  belt_color: BeltColor;
  belt_stripes: number;
  /** 'YYYY-MM-DD' or null */
  promotion_date: string | null;
};

const BELTS: { value: BeltColor; label: string }[] = [
  { value: 'white', label: 'White' },
  { value: 'blue', label: 'Blue' },
  { value: 'purple', label: 'Purple' },
  { value: 'brown', label: 'Brown' },
  { value: 'black', label: 'Black' },
];

const STRIPES = [0, 1, 2, 3, 4];

/**
 * The profile fields, used by onboarding (create) and later by the Profile tab (edit).
 * It only collects and validates values; the caller decides what saving means.
 */
export function ProfileForm({
  initialValues,
  submitLabel,
  isSubmitting,
  submitError,
  onSubmit,
}: {
  initialValues: ProfileFormValues;
  submitLabel: string;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: (values: ProfileFormValues) => void;
}) {
  const [displayName, setDisplayName] = React.useState(initialValues.display_name);
  const [belt, setBelt] = React.useState<BeltColor>(initialValues.belt_color);
  const [stripes, setStripes] = React.useState(initialValues.belt_stripes);
  const [promotionDate, setPromotionDate] = React.useState<string | null>(
    initialValues.promotion_date
  );
  const [showDatePicker, setShowDatePicker] = React.useState(false);
  const [nameError, setNameError] = React.useState<string | null>(null);

  function handleSubmit() {
    if (isSubmitting) return;
    const name = displayName.trim();
    // Mirrors the database CHECK constraint so the user gets a friendly message.
    if (name.length < 1 || name.length > 50) {
      setNameError('Enter a name between 1 and 50 characters.');
      return;
    }
    setNameError(null);
    onSubmit({
      display_name: name,
      belt_color: belt,
      belt_stripes: stripes,
      promotion_date: promotionDate,
    });
  }

  return (
    <View className="gap-6">
      <View className="gap-1.5">
        <Label nativeID="display-name">Name</Label>
        <Input
          aria-labelledby="display-name"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="What should we call you?"
          autoCapitalize="words"
          maxLength={50}
          returnKeyType="done"
        />
        {nameError ? <Text className="text-sm text-destructive">{nameError}</Text> : null}
      </View>

      <View className="gap-1.5">
        <Label>Belt</Label>
        <View className="flex-row flex-wrap gap-2">
          {BELTS.map((option) => (
            <Button
              key={option.value}
              size="sm"
              variant={belt === option.value ? 'default' : 'outline'}
              onPress={() => setBelt(option.value)}
              aria-selected={belt === option.value}>
              <Text>{option.label}</Text>
            </Button>
          ))}
        </View>
      </View>

      <View className="gap-1.5">
        <Label>Stripes</Label>
        <View className="flex-row gap-2">
          {STRIPES.map((count) => (
            <Button
              key={count}
              size="sm"
              className="min-w-10"
              variant={stripes === count ? 'default' : 'outline'}
              onPress={() => setStripes(count)}
              aria-selected={stripes === count}>
              <Text>{count}</Text>
            </Button>
          ))}
        </View>
      </View>

      {/* The native date picker has no web implementation; web is best-effort in v1. */}
      {Platform.OS !== 'web' ? (
        <View className="gap-1.5">
          <Label>Last promotion (optional)</Label>
          <View className="flex-row items-center gap-2">
            <Button variant="outline" size="sm" onPress={() => setShowDatePicker((v) => !v)}>
              <Text>{promotionDate ? formatForDisplay(promotionDate) : 'Set date'}</Text>
            </Button>
            {promotionDate ? (
              <Button
                variant="ghost"
                size="sm"
                onPress={() => {
                  setPromotionDate(null);
                  setShowDatePicker(false);
                }}>
                <Text>Clear</Text>
              </Button>
            ) : null}
          </View>
          {showDatePicker ? (
            <View>
              <DateTimePicker
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                value={promotionDate ? parseDateOnly(promotionDate) : new Date()}
                maximumDate={new Date()}
                onChange={(event, date) => {
                  // Android shows a dialog that closes itself; iOS stays inline until "Done".
                  if (Platform.OS === 'android') setShowDatePicker(false);
                  if (event.type === 'set' && date) setPromotionDate(toDateOnly(date));
                }}
              />
              {Platform.OS === 'ios' ? (
                <Button variant="ghost" size="sm" onPress={() => setShowDatePicker(false)}>
                  <Text>Done</Text>
                </Button>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}

      <View className="gap-2">
        {submitError ? <Text className="text-sm text-destructive">{submitError}</Text> : null}
        <Button
          onPress={handleSubmit}
          disabled={isSubmitting}
          className={cn(isSubmitting && 'opacity-50')}>
          <Text>{isSubmitting ? 'Saving…' : submitLabel}</Text>
        </Button>
      </View>
    </View>
  );
}

/**
 * Postgres `date` columns are plain calendar days ('YYYY-MM-DD'). Build the string
 * from local date parts: `toISOString()` converts to UTC and can shift the day.
 */
function toDateOnly(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 'YYYY-MM-DD' -> local Date at midnight (new Date('YYYY-MM-DD') would parse as UTC). */
function parseDateOnly(value: string) {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatForDisplay(value: string) {
  return parseDateOnly(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
