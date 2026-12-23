import AsyncStorage from '@react-native-async-storage/async-storage';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Glass } from '@/components/social-ui';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { isOldEnough, MINIMUM_AGE, parseBirthdate } from '@/lib/age';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;
// Remembered on the phone so someone under 13 can't just go back and pick another year.
const AGE_GATE_KEY = 'age-gate-blocked-until';
const AGE_GATE_DAYS = 1;

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const [username, setUsername] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [inviteOnly, setInviteOnly] = useState(true);
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(AGE_GATE_KEY).then((v) => v && Number(v) > Date.now() && setBlockedUntil(Number(v)));
    supabase
      ?.from('app_settings')
      .select('invite_only')
      .maybeSingle()
      .then(({ data }) => data && setInviteOnly(data.invite_only));
  }, []);

  async function onSignUp() {
    if (!USERNAME_PATTERN.test(username)) {
      return setMessage('Usernames are 3 to 20 letters, numbers or underscores. Never use your real name.');
    }
    const date = parseBirthdate(birthdate);
    if (!date) return setMessage('Enter your birth date as YYYY-MM-DD.');
    if (!isOldEnough(date)) {
      const until = Date.now() + AGE_GATE_DAYS * 24 * 60 * 60 * 1000;
      await AsyncStorage.setItem(AGE_GATE_KEY, String(until));
      return setBlockedUntil(until);
    }
    if (password.length < 8) return setMessage('Passwords need at least 8 characters.');
    if (inviteOnly && !inviteCode.trim()) return setMessage('The town is invite-only for now. Enter your invite code.');
    if (!agreed) return setMessage('Please read and agree to the Town Rules, Privacy Notice and Terms.');

    setBusy(true);
    const error = await signUp({
      email: email.trim(),
      password,
      username,
      birthdate: birthdate.trim(),
      inviteCode: inviteCode.trim().toUpperCase(),
      agreedToRules: agreed,
    });
    setBusy(false);
    if (error) return setMessage(error);
    setDone(true);
    setMessage('Account made! If the town asks you to confirm your email, check your inbox, then sign in.');
  }

  if (blockedUntil) {
    return (
      <ThemedView style={[styles.fill, styles.content]}>
        <ThemedText type="subtitle">Sorry!</ThemedText>
        <ThemedText>{`You need to be at least ${MINIMUM_AGE} to play. We'll be here when you're old enough.`}</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextField
          label="Username"
          placeholder="Not your real name"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />
        <TextField
          label="Birth date (kept private)"
          placeholder="YYYY-MM-DD"
          value={birthdate}
          onChangeText={setBirthdate}
          keyboardType="numbers-and-punctuation"
        />
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
        />
        {inviteOnly && (
          <TextField
            label="Invite code"
            placeholder="From whoever invited you"
            value={inviteCode}
            onChangeText={setInviteCode}
            autoCapitalize="characters"
            autoCorrect={false}
          />
        )}

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
          onPress={() => setAgreed((a) => !a)}
          style={styles.agree}>
          <View style={[styles.box, agreed && styles.boxOn]}>{agreed && <Text style={styles.tick}>✓</Text>}</View>
          <ThemedText style={styles.agreeText}>
            {`I'm ${MINIMUM_AGE} or older and I agree to the town's rules, privacy notice and terms.`}
          </ThemedText>
        </Pressable>
        <View style={styles.links}>
          <Link href="/rules">
            <ThemedText type="linkPrimary">Town Rules</ThemedText>
          </Link>
          <Link href="/privacy">
            <ThemedText type="linkPrimary">Privacy Notice</ThemedText>
          </Link>
          <Link href="/terms">
            <ThemedText type="linkPrimary">Terms</ThemedText>
          </Link>
        </View>

        {message && <ThemedText style={!done && styles.error}>{message}</ThemedText>}
        {!done && <Button label="Create account" onPress={onSignUp} disabled={busy} />}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.three },
  agree: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  agreeText: { flex: 1 },
  box: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Glass.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  boxOn: { backgroundColor: Glass.accent },
  tick: { color: '#fff', fontWeight: 800 },
  links: { flexDirection: 'row', gap: Spacing.three, flexWrap: 'wrap' },
  error: { color: Glass.danger },
});
