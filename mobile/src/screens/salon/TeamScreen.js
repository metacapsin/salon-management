import { useLayoutEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchInvitations, fetchTeam, revokeInvitation, updateMember } from '../../api/salonApi'
import { friendlyError } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { ROLE_LABELS, roleCan } from '../../auth/permissions'
import { StatusBadge } from '../../components/Chips'
import { ChoiceChips, SwitchRow } from '../../components/Form'
import { Card, ErrorNote, SectionTitle } from '../../components/Screen'
import { EmptyState, LoadingState } from '../../components/States'
import { COLORS, FONT } from '../../config/theme'

const ROLES = ['owner', 'manager', 'receptionist']
const LABELS = ROLES.map((r) => ROLE_LABELS[r])

// Same as the website's "Team & roles": who can sign in to this salon. Owner and Manager can see the list;
// only the Owner can invite, change a role, turn someone off, or cancel an invitation (the server checks it again).
export default function TeamScreen({ navigation }) {
  const { role, user, activeSalonId } = useAuth()
  const queryClient = useQueryClient()
  const canManage = roleCan(role, 'users.manage')
  const [actionError, setActionError] = useState('')

  const team = useQuery({ queryKey: ['team', activeSalonId], queryFn: fetchTeam })
  const invites = useQuery({ queryKey: ['invitations', activeSalonId], queryFn: fetchInvitations, enabled: canManage })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['team', activeSalonId] })
    queryClient.invalidateQueries({ queryKey: ['invitations', activeSalonId] })
  }
  const change = useMutation({
    mutationFn: ({ userId, body }) => updateMember(userId, body),
    onSuccess: () => { setActionError(''); refresh() },
    onError: (error) => setActionError(error?.code === 'LAST_OWNER' ? 'A salon must keep at least one active owner. Make someone else an owner first.' : friendlyError(error)),
  })
  const revoke = useMutation({ mutationFn: revokeInvitation, onSuccess: refresh, onError: (error) => setActionError(friendlyError(error)) })

  useLayoutEffect(() => {
    if (!canManage) return
    navigation.setOptions({
      headerRight: () => (
        <Pressable accessibilityRole="button" accessibilityLabel="Invite member" onPress={() => navigation.navigate('TeamInvite')} style={styles.add}>
          <Text style={styles.addText}>+ Invite</Text>
        </Pressable>
      ),
    })
  }, [navigation, canManage])

  const members = team.data ?? []
  const pending = invites.data ?? []

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.list}>
      <Text style={styles.intro}>People who can sign in to this salon.</Text>
      {!canManage ? <Text style={styles.info}>You can see your team. Only the owner can invite people or change roles.</Text> : null}
      {actionError ? <ErrorNote message={actionError} /> : null}
      {team.isLoading ? <LoadingState /> : null}
      {team.isError ? <ErrorNote message={friendlyError(team.error)} onRetry={team.refetch} /> : null}
      {!team.isLoading && !team.isError && members.length === 0 ? <EmptyState title="No team members" /> : null}

      {members.map((m) => (
        <Card key={m.userId} style={!m.active && styles.stopped}>
          <View style={styles.top}>
            <Text style={styles.name}>{m.name}{m.userId === user?.id ? '  (You)' : ''}</Text>
            {!m.active ? <StatusBadge status="inactive" label="Deactivated" /> : null}
          </View>
          <Text style={styles.muted}>{m.email}</Text>
          {canManage ? (
            <>
              <ChoiceChips
                label="Role"
                options={ROLES.includes(m.role) ? LABELS : [...LABELS, ROLE_LABELS[m.role]]}
                value={ROLE_LABELS[m.role]}
                onChange={(label) => {
                  const next = ROLES.find((r) => ROLE_LABELS[r] === label)
                  if (next && next !== m.role) change.mutate({ userId: m.userId, body: { role: next } })
                }}
              />
              <SwitchRow label="Active" value={m.active} onValueChange={(active) => change.mutate({ userId: m.userId, body: { active } })} />
            </>
          ) : (
            <Text style={styles.role}>{ROLE_LABELS[m.role]}</Text>
          )}
        </Card>
      ))}

      {canManage ? (
        <>
          <SectionTitle>Pending invitations</SectionTitle>
          {invites.isLoading ? <LoadingState /> : null}
          {invites.isError ? <ErrorNote message={friendlyError(invites.error)} onRetry={invites.refetch} /> : null}
          {!invites.isLoading && !invites.isError && pending.length === 0 ? <Text style={styles.muted}>No pending invitations.</Text> : null}
          {pending.map((i) => (
            <Card key={i.id}>
              <Text style={styles.name}>{i.email}</Text>
              <Text style={styles.muted}>{ROLE_LABELS[i.role]} · expires {new Date(i.expiresAt).toLocaleString()}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Cancel invitation for ${i.email}`} disabled={revoke.isPending} onPress={() => revoke.mutate(i.id)} style={styles.cancel}>
                <Text style={styles.cancelText}>Cancel invitation</Text>
              </Pressable>
            </Card>
          ))}
        </>
      ) : null}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.cream },
  list: { padding: 16, paddingBottom: 32 },
  intro: { fontSize: 13, color: COLORS.muted, marginBottom: 8 },
  info: { fontSize: 13, color: COLORS.info, marginBottom: 8 },
  add: { minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: 12 },
  addText: { color: COLORS.gold, fontSize: 16, fontWeight: '700' },
  stopped: { opacity: 0.7 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontSize: 16, fontWeight: '600', color: COLORS.espresso, fontFamily: FONT.heading },
  muted: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  role: { fontSize: 13, color: COLORS.ink, marginTop: 6 },
  cancel: { minHeight: 44, justifyContent: 'center', marginTop: 4 },
  cancelText: { color: COLORS.error, fontWeight: '700' },
})
