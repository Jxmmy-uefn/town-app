import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { GlassPanel } from '@/components/aero';
import { Button } from '@/components/button';
import { ItemArt } from '@/components/item-art';
import { PlaceScreen } from '@/components/place-screen';
import { ThemedText } from '@/components/themed-text';
import {
  CATALOG,
  COLLECTIONS,
  currentCollection,
  daysLeftInCollection,
  isForSale,
  shopOf,
  type ShopId,
} from '@/constants/items';
import { Spacing } from '@/constants/theme';
import type { TownEvent } from '@/lib/daily-logic';
import { useGame } from '@/lib/game-store';
import { useTownLife } from '@/lib/town-life';

type StoreProps = {
  shop: ShopId;
  title: string;
  color: string;
  visit?: TownEvent;
  /** Shown above the items. */
  intro?: ReactNode;
  /** Shown below the items. */
  children?: ReactNode;
};

/** A shop counter: this month's collection first, then the everyday items. */
export function StoreScreen({ shop, title, color, visit, intro, children }: StoreProps) {
  const { coins, owned, prices, buy } = useGame();
  const { record } = useTownLife();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onBuy(slug: string, name: string) {
    setBusy(slug);
    const error = await buy(slug);
    setBusy(null);
    if (!error) record('buy');
    setMessage(error ?? `You bought the ${name}!`);
  }

  const items = CATALOG.filter((item) => shopOf(item) === shop && isForSale(item) && prices[item.slug] !== undefined).sort(
    (a, b) => Number(b.collection !== undefined) - Number(a.collection !== undefined),
  );
  const collection = COLLECTIONS[currentCollection()];
  const daysLeft = daysLeftInCollection();
  const hasCollection = items.some((i) => i.collection !== undefined);

  return (
    <PlaceScreen title={title} color={color} visit={visit}>
      <ThemedText type="smallBold">You have {coins} coins</ThemedText>
      {intro}

      {hasCollection && (
        <GlassPanel style={styles.collection}>
          <ThemedText type="smallBold" style={styles.collectionText}>
            New this month: the {collection} collection
          </ThemedText>
          <ThemedText type="small" style={styles.collectionText}>
            On sale for {daysLeft} more {daysLeft === 1 ? 'day' : 'days'}. Missed it? Every collection comes back in{' '}
            {COLLECTIONS.length} months.
          </ThemedText>
        </GlassPanel>
      )}

      {message && <ThemedText>{message}</ThemedText>}

      {items.map((item) => {
        const price = prices[item.slug];
        const count = owned.filter((o) => o.slug === item.slug).length;
        // Clothes are one of a kind; furniture you can buy as many as you like.
        const ownedClothing = item.category === 'clothing' && count > 0;
        return (
          <GlassPanel key={item.slug} style={styles.card}>
            <View style={styles.art}>
              <ItemArt slug={item.slug} size={56} />
            </View>
            <View style={styles.cardText}>
              <ThemedText type="smallBold">{item.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {item.collection !== undefined ? `${COLLECTIONS[item.collection]} · ` : ''}
                {price} coins{count > 0 ? ` · you own ${count}` : ''}
              </ThemedText>
            </View>
            <Button
              label={ownedClothing ? 'Owned' : 'Buy'}
              disabled={ownedClothing || coins < price || busy !== null}
              onPress={() => onBuy(item.slug, item.name)}
            />
          </GlassPanel>
        );
      })}
      {children}
    </PlaceScreen>
  );
}

const styles = StyleSheet.create({
  collection: { backgroundColor: '#2d9cdbee' },
  collectionText: { color: '#ffffff' },
  card: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three },
  art: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#ffffff88', alignItems: 'center', justifyContent: 'center' },
  cardText: { flex: 1 },
});
