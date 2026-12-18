import { DateField } from '@/components/date-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import {
  BELTS,
  profileFormSchema,
  STRIPES,
  type ProfileFormInput,
  type ProfileFormValues,
} from '@/lib/profile-schema';
import { cn } from '@/lib/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

/**
 * The profile fields, used by onboarding (create) and Edit profile (update).
 * React Hook Form owns the values; the Zod schema (lib/profile-schema) owns the
 * rules. The caller decides what saving means.
 */
export function ProfileForm({
  initialValues,
  submitLabel,
  isSubmitting,
  submitError,
  onSubmit,
}: {
  initialValues: ProfileFormInput;
  submitLabel: string;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: (values: ProfileFormValues) => void;
}) {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormInput, unknown, ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: initialValues,
  });

  function onSave() {
    if (isSubmitting) return;
    handleSubmit(onSubmit)();
  }

  return (
    <View className="gap-6">
      <Controller
        control={control}
        name="display_name"
        render={({ field }) => (
          <Field label="Name" error={errors.display_name?.message}>
            <Input
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder="What should we call you?"
              autoCapitalize="words"
              maxLength={50}
              returnKeyType="done"
              accessibilityLabel="Name"
            />
          </Field>
        )}
      />

      <Controller
        control={control}
        name="belt_color"
        render={({ field }) => (
          <Field label="Belt" error={errors.belt_color?.message}>
            <View className="flex-row flex-wrap gap-2">
              {BELTS.map((option) => (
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
          </Field>
        )}
      />

      <Controller
        control={control}
        name="belt_stripes"
        render={({ field }) => (
          <Field label="Stripes" error={errors.belt_stripes?.message}>
            <View className="flex-row gap-2">
              {STRIPES.map((count) => (
                <Button
                  key={count}
                  size="sm"
                  className="min-w-10"
                  variant={field.value === count ? 'default' : 'outline'}
                  onPress={() => field.onChange(count)}
                  aria-selected={field.value === count}>
                  <Text>{count}</Text>
                </Button>
              ))}
            </View>
          </Field>
        )}
      />

      <Controller
        control={control}
        name="promotion_date"
        render={({ field }) => (
          <Field label="Last promotion (optional)" error={errors.promotion_date?.message}>
            <DateField value={field.value} onChange={field.onChange} optional />
          </Field>
        )}
      />

      <View className="gap-2">
        {submitError ? <Text className="text-sm text-destructive">{submitError}</Text> : null}
        <Button
          onPress={onSave}
          disabled={isSubmitting}
          className={cn(isSubmitting && 'opacity-50')}>
          <Text>{isSubmitting ? 'Saving…' : submitLabel}</Text>
        </Button>
      </View>
    </View>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-1.5">
      <Label>{label}</Label>
      {children}
      {error ? <Text className="text-sm text-destructive">{error}</Text> : null}
    </View>
  );
}
