import { SessionForm } from '@/components/session-form';
import { useLogSession } from '@/hooks/use-session-mutations';
import { haptics } from '@/lib/haptics';
import { emptySessionForm } from '@/lib/session-schema';
import { router } from 'expo-router';
import * as React from 'react';

/**
 * Full-screen modal: log a session and (optionally) focus items for next time.
 * Saves everything with one call to `log_session` (one transaction), then
 * REPLACES this form with the "Session logged" screen, so Back can't return here.
 */
export default function LogSessionScreen() {
  const logSession = useLogSession();
  // Computed once, so "today" doesn't change under the form while it's open.
  const [defaultValues] = React.useState(emptySessionForm);

  return (
    <SessionForm
      title="Log session"
      defaultValues={defaultValues}
      submitLabel="Save session"
      isSubmitting={logSession.isPending}
      submitError={logSession.error?.message ?? null}
      onSubmit={(values) =>
        logSession.mutate(values, {
          onSuccess: (sessionId) => {
            haptics.saved();
            router.replace({ pathname: '/session-logged', params: { id: sessionId } });
          },
        })
      }
      onCancel={() => router.back()}
    />
  );
}
