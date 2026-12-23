import { LegalPage } from '@/components/legal-page';
import { TOWN_RULES } from '@/constants/legal';

export default function Screen() {
  return <LegalPage title="Town Rules" sections={TOWN_RULES} numbered />;
}
