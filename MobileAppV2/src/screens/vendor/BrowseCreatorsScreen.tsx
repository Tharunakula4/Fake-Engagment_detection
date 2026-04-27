import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, Image, Modal, ScrollView,
  TouchableOpacity, ActivityIndicator, RefreshControl, TextInput, useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { searchCreators } from '../../api/vendor.api';
import { CreatorListItem } from '../../api/creator.api';
import { getVendorProposals } from '../../api/promotion.api';
import { VendorStackParams } from '../../navigation/RootNavigator';
import ConfirmModal from '../../components/ConfirmModal';
import { COLORS } from '../../theme/colors';

type NavProp = NativeStackNavigationProp<VendorStackParams>;

const NICHES = [
  'Fashion', 'Beauty', 'Food & Cooking', 'Travel', 'Fitness & Health',
  'Technology', 'Gaming', 'Finance & Business', 'Education',
  'Comedy & Entertainment', 'Music', 'Sports', 'Lifestyle',
  'Photography', 'Art & Design', 'Parenting', 'Pets & Animals',
  'Automotive', 'Science', 'Spirituality & Wellness', 'Other',
];

const COUNTRIES = [
  'India', 'USA', 'UK', 'Canada', 'Australia', 'Germany', 'France',
  'UAE', 'Singapore', 'Japan', 'South Korea', 'Brazil', 'Indonesia',
  'Pakistan', 'Nigeria', 'Malaysia', 'Philippines', 'Italy', 'Spain',
  'Saudi Arabia', 'Turkey', 'China', 'Sri Lanka', 'Nepal', 'Other',
];

