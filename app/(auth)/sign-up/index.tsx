import { SignUpForm } from '@/components/sign-up-form';
import { ScreenScrollView } from '@/components/screen-scroll-view';
import { Platform } from 'react-native';

// Sign-up opens as a modal: an iOS sheet sits below the status bar, Android's doesn't.
const MODAL_TOP_INSET = Platform.OS === 'ios' ? 'none' : 'status-bar';

export default function SignUpScreen() {
  return (
    <ScreenScrollView topInset={MODAL_TOP_INSET}>
      <SignUpForm />
    </ScreenScrollView>
  );
}
