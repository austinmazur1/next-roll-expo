import { ScreenScrollView } from '@/components/screen-scroll-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import { isClerkAPIResponseError, useAuth, useSession, useUser } from '@clerk/expo';
import { router } from 'expo-router';
import * as React from 'react';
import { View } from 'react-native';

/**
 * Delete account, in the order the learner chose (option a):
 *   1. confirm  – "are you sure? all data will be deleted"
 *   2. verify   – Clerk re-verification FIRST (password, or a code emailed to the user),
 *                 so Clerk's requirement is met before any data is touched
 *   3. delete   – the profiles row (ON DELETE CASCADE removes sessions and focus items),
 *                 then the Clerk user. The data must go first: once the Clerk user is
 *                 deleted, the app has no token and RLS would refuse the cleanup.
 * If the Clerk delete fails after the data is gone, we say so plainly.
 */

type Method =
  | { kind: 'password' }
  | { kind: 'email_code'; emailAddressId: string; email: string; codeSent: boolean };

type Step =
  | { name: 'confirm' }
  | { name: 'verify'; method: Method }
  | { name: 'deleting' }
  | { name: 'clerk-failed' };

export default function DeleteAccountScreen() {
  const { session } = useSession();
  const { user } = useUser();
  const { userId, signOut } = useAuth();

  const [step, setStep] = React.useState<Step>({ name: 'confirm' });
  const [secret, setSecret] = React.useState(''); // password or emailed code
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  // Step 1 -> 2: ask Clerk which way this user can re-verify.
  function onContinue() {
    run(async () => {
      if (!session) throw new Error('You’re signed out. Sign in and try again.');
      const verification = await session.startVerification({ level: 'first_factor' });
      if (verification.status === 'complete') {
        await deleteEverything();
        return;
      }
      const factors = verification.supportedFirstFactors ?? [];
      if (factors.some((f) => f.strategy === 'password')) {
        setStep({ name: 'verify', method: { kind: 'password' } });
        return;
      }
      const emailFactor = factors.find((f) => f.strategy === 'email_code');
      if (emailFactor && 'emailAddressId' in emailFactor) {
        setStep({
          name: 'verify',
          method: {
            kind: 'email_code',
            emailAddressId: emailFactor.emailAddressId,
            email: emailFactor.safeIdentifier,
            codeSent: false,
          },
        });
        return;
      }
      throw new Error('This account can’t be verified here. Contact support to delete it.');
    });
  }

  function onSendCode(method: Extract<Method, { kind: 'email_code' }>) {
    run(async () => {
      await session!.prepareFirstFactorVerification({
        strategy: 'email_code',
        emailAddressId: method.emailAddressId,
      });
      setStep({ name: 'verify', method: { ...method, codeSent: true } });
    });
  }

  // Step 2 -> 3: confirm it's them, then delete.
  function onVerify(method: Method) {
    run(async () => {
      const result = await session!.attemptFirstFactorVerification(
        method.kind === 'password'
          ? { strategy: 'password', password: secret }
          : { strategy: 'email_code', code: secret.trim() }
      );
      if (result.status === 'needs_second_factor') {
        throw new Error('Two-step verification isn’t supported here yet. Contact support.');
      }
      if (result.status !== 'complete') {
        throw new Error('That didn’t work. Check it and try again.');
      }
      await deleteEverything();
    });
  }

  async function deleteEverything() {
    setStep({ name: 'deleting' });

    // 1. The data. CASCADE removes the user's sessions and focus items with it.
    const { data, error: deleteError } = await supabase
      .from('profiles')
      .delete()
      .eq('id', userId!)
      .select('id');
    if (deleteError || data.length !== 1) {
      // Nothing was deleted: safe to go back and try again.
      setStep({ name: 'confirm' });
      throw new Error('Couldn’t delete your data. Nothing was deleted. Try again.');
    }

    // 2. The login. On success Clerk ends the session and the app returns to sign-in.
    try {
      await user!.delete();
    } catch {
      setStep({ name: 'clerk-failed' });
    }
  }

  return (
    <ScreenScrollView topInset="status-bar" className="gap-6">
      <Text variant="h3">Delete account</Text>

      {step.name === 'confirm' ? (
        <>
          <Text>
            Are you sure? All your sessions and focus items will be permanently deleted, along with
            your account. This can’t be undone.
          </Text>
          <ErrorText error={error} />
          <View className="gap-2">
            <Button
              variant="destructive"
              onPress={onContinue}
              disabled={busy}
              className={cn(busy && 'opacity-50')}>
              <Text>{busy ? 'Checking…' : 'Continue'}</Text>
            </Button>
            <Button variant="ghost" onPress={() => router.back()} disabled={busy}>
              <Text>Cancel</Text>
            </Button>
          </View>
        </>
      ) : null}

      {step.name === 'verify' ? (
        <>
          <Text className="text-muted-foreground">Confirm it’s you before we delete anything.</Text>

          {step.method.kind === 'email_code' && !step.method.codeSent ? (
            <Button
              onPress={() => step.method.kind === 'email_code' && onSendCode(step.method)}
              disabled={busy}
              className={cn(busy && 'opacity-50')}>
              <Text>{busy ? 'Sending…' : `Email a code to ${step.method.email}`}</Text>
            </Button>
          ) : (
            <View className="gap-1.5">
              <Label>
                {step.method.kind === 'password'
                  ? 'Password'
                  : `Code sent to ${step.method.kind === 'email_code' ? step.method.email : ''}`}
              </Label>
              <Input
                value={secret}
                onChangeText={setSecret}
                secureTextEntry={step.method.kind === 'password'}
                keyboardType={step.method.kind === 'email_code' ? 'number-pad' : 'default'}
                autoComplete={
                  step.method.kind === 'password' ? 'current-password' : 'one-time-code'
                }
                autoCapitalize="none"
                accessibilityLabel={
                  step.method.kind === 'password' ? 'Password' : 'Verification code'
                }
              />
              <Button
                variant="destructive"
                onPress={() => onVerify(step.method)}
                disabled={busy || secret.trim().length === 0}
                className={cn((busy || secret.trim().length === 0) && 'opacity-50')}>
                <Text>{busy ? 'Deleting…' : 'Delete my account'}</Text>
              </Button>
            </View>
          )}
          <ErrorText error={error} />
          <Button variant="ghost" onPress={() => router.back()} disabled={busy}>
            <Text>Cancel</Text>
          </Button>
        </>
      ) : null}

      {step.name === 'deleting' ? (
        <Text className="text-muted-foreground">Deleting your account…</Text>
      ) : null}

      {step.name === 'clerk-failed' ? (
        <>
          <Text>
            Your data was deleted, but we couldn’t remove your login. Sign out and contact support
            so we can finish removing it.
          </Text>
          <Button onPress={() => signOut()}>
            <Text>Sign out</Text>
          </Button>
        </>
      ) : null}
    </ScreenScrollView>
  );
}

function ErrorText({ error }: { error: string | null }) {
  return error ? <Text className="text-sm text-destructive">{error}</Text> : null;
}

function errorMessage(err: unknown) {
  if (isClerkAPIResponseError(err)) {
    return err.errors[0]?.longMessage ?? err.errors[0]?.message ?? 'Something went wrong.';
  }
  return err instanceof Error ? err.message : 'Something went wrong.';
}
