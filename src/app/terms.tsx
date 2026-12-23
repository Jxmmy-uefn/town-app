import { LegalPage } from '@/components/legal-page';
import { TERMS } from '@/constants/legal';

export default function Screen() {
  return <LegalPage title="Terms of Use" sections={TERMS} />;
}
