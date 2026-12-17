import { ForgotPasswordForm } from '@/components/forgot-password-form';
import { ScreenScrollView } from '@/components/screen-scroll-view';

export default function ForgotPasswordScreen() {
  return (
    <ScreenScrollView topInset={'transparent-header'}>
      <ForgotPasswordForm />
    </ScreenScrollView>
  );
}
