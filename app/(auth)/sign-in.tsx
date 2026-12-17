import { SignInForm } from '@/components/sign-in-form';
import { ScreenScrollView } from '@/components/screen-scroll-view';

export default function SignInScreen() {
  return (
    <ScreenScrollView topInset={'status-bar'}>
      <SignInForm />
    </ScreenScrollView>
  );
}
