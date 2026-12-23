import { ThemedText } from '@/components/themed-text';
import { StoreScreen } from '@/components/store';

export default function HomeStoreScreen() {
  return (
    <StoreScreen
      shop="home"
      title="Home Store"
      color="#4cc21d"
      visit="visit:home-store"
      intro={<ThemedText themeColor="textSecondary">Lava lamps, beanbags, bead curtains and more for your room.</ThemedText>}
    />
  );
}
