import { ScreenScrollView } from '@/components/screen-scroll-view';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import type { Enums } from '@/lib/database.types';
import { formatDateOnly, parseDateOnly, toDateOnly, todayDateOnly } from '@/lib/dates';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import { useAuth } from '@clerk/expo';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { XIcon } from 'lucide-react-native';
import * as React from 'react';
import { Platform, View } from 'react-native';

type SessionType = Enums<'session_type'>;

// These limits mirror the database CHECK constraints, so the user sees a friendly
// message here instead of a raw database error.
const DURATION_MIN = 30;
const DURATION_MAX = 360;
const NOTES_MAX = 300;
const FOCUS_ITEM_MAX = 200;

const DURATION_PRESETS = [60, 90, 120];

const SESSION_TYPES: { value: SessionType; label: string }[] = [
  { value: 'gi', label: 'Gi' },
  { value: 'no_gi', label: 'No-Gi' },
  { value: 'open_mat', label: 'Open Mat' },
  { value: 'drilling', label: 'Drilling' },
  { value: 'competition', label: 'Competition' },
];

type FieldErrors = { duration?: string; type?: string; focusItem?: string };

/**
 * Full-screen modal: log a session and (optionally) focus items for next time.
 * Saves everything with one call to the `log_session` Postgres function, which runs
 * in a single transaction: either the session and all its focus items are saved,
 * or nothing is.
 */
