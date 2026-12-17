import { ResetPasswordForm } from '@/components/reset-password-form';
import { ScreenScrollView } from '@/components/screen-scroll-view';

export default function ResetPasswordScreen() {
  return (
    <ScreenScrollView topInset={'transparent-header'}>
      <ResetPasswordForm />
    </ScreenScrollView>
  );
}
