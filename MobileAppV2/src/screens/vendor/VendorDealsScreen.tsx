import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Modal, TextInput,
  ActivityIndicator, RefreshControl, Alert, Switch, TouchableOpacity,
  ScrollView, useWindowDimensions, KeyboardAvoidingView, Platform, Image,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { getVendorProposals, editProposal, deleteProposal, PromotionRequest } from '../../api/promotion.api';
import { COLORS } from '../../theme/colors';

export default function VendorDealsScreen() {
  const { user } = useAuth();
  const { width } = useWindowDimensions();

  const [proposals,    setProposals]    = useState<PromotionRequest[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);
  const [showRejected, setShowRejected] = useState(false);

  // Detail / edit modal state
  const [selected,     setSelected]     = useState<PromotionRequest | null>(null);
  const [editing,      setEditing]      = useState(false);
  const [saving,       setSaving]       = useState(false);
  const [deleting,     setDeleting]     = useState(false);
  const [editTitle,    setEditTitle]    = useState('');
  const [editMessage,  setEditMessage]  = useState('');
  const [editBudget,   setEditBudget]   = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const data = await getVendorProposals(user.idToken);
      setProposals(data);
    } catch {
      Alert.alert('Error', 'Failed to load proposals');
    }
  }, [user]);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const openDetail = (proposal: PromotionRequest) => {
    setSelected(proposal);
    setEditing(false);
    setEditTitle(proposal.campaignTitle);
    setEditMessage(proposal.message);
    setEditBudget(String(proposal.proposedBudget));
  };

  const handleDelete = () => {
    if (!user || !selected) return;
    Alert.alert(
      'Delete Proposal',
      'Are you sure you want to delete this proposal? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteProposal(user.idToken, selected._id);
              setProposals(prev => prev.filter(p => p._id !== selected._id));
              setSelected(null);
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to delete proposal');
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  const handleSave = async () => {
    if (!user || !selected) return;
    if (!editTitle.trim() || !editMessage.trim() || !editBudget || isNaN(Number(editBudget))) {
      Alert.alert('Validation', 'Fill in all fields correctly.');
      return;
    }
    setSaving(true);
    try {
      const updated = await editProposal(user.idToken, selected._id, {
        campaignTitle:  editTitle.trim(),
        message:        editMessage.trim(),
        proposedBudget: Number(editBudget),
      });
      setProposals(prev => prev.map(p => p._id === selected._id ? updated : p));
      setSelected(updated);
      setEditing(false);
      Alert.alert('Saved', 'Proposal updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update proposal');
    } finally {
      setSaving(false);
    }
  };

  const visible = showRejected
    ? proposals
    : proposals.filter(p => p.status !== 'rejected');

  const pad = width * 0.05;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <FlatList
        style={styles.flex}
        contentContainerStyle={[styles.container, { padding: pad, paddingBottom: 40 }]}
        data={visible}
        keyExtractor={item => item._id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        ListHeaderComponent={
          <View style={{ marginBottom: 16 }}>
            <Text style={styles.title}>Sent Proposals</Text>
            <Text style={styles.subtitle}>
              {visible.length} proposal{visible.length !== 1 ? 's' : ''}
              {!showRejected && proposals.some(p => p.status === 'rejected')
                ? ` · ${proposals.filter(p => p.status === 'rejected').length} rejected hidden`
                : ''}
            </Text>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Show rejected</Text>
              <Switch
                value={showRejected}
                onValueChange={setShowRejected}
                trackColor={{ true: COLORS.inauthentic, false: COLORS.border }}
                thumbColor={COLORS.white}
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No proposals sent yet.</Text>
            <Text style={styles.emptySubtext}>Browse creators and send your first proposal.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <ProposalCard proposal={item} onPress={() => openDetail(item)} />
        )}
      />

      {/* Detail / Edit Modal */}
      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}>
        <KeyboardAvoidingView
          style={modal.overlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={modal.sheet}>
            {selected && (
              <ScrollView keyboardShouldPersistTaps="handled">
                {/* Header */}
                <View style={modal.header}>
                  <Text style={modal.sheetTitle}>Proposal Details</Text>
                  <TouchableOpacity onPress={() => setSelected(null)}>
                    <Text style={modal.close}>✕</Text>
                  </TouchableOpacity>
                </View>

                {/* Creator avatar */}
                {typeof selected.creator === 'object' && (
                  <View style={modal.creatorRow}>
                    {selected.creator.profileImageUrl ? (
                      <Image source={{ uri: selected.creator.profileImageUrl }} style={modal.avatar} />
                    ) : (
                      <View style={[modal.avatar, modal.avatarFallback]}>
                        <Text style={modal.avatarInitial}>{selected.creator.name.charAt(0).toUpperCase()}</Text>
                      </View>
                    )}
                    <View>
                      <Text style={modal.creatorName}>{selected.creator.name}</Text>
                      <Text style={modal.creatorMeta}>{selected.creator.niche} · {selected.creator.country}</Text>
                    </View>
                  </View>
                )}

                {/* Status badge */}
                <StatusBadge status={selected.status} />

                {editing ? (
                  /* ── Edit mode ─────────────────────────────────── */
                  <>
                    <Text style={modal.fieldLabel}>Campaign Title</Text>
                    <TextInput
                      style={modal.input}
                      value={editTitle}
                      onChangeText={setEditTitle}
                      placeholder="Campaign title"
                      placeholderTextColor={COLORS.textMuted}
                    />

                    <Text style={modal.fieldLabel}>Message</Text>
                    <TextInput
                      style={[modal.input, modal.multiline]}
                      value={editMessage}
                      onChangeText={setEditMessage}
                      placeholder="Your message…"
                      placeholderTextColor={COLORS.textMuted}
                      multiline
                      numberOfLines={4}
                    />

                    <Text style={modal.fieldLabel}>Budget (₹)</Text>
                    <TextInput
                      style={modal.input}
                      value={editBudget}
                      onChangeText={setEditBudget}
                      keyboardType="numeric"
                      placeholder="10000"
                      placeholderTextColor={COLORS.textMuted}
                    />

                    <View style={modal.actions}>
                      <TouchableOpacity
                        style={[modal.saveBtn, saving && { opacity: 0.6 }]}
                        onPress={handleSave}
                        disabled={saving}>
                        {saving
                          ? <ActivityIndicator color={COLORS.white} />
                          : <Text style={modal.saveBtnText}>Save Changes</Text>}
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={modal.cancelBtn}
                        onPress={() => setEditing(false)}>
                        <Text style={modal.cancelText}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  /* ── View mode ─────────────────────────────────── */
                  <>
                    <DetailRow label="Campaign"  value={selected.campaignTitle} />
                    <DetailRow label="To"        value={
                      typeof selected.creator === 'object'
                        ? `${selected.creator.name} · ${selected.creator.niche}`
                        : '—'
                    } />
                    {typeof selected.creator === 'object' && selected.creator.platforms?.instagram && (
                      <DetailRow label="Instagram" value={`@${selected.creator.platforms.instagram.username}`} />
                    )}
                    {typeof selected.creator === 'object' && selected.creator.platforms?.youtube && (
                      <DetailRow label="YouTube" value={selected.creator.platforms.youtube.channelName} />
                    )}
                    <DetailRow label="Budget"    value={`₹${selected.proposedBudget.toLocaleString()}`} />
                    <DetailRow label="Message"   value={selected.message} multiline />
                    <DetailRow label="Sent"      value={new Date(selected.createdAt).toLocaleDateString()} />

                    {selected.status === 'pending' && (
                      <View style={modal.actions}>
                        <TouchableOpacity
                          style={[modal.saveBtn, { flex: 1.5 }]}
                          onPress={() => setEditing(true)}>
                          <Text style={modal.saveBtnText}>Edit Proposal</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[modal.deleteBtn, deleting && { opacity: 0.6 }]}
                          onPress={handleDelete}
                          disabled={deleting}>
                          {deleting
                            ? <ActivityIndicator color={COLORS.inauthentic} size="small" />
                            : <Text style={modal.deleteBtnText}>Delete</Text>}
                        </TouchableOpacity>
                      </View>
                    )}
                  </>
                )}
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function ProposalCard({ proposal, onPress }: { proposal: PromotionRequest; onPress: () => void }) {
  const creator = typeof proposal.creator === 'object' ? proposal.creator : null;

  const statusColor =
    proposal.status === 'accepted' ? COLORS.authentic :
    proposal.status === 'rejected' ? COLORS.inauthentic :
    COLORS.suspicious;

  const igHandle  = creator?.platforms?.instagram?.username;
  const ytChannel = creator?.platforms?.youtube?.channelName;
  const platformText = [
    igHandle  ? `Instagram: @${igHandle}` : null,
    ytChannel ? `YouTube: ${ytChannel}`   : null,
  ].filter(Boolean).join('  ·  ');

  return (
    <TouchableOpacity style={card.container} onPress={onPress} activeOpacity={0.8}>
      <View style={card.row}>
        <Text style={card.campaign}>{proposal.campaignTitle}</Text>
        <View style={[card.badge, { backgroundColor: statusColor + '20', borderColor: statusColor }]}>
          <Text style={[card.badgeText, { color: statusColor }]}>{proposal.status}</Text>
        </View>
      </View>

      {creator && (
        <View>
          <Text style={card.creator}>To: {creator.name} · {creator.niche}</Text>
          {!!platformText && <Text style={card.platform}>{platformText}</Text>}
        </View>
      )}

      <Text style={card.budget}>₹{proposal.proposedBudget.toLocaleString()}</Text>
      <Text style={card.tap}>Tap to view{proposal.status === 'pending' ? ' / edit' : ''}</Text>
    </TouchableOpacity>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color =
    status === 'accepted' ? COLORS.authentic :
    status === 'rejected' ? COLORS.inauthentic :
    COLORS.suspicious;
  return (
    <View style={[modal.statusBadge, { backgroundColor: color + '18', borderColor: color }]}>
      <Text style={[modal.statusText, { color }]}>{status.toUpperCase()}</Text>
    </View>
  );
}

function DetailRow({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  return (
    <View style={modal.detailRow}>
      <Text style={modal.detailLabel}>{label}</Text>
      <Text style={[modal.detailValue, multiline && { flex: 1 }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex:         { flex: 1, backgroundColor: COLORS.background },
  center:       { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container:    {},
  title:        { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  subtitle:     { fontSize: 13, color: COLORS.textSub, marginTop: 2, marginBottom: 10 },
  toggleRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.white, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: COLORS.border },
  toggleLabel:  { fontSize: 13, color: COLORS.text },
  empty:        { alignItems: 'center', paddingTop: 60 },
  emptyText:    { fontSize: 16, fontWeight: '600', color: COLORS.textSub },
  emptySubtext: { fontSize: 13, color: COLORS.textMuted, marginTop: 6 },
});

const card = StyleSheet.create({
  container: { backgroundColor: COLORS.white, borderRadius: 14, padding: 16, marginBottom: 12, marginTop: 4, borderWidth: 1, borderColor: COLORS.border },
  row:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
  campaign:  { fontSize: 15, fontWeight: '700', color: COLORS.primary, flex: 1, marginRight: 8 },
  badge:     { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1 },
  badgeText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  creator:   { fontSize: 12, color: COLORS.textSub, marginBottom: 2 },
  platform:  { fontSize: 11, color: COLORS.textMuted, marginBottom: 6 },
  budget:    { fontSize: 13, fontWeight: '600', color: COLORS.primary, marginBottom: 4 },
  tap:       { fontSize: 11, color: COLORS.textMuted, textAlign: 'right' },
});

const modal = StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: '#00000055', justifyContent: 'flex-end' },
  sheet:       { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '85%' },
  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sheetTitle:  { fontSize: 17, fontWeight: '800', color: COLORS.primary },
  close:       { fontSize: 18, color: COLORS.textMuted, padding: 4 },
  statusBadge: { borderRadius: 8, borderWidth: 1, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, marginBottom: 16 },
  statusText:  { fontSize: 12, fontWeight: '700' },
  detailRow:   { flexDirection: 'row', marginBottom: 12 },
  detailLabel: { fontSize: 13, color: COLORS.textSub, width: 90 },
  detailValue: { fontSize: 13, fontWeight: '600', color: COLORS.text, flexShrink: 1 },
  editBtn:     { backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 13, alignItems: 'center', marginTop: 8 },
  editBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  fieldLabel:  { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6, marginTop: 4 },
  input:       { backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: COLORS.text, marginBottom: 12 },
  multiline:   { height: 100, textAlignVertical: 'top' },
  actions:     { flexDirection: 'row', gap: 10, marginTop: 8 },
  saveBtn:     { flex: 1, backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  saveBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 14 },
  cancelBtn:   { flex: 1, backgroundColor: COLORS.surface, borderRadius: 10, paddingVertical: 13, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  cancelText:  { color: COLORS.text, fontWeight: '600', fontSize: 14 },
  deleteBtn:   { flex: 1, backgroundColor: COLORS.inauthentic + '15', borderRadius: 10, paddingVertical: 13, alignItems: 'center', borderWidth: 1, borderColor: COLORS.inauthentic },
  deleteBtnText: { color: COLORS.inauthentic, fontWeight: '700', fontSize: 14 },
  creatorRow:  { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  avatar:      { width: 48, height: 48, borderRadius: 24 },
  avatarFallback: { backgroundColor: COLORS.primary + '18', borderWidth: 1, borderColor: COLORS.primary + '40', justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  creatorName: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
  creatorMeta: { fontSize: 12, color: COLORS.textSub, marginTop: 2 },
});
