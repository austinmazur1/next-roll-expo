import { DateField } from '@/components/date-field';
import { ScreenScrollView } from '@/components/screen-scroll-view';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import {
  FOCUS_ITEM_MAX,
  focusItemBodySchema,
  NOTES_MAX,
  sessionFormSchema,
  type SessionFormInput,
  type SessionFormOutput,
} from '@/lib/session-schema';
import { SESSION_TYPES } from '@/lib/sessions';
import { cn } from '@/lib/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import { XIcon } from 'lucide-react-native';
import * as React from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { View } from 'react-native';

const DURATION_PRESETS = [60, 90, 120];

/**
 * The session form, shared by "Log session" and "Edit session".
 *
 * React Hook Form owns the values and errors; the Zod schema (lib/session-schema)
 * owns the rules. `handleSubmit` only calls `onSubmit` with VALIDATED, transformed
 * values (duration as a number, type chosen, text trimmed).
 *
 * Focus items are a field array: the complete list the session should have.
 * Done items (edit only) are shown crossed out and can be restored or removed.
 */
export function SessionForm({
  title,
  defaultValues,
  submitLabel,
  isSubmitting,
  submitError,
  onSubmit,
  onCancel,
}: {
  title: string;
  defaultValues: SessionFormInput;
  submitLabel: string;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: (values: SessionFormOutput) => void;
  onCancel: () => void;
}) {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SessionFormInput, unknown, SessionFormOutput>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues,
  });
  const focusItems = useFieldArray({ control, name: 'focusItems' });

  // The "new focus item" text box isn't part of the session until Add is tapped.
  const [draft, setDraft] = React.useState('');
  const [draftError, setDraftError] = React.useState<string | null>(null);

  function addDraft() {
    if (draft.trim().length === 0) return;
    const parsed = focusItemBodySchema.safeParse(draft);
    if (!parsed.success) {
      setDraftError(parsed.error.issues[0]?.message ?? 'Invalid focus item.');
      return;
    }
    focusItems.append({ itemId: null, body: parsed.data, completed: false });
    setDraft('');
    setDraftError(null);
  }

  function onSave() {
    if (isSubmitting) return;
    // A focus item typed but never added would be silently lost: ask about it.
    if (draft.trim().length > 0) {
      setDraftError('Tap Add to keep this focus item, or clear it.');
      return;
    }
    handleSubmit(onSubmit)();
  }

  return (
    <ScreenScrollView topInset="status-bar" className="gap-8">
      <View className="flex-row items-center justify-between">
        <Text variant="h3">{title}</Text>
        <Button variant="ghost" size="sm" onPress={onCancel}>
          <Text>Cancel</Text>
        </Button>
      </View>

      <Field label="Date" error={errors.trainedOn?.message}>
        <Controller
          control={control}
          name="trainedOn"
          render={({ field }) => <DateField value={field.value} onChange={field.onChange} />}
        />
      </Field>

      <Field label="Duration (minutes)" error={errors.duration?.message}>
        <Controller
          control={control}
          name="duration"
          render={({ field }) => (
            <View className="flex-row flex-wrap items-center gap-2">
              {DURATION_PRESETS.map((minutes) => (
                <Button
                  key={minutes}
                  size="sm"
                  variant={field.value === String(minutes) ? 'default' : 'outline'}
                  onPress={() => field.onChange(String(minutes))}>
                  <Text>{minutes}</Text>
                </Button>
              ))}
              <Input
                className="w-24"
                value={field.value}
                onChangeText={(text) => field.onChange(text.replace(/[^0-9]/g, ''))}
                onBlur={field.onBlur}
                placeholder="Other"
                keyboardType="number-pad"
                maxLength={3}
                accessibilityLabel="Duration in minutes"
              />
            </View>
          )}
        />
      </Field>

      <Field label="Type" error={errors.type?.message}>
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <View className="flex-row flex-wrap gap-2">
              {SESSION_TYPES.map((option) => (
                <Button
                  key={option.value}
                  size="sm"
                  variant={field.value === option.value ? 'default' : 'outline'}
                  onPress={() => field.onChange(option.value)}
                  aria-selected={field.value === option.value}>
                  <Text>{option.label}</Text>
                </Button>
              ))}
            </View>
          )}
        />
      </Field>

      <Controller
        control={control}
        name="notes"
        render={({ field }) => (
          <Field
            label="What I learned (optional)"
            hint={`${field.value.length}/${NOTES_MAX}`}
            error={errors.notes?.message}>
            <Input
              className="h-24 py-2"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder="The detail that clicked today…"
              multiline
              textAlignVertical="top"
              maxLength={NOTES_MAX}
              accessibilityLabel="What I learned"
            />
          </Field>
        )}
      />

      <Field label="Focus for next time (optional)" error={draftError ?? undefined}>
        {focusItems.fields.map((item, index) =>
          item.completed ? (
            // Done item: read-only, can be restored (reopened) or removed.
            <View
              key={item.id}
              className="flex-row items-center gap-2 rounded-md border border-border px-3 py-2">
              <Text className="flex-1 text-muted-foreground line-through">{item.body}</Text>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2"
                onPress={() => focusItems.update(index, { ...item, completed: false })}>
                <Text>Restore</Text>
              </Button>
              <RemoveButton label={item.body} onPress={() => focusItems.remove(index)} />
            </View>
          ) : (
            // Open item: text can be edited.
            <View key={item.id} className="gap-1">
              <View className="flex-row items-center gap-2">
                <Controller
                  control={control}
                  name={`focusItems.${index}.body`}
                  render={({ field }) => (
                    <Input
                      className="flex-1"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      maxLength={FOCUS_ITEM_MAX}
                      accessibilityLabel={`Focus item ${index + 1}`}
                    />
                  )}
                />
                <RemoveButton label={item.body} onPress={() => focusItems.remove(index)} />
              </View>
              {errors.focusItems?.[index]?.body?.message ? (
                <Text className="text-sm text-destructive">
                  {errors.focusItems[index]?.body?.message}
                </Text>
              ) : null}
            </View>
          )
        )}
        <View className="flex-row gap-2">
          <Input
            className="flex-1"
            value={draft}
            onChangeText={(text) => {
              setDraft(text);
              if (draftError) setDraftError(null);
            }}
            placeholder="e.g. Keep elbows tight in half guard"
            maxLength={FOCUS_ITEM_MAX}
            returnKeyType="done"
            onSubmitEditing={addDraft}
            submitBehavior="submit"
            accessibilityLabel="New focus item"
          />
          <Button variant="outline" onPress={addDraft}>
            <Text>Add</Text>
          </Button>
        </View>
      </Field>

      <View className="gap-2">
        {submitError ? <Text className="text-sm text-destructive">{submitError}</Text> : null}
        <Button
          onPress={onSave}
          disabled={isSubmitting}
          className={cn(isSubmitting && 'opacity-50')}>
          <Text>{isSubmitting ? 'Saving…' : submitLabel}</Text>
        </Button>
      </View>
    </ScreenScrollView>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-1.5">
      <View className="flex-row justify-between">
        <Label>{label}</Label>
        {hint ? <Text className="text-xs text-muted-foreground">{hint}</Text> : null}
      </View>
      {children}
      {error ? <Text className="text-sm text-destructive">{error}</Text> : null}
    </View>
  );
}

function RemoveButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-7"
      onPress={onPress}
      accessibilityLabel={`Remove ${label}`}>
      <Icon as={XIcon} className="size-4" />
    </Button>
  );
}