export default function LogSessionScreen() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();

  const [trainedOn, setTrainedOn] = React.useState(todayDateOnly());
  const [showDatePicker, setShowDatePicker] = React.useState(false);
  const [durationText, setDurationText] = React.useState('');
  const [type, setType] = React.useState<SessionType | null>(null);
  const [notes, setNotes] = React.useState('');
  const [focusItems, setFocusItems] = React.useState<string[]>([]);
  const [focusDraft, setFocusDraft] = React.useState('');
  const [errors, setErrors] = React.useState<FieldErrors>({});

  const logSession = useMutation({
    mutationFn: async (input: {
      trainedOn: string;
      durationMinutes: number;
      type: SessionType;
      notes: string;
      focusItems: string[];
    }) => {
      const { data, error } = await supabase.rpc('log_session', {
        p_trained_on: input.trainedOn,
        p_duration_minutes: input.durationMinutes,
        p_type: input.type,
        p_notes: input.notes.trim() || undefined,
        p_focus_items: input.focusItems,
      });
      if (error) throw error;
      return data; // the new session's id
    },
    onSuccess: async () => {
      // Refresh every screen that shows sessions or focus items, then close.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.sessions(userId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.followUps(userId) }),
      ]);
      router.back();
    },
  });

  function addFocusItem() {
    const body = focusDraft.trim();
    if (body.length === 0) return;
    if (body.length > FOCUS_ITEM_MAX) {
      setErrors((e) => ({ ...e, focusItem: `Keep it under ${FOCUS_ITEM_MAX} characters.` }));
      return;
    }
    setFocusItems((items) => [...items, body]);
    setFocusDraft('');
    setErrors((e) => ({ ...e, focusItem: undefined }));
  }

  function removeFocusItem(index: number) {
    setFocusItems((items) => items.filter((_, i) => i !== index));
  }

  function onSave() {
    if (logSession.isPending) return;

    const nextErrors: FieldErrors = {};
    const duration = Number(durationText);
    if (!Number.isInteger(duration) || duration < DURATION_MIN || duration > DURATION_MAX) {
      nextErrors.duration = `Enter ${DURATION_MIN}–${DURATION_MAX} minutes.`;
    }
    if (!type) {
      nextErrors.type = 'Pick a session type.';
    }
    // A focus item typed but never added would be silently lost: ask about it.
    if (focusDraft.trim().length > 0) {
      nextErrors.focusItem = 'Tap Add to keep this focus item, or clear it.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !type) return;

    logSession.mutate({ trainedOn, durationMinutes: duration, type, notes, focusItems });
  }

  return (
    <ScreenScrollView topInset="status-bar" className="gap-8">
      <View className="flex-row items-center justify-between">
        <Text variant="h3">Log session</Text>
        <Button variant="ghost" size="sm" onPress={() => router.back()}>
          <Text>Cancel</Text>
        </Button>
      </View>

      {/* Date: defaults to today; the picker stops at the user's local today. */}
      <View className="gap-1.5">
        <Label>Date</Label>
        {Platform.OS !== 'web' ? (
          <>
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onPress={() => setShowDatePicker((v) => !v)}>
              <Text>{trainedOn === todayDateOnly() ? 'Today' : formatDateOnly(trainedOn)}</Text>
            </Button>
            {showDatePicker ? (
              <View>
                <DateTimePicker
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  value={parseDateOnly(trainedOn)}
                  maximumDate={new Date()}
                  onChange={(event, date) => {
                    if (Platform.OS === 'android') setShowDatePicker(false);
                    if (event.type === 'set' && date) setTrainedOn(toDateOnly(date));
                  }}
                />
                {Platform.OS === 'ios' ? (
                  <Button variant="ghost" size="sm" onPress={() => setShowDatePicker(false)}>
                    <Text>Done</Text>
                  </Button>
                ) : null}
              </View>
            ) : null}
          </>
        ) : (
          <Text className="text-muted-foreground">Today</Text>
        )}
      </View>

      {/* Duration: one-tap presets or any whole number of minutes. */}
      <View className="gap-1.5">
        <Label nativeID="duration">Duration (minutes)</Label>
        <View className="flex-row flex-wrap items-center gap-2">
          {DURATION_PRESETS.map((minutes) => (
            <Button
              key={minutes}
              size="sm"
              variant={Number(durationText) === minutes ? 'default' : 'outline'}
              onPress={() => setDurationText(String(minutes))}>
              <Text>{minutes}</Text>
            </Button>
          ))}
          <Input
            aria-labelledby="duration"
            className="w-24"
            value={durationText}
            onChangeText={(text) => setDurationText(text.replace(/[^0-9]/g, ''))}
            placeholder="Other"
            keyboardType="number-pad"
            maxLength={3}
          />
        </View>
        {errors.duration ? (
          <Text className="text-sm text-destructive">{errors.duration}</Text>
        ) : null}
      </View>

      <View className="gap-1.5">
        <Label>Type</Label>
        <View className="flex-row flex-wrap gap-2">
          {SESSION_TYPES.map((option) => (
            <Button
              key={option.value}
              size="sm"
              variant={type === option.value ? 'default' : 'outline'}
              onPress={() => setType(option.value)}
              aria-selected={type === option.value}>
              <Text>{option.label}</Text>
            </Button>
          ))}
        </View>
        {errors.type ? <Text className="text-sm text-destructive">{errors.type}</Text> : null}
      </View>

      <View className="gap-1.5">
        <View className="flex-row justify-between">
          <Label nativeID="notes">Notes (optional)</Label>
          <Text className="text-xs text-muted-foreground">
            {notes.length}/{NOTES_MAX}
          </Text>
        </View>
        <Input
          aria-labelledby="notes"
          className="h-24 py-2"
          value={notes}
          onChangeText={setNotes}
          placeholder="How did it go?"
          multiline
          textAlignVertical="top"
          maxLength={NOTES_MAX}
        />
      </View>

      {/* Focus items: zero or more, saved with the session. */}
      <View className="gap-1.5">
        <Label nativeID="focus">Focus for next time (optional)</Label>
        {focusItems.map((item, index) => (
          <View
            key={`${index}-${item}`}
            className="flex-row items-center gap-2 rounded-md border border-border px-3 py-2">
            <Text className="flex-1">{item}</Text>
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              onPress={() => removeFocusItem(index)}
              accessibilityLabel={`Remove ${item}`}>
              <Icon as={XIcon} className="size-4" />
            </Button>
          </View>
        ))}
        <View className="flex-row gap-2">
          <Input
            aria-labelledby="focus"
            className="flex-1"
            value={focusDraft}
            onChangeText={setFocusDraft}
            placeholder="e.g. Keep elbows tight in half guard"
            maxLength={FOCUS_ITEM_MAX}
            returnKeyType="done"
            onSubmitEditing={addFocusItem}
            submitBehavior="submit"
          />
          <Button variant="outline" onPress={addFocusItem}>
            <Text>Add</Text>
          </Button>
        </View>
        {errors.focusItem ? (
          <Text className="text-sm text-destructive">{errors.focusItem}</Text>
        ) : null}
      </View>

      <View className="gap-2">
        {logSession.error ? (
          <Text className="text-sm text-destructive">{logSession.error.message}</Text>
        ) : null}
        <Button
          onPress={onSave}
          disabled={logSession.isPending}
          className={cn(logSession.isPending && 'opacity-50')}>
          <Text>{logSession.isPending ? 'Saving…' : 'Save session'}</Text>
        </Button>
      </View>
    </ScreenScrollView>
  );
}
