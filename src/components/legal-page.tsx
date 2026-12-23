import { StyleSheet, View } from 'react-native';

import { Note, Panel, SocialScreen } from '@/components/social-ui';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { LEGAL_UPDATED, type LegalSection } from '@/constants/legal';

export function LegalPage({
  title,
  sections,
  numbered,
}: {
  title: string;
  sections: LegalSection[];
  numbered?: boolean;
}) {
  return (
    <SocialScreen>
      <ThemedText type="subtitle">{title}</ThemedText>
      <Note>Draft · last updated {LEGAL_UPDATED}</Note>
      {sections.map((section, i) => (
        <Panel key={section.heading} title={numbered ? `${i + 1}. ${section.heading}` : section.heading}>
          {section.body.map((line) => (
            <View key={line} style={styles.line}>
              <ThemedText style={styles.bullet}>•</ThemedText>
              <ThemedText style={styles.text}>{line}</ThemedText>
            </View>
          ))}
        </Panel>
      ))}
    </SocialScreen>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: Spacing.two },
  bullet: { width: 10 },
  text: { flex: 1 },
});
