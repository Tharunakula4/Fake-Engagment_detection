import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image,
  TouchableOpacity, ActivityIndicator, Alert, Linking, useWindowDimensions,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { getCreatorProfileAsVendor, saveCreator, getSavedCreators } from '../../api/vendor.api';
import { CreatorProfile } from '../../api/creator.api';
import { VendorStackParams } from '../../navigation/RootNavigator';
import { COLORS } from '../../theme/colors';

type Props = NativeStackScreenProps<VendorStackParams, 'CreatorDetail'>;

export default function CreatorDetailScreen({ route, navigation }: Props) {
  const { creatorId } = route.params;
  const { user } = useAuth();

  const { width } = useWindowDimensions();
  const [creator, setCreator] = useState<CreatorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    (async () => {
      if (!user) return;
      try {
        const [data, saved] = await Promise.all([
          getCreatorProfileAsVendor(user.idToken, creatorId),
          getSavedCreators(user.idToken),
        ]);
        setCreator(data);
        setIsSaved(saved.some(c => c._id === creatorId));
      } catch {
        Alert.alert('Error', 'Failed to load creator profile');
      } finally {
        setLoading(false);
      }
    })();
  }, [creatorId, user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const result = await saveCreator(user.idToken, creatorId);
      setIsSaved(result.saved);
    } catch {
      Alert.alert('Error', 'Could not save creator.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!creator) return null;

  const tierColor =
    creator.riskLevel === 'Authentic'   ? COLORS.authentic :
    creator.riskLevel === 'Suspicious'  ? COLORS.suspicious :
    creator.riskLevel === 'Inauthentic' ? COLORS.inauthentic :
    COLORS.textMuted;

  const pad = width * 0.05;

  return (
    <ScrollView style={styles.flex} contentContainerStyle={[styles.container, { padding: pad, paddingBottom: 40 }]}>

      {/* Profile header */}
      <View style={styles.card}>
        <View style={styles.profileRow}>
          {creator.profileImageUrl ? (
            <Image source={{ uri: creator.profileImageUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarInitial}>{creator.name.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{creator.name}</Text>
            <Text style={styles.meta}>{creator.niche} · {creator.country}</Text>
            <Text style={styles.price}>₹{creator.pricePerPost.toLocaleString()} / post</Text>
          </View>
        </View>

        {creator.authenticityScore !== null && (
          <View style={[styles.scoreBadge, { borderColor: tierColor, backgroundColor: tierColor + '18' }]}>
            <Text style={[styles.scoreNum, { color: tierColor }]}>{creator.authenticityScore}</Text>
            <Text style={[styles.scoreTier, { color: tierColor }]}>{creator.riskLevel}</Text>
          </View>
        )}
      </View>

      {/* ML Breakdown */}
      {creator.mlDetails && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Score Breakdown</Text>
          <InfoRow label="Bot Probability" value={`${Math.round(creator.mlDetails.bot_probability * 100)}%`} />
          <InfoRow label="Anomaly Score"   value={`${Math.round(creator.mlDetails.anomaly_score * 100)}%`} />
          <InfoRow label="Network Risk"    value={`${Math.round(creator.mlDetails.network_score * 100)}%`} />
          <Text style={styles.scoredAt}>
            Scored: {new Date(creator.mlDetails.scoredAt).toLocaleDateString()}
          </Text>
        </View>
      )}

      {/* Platforms */}
      {creator.platforms && (creator.platforms.instagram || creator.platforms.youtube) && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Platforms</Text>
          {creator.platforms.instagram && (
            <TouchableOpacity
              style={row.container}
              onPress={async () => {
                const username = creator.platforms!.instagram!.username;
                const appUrl = `instagram://user?username=${username}`;
                const webUrl = `https://www.instagram.com/${username}/`;
                const supported = await Linking.canOpenURL(appUrl);
                Linking.openURL(supported ? appUrl : webUrl);
              }}>
              <Text style={row.label}>Instagram</Text>
              <Text style={[row.value, styles.link]}>
                @{creator.platforms.instagram.username} · {creator.platforms.instagram.followers.toLocaleString()} followers ↗
              </Text>
            </TouchableOpacity>
          )}
          {creator.platforms.youtube && (
            <TouchableOpacity
              style={row.container}
              onPress={() => {
                const ch = creator.platforms!.youtube!.channelName.replace(/\s+/g, '');
                Linking.openURL(`https://www.youtube.com/@${ch}`);
              }}>
              <Text style={row.label}>YouTube</Text>
              <Text style={[row.value, styles.link]}>
                {creator.platforms.youtube.channelName} · {creator.platforms.youtube.subscribers.toLocaleString()} subs ↗
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Actions */}
      <TouchableOpacity
        style={[styles.btn, isSaved && styles.btnSaved, saving && styles.btnDisabled]}
        onPress={handleSave}
        disabled={saving}>
        {saving
          ? <ActivityIndicator color={isSaved ? COLORS.primary : COLORS.white} />
          : <Text style={[styles.btnText, isSaved && styles.btnTextSaved]}>
              {isSaved ? 'Saved ✓' : 'Save Creator'}
            </Text>
        }
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.proposalBtn}
        onPress={() => navigation.navigate('SendProposal', { creatorId, creatorName: creator.name })}>
        <Text style={styles.proposalText}>Send Proposal</Text>
      </TouchableOpacity>

    </ScrollView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={row.container}>
      <Text style={row.label}>{label}</Text>
      <Text style={row.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex:        { flex: 1, backgroundColor: COLORS.background },
  center:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container:      {},
  link:           { color: COLORS.primary, textDecorationLine: 'underline' },
  card:           { backgroundColor: COLORS.white, borderRadius: 14, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: COLORS.border },
  profileRow:     { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  avatar:         { width: 64, height: 64, borderRadius: 32 },
  avatarFallback: { backgroundColor: COLORS.primary + '18', borderWidth: 1, borderColor: COLORS.primary + '40', justifyContent: 'center', alignItems: 'center' },
  avatarInitial:  { fontSize: 26, fontWeight: '800', color: COLORS.primary },
  name:        { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  meta:        { fontSize: 13, color: COLORS.textSub, marginTop: 4 },
  price:       { fontSize: 14, fontWeight: '600', color: COLORS.text, marginTop: 6 },
  scoreBadge:  { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, alignSelf: 'flex-start' },
  scoreNum:    { fontSize: 24, fontWeight: '800' },
  scoreTier:   { fontSize: 14, fontWeight: '600' },
  cardTitle:   { fontSize: 14, fontWeight: '700', color: COLORS.primary, marginBottom: 12 },
  scoredAt:    { fontSize: 11, color: COLORS.textMuted, marginTop: 8, textAlign: 'right' },
  btn:         { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginBottom: 10 },
  btnSaved:    { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  btnDisabled: { opacity: 0.6 },
  btnText:     { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  btnTextSaved:{ color: COLORS.primary },
  proposalBtn: { backgroundColor: COLORS.surface, borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  proposalText:{ color: COLORS.primary, fontSize: 15, fontWeight: '700' },
});

const row = StyleSheet.create({
  container: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  label:     { fontSize: 13, color: COLORS.textSub, flex: 1 },
  value:     { fontSize: 13, fontWeight: '600', color: COLORS.text, flex: 2, textAlign: 'right' },
});
