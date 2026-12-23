import { LegalPage } from '@/components/legal-page';
import { PRIVACY_NOTICE } from '@/constants/legal';

export default function Screen() {
  return <LegalPage title="Privacy Notice" sections={PRIVACY_NOTICE} />;
}
