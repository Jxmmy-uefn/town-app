import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip, ChipRow, ErrorText, Glass, Note, Panel, SocialScreen } from '@/components/social-ui';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { REPORT_CATEGORIES } from '@/lib/social-logic';
import { useSocial, useSocialData, type ModAction, type ModLookup, type ModReport } from '@/lib/social';

type Tab = 'open' | 'resolved' | 'lookup' | 'invites';

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : '');
const categoryLabel = (id: string) => REPORT_CATEGORIES.find((c) => c.id === id)?.label ?? id;

/** The buttons a moderator uses on one player. Admin-only actions show only to admins. */
function ActionBar({
  userId,
  reportId,
  admin,
  banned,
  muted,
  onDone,
}: {
  userId: string;
  reportId?: string;
  admin: boolean;
  banned: boolean;
  muted: boolean;
  onDone: (msg: string) => void;
}) {
  const { act } = useSocial();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function run(action: ModAction, hours?: number, role?: string) {
    const err = await act((b) =>
      b.modAct(userId, action, reason || (action === 'dismiss' ? 'No rule broken' : ''), { hours, reportId, role }),
    );
    setError(err);
    if (!err) {
      setReason('');
      onDone(`Done: ${action}${hours ? ` ${hours}h` : ''}.`);
    }
  }

  return (
    <View style={styles.actions}>
      <TextField
        label="Reason (players see this for warnings, mutes and bans)"
        value={reason}
        onChangeText={setReason}
        maxLength={300}
      />
      <ChipRow>
        {reportId && <Chip label="Dismiss report" onPress={() => run('dismiss')} />}
        <Chip label="Warn" onPress={() => run('warn')} />
        {muted ? (
          <Chip label="Unmute" onPress={() => run('unmute')} />
        ) : (
          <>
            <Chip label="Mute 1h" onPress={() => run('mute', 1)} />
            <Chip label="Mute 24h" onPress={() => run('mute', 24)} />
            <Chip label="Mute 72h" onPress={() => run('mute', 72)} />
          </>
        )}
        <Chip label="Reset username" onPress={() => run('rename')} />
        <Chip label="Clear room" onPress={() => run('clear-room')} />
        {admin &&
          (banned ? (
            <Chip label="Unban" tone="good" onPress={() => run('unban')} />
          ) : (
            <Chip label="Ban" tone="danger" onPress={() => run('ban')} />
          ))}
      </ChipRow>
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

function ReportCard({ report, admin }: { report: ModReport; admin: boolean }) {
  const [done, setDone] = useState<string | null>(null);
  const t = report.target;
  return (
    <Panel title={`${categoryLabel(report.category)} · ${report.kind}`}>
      <ThemedText type="smallBold">
        Reported: {t.username}{' '}
        {t.banned ? '(banned)' : t.mutedUntil && new Date(t.mutedUntil) > new Date() ? '(muted)' : ''}
      </ThemedText>
      <Note>
        By {report.reporterName ?? 'a deleted account'} · {when(report.at)} · {t.reportCount} report(s) about this
        player in total
      </Note>
      {report.evidence && <ThemedText>What they said or showed: “{report.evidence}”</ThemedText>}
      {report.reason !== report.category && <ThemedText>Reporter&apos;s note: {report.reason}</ThemedText>}
      {report.status === 'open' ? (
        done ? (
          <ThemedText style={{ color: Glass.good }}>{done}</ThemedText>
        ) : (
          <ActionBar
            userId={t.id}
            reportId={report.id}
            admin={admin}
            banned={t.banned}
            muted={!!t.mutedUntil && new Date(t.mutedUntil) > new Date()}
            onDone={setDone}
          />
        )
      ) : (
        <Note>Closed: {report.resolution ?? report.status}</Note>
      )}
    </Panel>
  );
}

function Reports({ status, admin }: { status: 'open' | 'resolved'; admin: boolean }) {
  const { data, error } = useSocialData((b) => b.modReports(status), [status]);
  return (
    <>
      <ErrorText>{error}</ErrorText>
      {data?.length === 0 && (
        <Note>{status === 'open' ? 'No open reports. The town is calm! 🌤️' : 'Nothing closed yet.'}</Note>
      )}
      {data?.map((r) => (
        <ReportCard key={r.id} report={r} admin={admin} />
      ))}
    </>
  );
}

function Lookup({ admin }: { admin: boolean }) {
  const { backend, act } = useSocial();
  const [name, setName] = useState('');
  const [info, setInfo] = useState<ModLookup | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function find() {
    try {
      setInfo(await backend.modLookup(name));
      setError(null);
    } catch (e) {
      setInfo(null);
      setError(e instanceof Error ? e.message : 'Not found.');
    }
  }

  return (
    <>
      <TextField label="Username" value={name} onChangeText={setName} autoCapitalize="none" autoCorrect={false} />
      <Button label="Look up" onPress={find} disabled={name.trim().length < 3} />
      <ErrorText>{error}</ErrorText>
      {info && (
        <Panel title={info.username}>
          <Note>
            Role: {info.role} · Joined {when(info.joined)} · Invite: {info.inviteCode ?? 'none'} · {info.reports}{' '}
            report(s)
          </Note>
          {info.banned && <ThemedText style={{ color: Glass.danger }}>Banned</ThemedText>}
          {info.mutedUntil && new Date(info.mutedUntil) > new Date() && (
            <ThemedText>Muted until {when(info.mutedUntil)}</ThemedText>
          )}
          <ThemedText type="smallBold">History</ThemedText>
          {info.history.length === 0 && <Note>No moderator actions.</Note>}
          {info.history.map((h, i) => (
            <Note key={i}>
              {when(h.at)}: {h.action}
              {h.hours ? ` ${h.hours}h` : ''} by {h.by ?? '?'}: {h.reason}
            </Note>
          ))}
          <ActionBar
            userId={info.id}
            admin={admin}
            banned={info.banned}
            muted={!!info.mutedUntil && new Date(info.mutedUntil) > new Date()}
            onDone={() => find()}
          />
          {admin && (
            <ChipRow>
              {(['player', 'moderator', 'admin'] as const)
                .filter((r) => r !== info.role)
                .map((role) => (
                  <Chip
                    key={role}
                    label={`Make ${role}`}
                    onPress={async () => {
                      setError(await act((b) => b.modAct(info.id, 'set-role', `Role changed to ${role}`, { role })));
                      find();
                    }}
                  />
                ))}
            </ChipRow>
          )}
        </Panel>
      )}
    </>
  );
}

function Invites() {
  const { backend } = useSocial();
  const [uses, setUses] = useState(1);
  const [note, setNote] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  return (
    <Panel title="Invite codes for the beta">
      <Note>Each code lets this many people sign up. Share it privately, never in public.</Note>
      <ChipRow>
        {[1, 5, 20].map((n) => (
          <Chip key={n} label={`${n} use${n > 1 ? 's' : ''}`} selected={uses === n} onPress={() => setUses(n)} />
        ))}
      </ChipRow>
      <TextField label="Who it's for (only staff see this)" value={note} onChangeText={setNote} maxLength={100} />
      <Button
        label="Make an invite code"
        onPress={async () => {
          try {
            const code = await backend.createInvite(uses, note);
            setCodes((c) => [code, ...c]);
            setError(null);
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Something went wrong.');
          }
        }}
      />
      <ErrorText>{error}</ErrorText>
      {codes.map((c) => (
        <ThemedText key={c} type="subtitle" selectable>
          {c}
        </ThemedText>
      ))}
    </Panel>
  );
}

/** The moderator desk: reports, player lookup and invite codes. Staff only. */
export default function ModDeskScreen() {
  const { isStaff, status, demo } = useSocial();
  const [tab, setTab] = useState<Tab>('open');
  const admin = status.role === 'admin';

  if (!isStaff) {
    return (
      <SocialScreen>
        <Note>This desk is for town moderators.</Note>
      </SocialScreen>
    );
  }

  return (
    <SocialScreen>
      {demo && <Note>Demo preview: reports you file in demo mode show up here so you can try the tools.</Note>}
      <ChipRow>
        <Chip label="Open reports" selected={tab === 'open'} onPress={() => setTab('open')} />
        <Chip label="Closed" selected={tab === 'resolved'} onPress={() => setTab('resolved')} />
        <Chip label="Look up a player" selected={tab === 'lookup'} onPress={() => setTab('lookup')} />
        <Chip label="Invites" selected={tab === 'invites'} onPress={() => setTab('invites')} />
      </ChipRow>
      {(tab === 'open' || tab === 'resolved') && <Reports status={tab} admin={admin} />}
      {tab === 'lookup' && <Lookup admin={admin} />}
      {tab === 'invites' && <Invites />}
      <Note>
        Moderators can warn, mute up to 3 days, reset usernames and clear rooms. Only admins can ban or change roles.
        Every action is logged.
      </Note>
    </SocialScreen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: Spacing.two },
});