export default function BrowseCreatorsScreen() {
  const { user, logout, goToChooser } = useAuth();
  const { width } = useWindowDimensions();
  const [logoutModal,   setLogoutModal]   = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);

  const navigation = useNavigation<NavProp>();

  const [creators,    setCreators]    = useState<CreatorListItem[]>([]);
  const [proposedIds, setProposedIds] = useState<Set<string>>(new Set());
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [keyword,     setKeyword]     = useState('');

  // Active filters
  const [selectedNiche,   setSelectedNiche]   = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');

  // Draft filters (inside modal before Apply)
  const [draftNiche,   setDraftNiche]   = useState('');
  const [draftCountry, setDraftCountry] = useState('');

  const activeFilterCount = [selectedNiche, selectedCountry].filter(Boolean).length;

  const loadProposedIds = useCallback(async () => {
    if (!user) return;
    try {
      const proposals = await getVendorProposals(user.idToken);
      const ids = new Set(
        proposals
          .filter(p => p.status === 'pending' || p.status === 'accepted')
          .map(p => (typeof p.creator === 'object' ? p.creator._id : p.creator as string))
      );
      setProposedIds(ids);
    } catch { /* non-fatal */ }
  }, [user]);

  const load = useCallback(async (kw?: string, niche?: string, country?: string) => {
    if (!user) return;
    try {
      const params: Record<string, any> = {};
      if (kw)      params.keyword  = kw;
      if (niche)   params.niche    = niche;
      if (country) params.country  = country;
      const result = await searchCreators(user.idToken, Object.keys(params).length ? params : undefined);
      setCreators(result.data);
    } catch { /* silent fail */ }
  }, [user]);

  useEffect(() => {
    Promise.all([load(), loadProposedIds()]).finally(() => setLoading(false));
  }, [load, loadProposedIds]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([load(keyword || undefined, selectedNiche || undefined, selectedCountry || undefined), loadProposedIds()]);
    setRefreshing(false);
  };

  const handleSearch = () => load(keyword || undefined, selectedNiche || undefined, selectedCountry || undefined);

  const openFilter = () => {
    setDraftNiche(selectedNiche);
    setDraftCountry(selectedCountry);
    setFilterVisible(true);
  };

  const applyFilters = () => {
    setSelectedNiche(draftNiche);
    setSelectedCountry(draftCountry);
    setFilterVisible(false);
    load(keyword || undefined, draftNiche || undefined, draftCountry || undefined);
  };

  const clearFilters = () => {
    setDraftNiche('');
    setDraftCountry('');
    setSelectedNiche('');
    setSelectedCountry('');
    setFilterVisible(false);
    load(keyword || undefined);
  };

  const visible = creators.filter(c => !proposedIds.has(c._id));

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Browse Creators</Text>
          <Text style={styles.subtitle}>{user?.email}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={goToChooser} style={styles.switchBtn}>
            <Text style={styles.switchText}>Switch</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setLogoutModal(true)} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>Log out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ConfirmModal
        visible={logoutModal}
        title="Log out"
        message="You will be signed out of your account."
        onClose={() => setLogoutModal(false)}
        actions={[
          { label: 'Log out', variant: 'danger', onPress: logout },
          { label: 'Cancel',  variant: 'ghost',  onPress: () => {} },
        ]}
      />

      {/* Search + Filter row */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or niche…"
          placeholderTextColor={COLORS.textMuted}
          value={keyword}
          onChangeText={setKeyword}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
          <Text style={styles.searchBtnText}>Go</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]} onPress={openFilter}>
          <Text style={[styles.filterBtnText, activeFilterCount > 0 && styles.filterBtnTextActive]}>
            Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Active filter chips */}
      {(selectedNiche || selectedCountry) ? (
        <View style={styles.chipRow}>
          {selectedNiche ? (
            <TouchableOpacity style={styles.chip} onPress={() => { setSelectedNiche(''); load(keyword || undefined, undefined, selectedCountry || undefined); }}>
              <Text style={styles.chipText}>{selectedNiche} ✕</Text>
            </TouchableOpacity>
          ) : null}
          {selectedCountry ? (
            <TouchableOpacity style={styles.chip} onPress={() => { setSelectedCountry(''); load(keyword || undefined, selectedNiche || undefined); }}>
              <Text style={styles.chipText}>{selectedCountry} ✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {proposedIds.size > 0 && (
        <Text style={styles.hiddenNote}>
          {proposedIds.size} creator{proposedIds.size !== 1 ? 's' : ''} hidden (proposal sent)
        </Text>
      )}

      <FlatList
        data={visible}
        keyExtractor={item => item._id}
        contentContainerStyle={[styles.list, { paddingHorizontal: width * 0.05 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No creators found.</Text>
            {activeFilterCount > 0 && (
              <TouchableOpacity onPress={clearFilters} style={{ marginTop: 10 }}>
                <Text style={{ color: COLORS.primary, fontWeight: '600' }}>Clear filters</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('CreatorDetail', { creatorId: item._id })}>
            <View style={styles.cardTop}>
              {item.profileImageUrl ? (
                <Image source={{ uri: item.profileImageUrl }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Text style={styles.avatarInitial}>{item.name.charAt(0).toUpperCase()}</Text>
                </View>
              )}
              <View style={styles.cardMid}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>{item.niche} · {item.country}</Text>
                <Text style={styles.price}>₹{item.pricePerPost.toLocaleString()} / post</Text>
              </View>
              {item.authenticityScore !== null && item.riskLevel && (
                <ScoreChip score={item.authenticityScore} tier={item.riskLevel} />
              )}
            </View>
          </TouchableOpacity>
        )}
      />

      {/* Filter modal */}
      <Modal
        visible={filterVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterVisible(false)}>
        <TouchableOpacity style={filter.overlay} activeOpacity={1} onPress={() => setFilterVisible(false)}>
          <View style={filter.sheet} onStartShouldSetResponder={() => true}>
            <View style={filter.handle} />

            <View style={filter.titleRow}>
              <Text style={filter.title}>Filter Creators</Text>
              <TouchableOpacity onPress={clearFilters}>
                <Text style={filter.clearAll}>Clear All</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Niche */}
              <Text style={filter.sectionLabel}>Category / Niche</Text>
              <View style={filter.chipWrap}>
                {NICHES.map(n => (
                  <TouchableOpacity
                    key={n}
                    style={[filter.chip, draftNiche === n && filter.chipSelected]}
                    onPress={() => setDraftNiche(prev => prev === n ? '' : n)}>
                    <Text style={[filter.chipText, draftNiche === n && filter.chipTextSelected]}>{n}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Country */}
              <Text style={filter.sectionLabel}>Country</Text>
              <View style={filter.chipWrap}>
                {COUNTRIES.map(c => (
                  <TouchableOpacity
                    key={c}
                    style={[filter.chip, draftCountry === c && filter.chipSelected]}
                    onPress={() => setDraftCountry(prev => prev === c ? '' : c)}>
                    <Text style={[filter.chipText, draftCountry === c && filter.chipTextSelected]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <TouchableOpacity style={filter.applyBtn} onPress={applyFilters}>
              <Text style={filter.applyText}>
                Apply Filters{(draftNiche || draftCountry) ? ` (${[draftNiche, draftCountry].filter(Boolean).length})` : ''}
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

function ScoreChip({ score, tier }: { score: number; tier: 'Authentic' | 'Suspicious' | 'Inauthentic' }) {
  const color =
    tier === 'Authentic'   ? COLORS.authentic :
    tier === 'Suspicious'  ? COLORS.suspicious :
    COLORS.inauthentic;

  return (
    <View style={[chip.container, { borderColor: color, backgroundColor: color + '18' }]}>
      <Text style={[chip.score, { color }]}>{score}</Text>
      <Text style={[chip.label, { color }]}>{tier}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex:           { flex: 1, backgroundColor: COLORS.background },
  center:         { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingBottom: 12, flexWrap: 'wrap', gap: 8 },
  title:          { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  subtitle:       { fontSize: 12, color: COLORS.textSub, marginTop: 2 },
  headerActions:  { flexDirection: 'row', gap: 8 },
  switchBtn:      { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  switchText:     { fontSize: 13, color: COLORS.textSub, fontWeight: '600' },
  logoutBtn:      { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  logoutText:     { fontSize: 13, color: COLORS.text, fontWeight: '600' },
  searchRow:      { flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 8, gap: 8 },
  searchInput:    { flex: 1, backgroundColor: COLORS.white, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: COLORS.text },
  searchBtn:      { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 18, justifyContent: 'center' },
  searchBtnText:  { color: COLORS.white, fontWeight: '700', fontSize: 14 },
  filterBtn:      { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white, justifyContent: 'center' },
  filterBtnActive:{ backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterBtnText:  { fontSize: 13, fontWeight: '700', color: COLORS.text },
  filterBtnTextActive: { color: COLORS.white },
  chipRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 20, paddingBottom: 8 },
  chip:           { backgroundColor: COLORS.primary + '18', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: COLORS.primary + '40' },
  chipText:       { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  hiddenNote:     { fontSize: 12, color: COLORS.textMuted, paddingHorizontal: 20, paddingBottom: 6 },
  list:           { paddingBottom: 40 },
  card:           { backgroundColor: COLORS.white, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  cardTop:        { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar:         { width: 48, height: 48, borderRadius: 24 },
  avatarFallback: { backgroundColor: COLORS.primary + '18', borderWidth: 1, borderColor: COLORS.primary + '40', justifyContent: 'center', alignItems: 'center' },
  avatarInitial:  { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  cardMid:        { flex: 1 },
  name:           { fontSize: 15, fontWeight: '700', color: COLORS.primary },
  meta:           { fontSize: 12, color: COLORS.textSub, marginTop: 2 },
  price:          { fontSize: 12, color: COLORS.textSub, marginTop: 2 },
  empty:          { alignItems: 'center', paddingTop: 60 },
  emptyText:      { fontSize: 16, color: COLORS.textSub },
});

const chip = StyleSheet.create({
  container: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, alignItems: 'center', minWidth: 70 },
  score:     { fontSize: 16, fontWeight: '800' },
  label:     { fontSize: 10, fontWeight: '600' },
});

const filter = StyleSheet.create({
  overlay:          { flex: 1, backgroundColor: '#00000060', justifyContent: 'flex-end' },
  sheet:            { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingBottom: 36, paddingTop: 12, maxHeight: '80%' },
  handle:           { width: 40, height: 4, backgroundColor: COLORS.border, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  titleRow:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title:            { fontSize: 17, fontWeight: '800', color: COLORS.primary },
  clearAll:         { fontSize: 13, fontWeight: '600', color: COLORS.inauthentic },
  sectionLabel:     { fontSize: 13, fontWeight: '700', color: COLORS.text, marginBottom: 10, marginTop: 8 },
  chipWrap:         { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip:             { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface },
  chipSelected:     { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText:         { fontSize: 13, color: COLORS.text, fontWeight: '500' },
  chipTextSelected: { color: COLORS.white, fontWeight: '700' },
  applyBtn:         { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 16 },
  applyText:        { color: COLORS.white, fontSize: 15, fontWeight: '700' },
});
