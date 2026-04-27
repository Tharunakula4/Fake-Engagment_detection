import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert, Image, useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { getSavedCreators, saveCreator } from '../../api/vendor.api';
import { CreatorListItem } from '../../api/creator.api';
import { VendorStackParams } from '../../navigation/RootNavigator';
import { COLORS } from '../../theme/colors';

export default function SavedCreatorsScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<VendorStackParams>>();
  const { width } = useWindowDimensions();

  const [creators, setCreators] = useState<CreatorListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await getSavedCreators(user.idToken);
      setCreators(data);
    } catch {
      Alert.alert('Error', 'Failed to load saved creators');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(load);

  const handleRemove = async (creatorId: string) => {
    if (!user) return;
    setRemoving(creatorId);
    try {
      await saveCreator(user.idToken, creatorId); // toggles off
      setCreators(prev => prev.filter(c => c._id !== creatorId));
    } catch {
      Alert.alert('Error', 'Could not remove creator');
    } finally {
      setRemoving(null);
    }
  };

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
      <View style={[styles.header, { paddingHorizontal: pad }]}>
        <Text style={styles.title}>Saved Creators</Text>
        <Text style={styles.sub}>{creators.length} creator{creators.length !== 1 ? 's' : ''} saved</Text>
      </View>

      {creators.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🔖</Text>
          <Text style={styles.emptyTitle}>No saved creators yet</Text>
          <Text style={styles.emptySub}>Tap "Save Creator" on any creator's profile to save them here</Text>
        </View>
      ) : (
        <FlatList
          data={creators}
          keyExtractor={item => item._id}
          contentContainerStyle={{ padding: pad, paddingBottom: 24 }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => {
            const tierColor =
              item.riskLevel === 'Authentic'   ? COLORS.authentic :
              item.riskLevel === 'Suspicious'  ? COLORS.suspicious :
              item.riskLevel === 'Inauthentic' ? COLORS.inauthentic :
              COLORS.textMuted;

            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.75}
                onPress={() => navigation.navigate('CreatorDetail', { creatorId: item._id })}>
                <View style={styles.cardLeft}>
                  {item.profileImageUrl ? (
                    <Image source={{ uri: item.profileImageUrl }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatar, styles.avatarFallback]}>
                      <Text style={styles.avatarInitial}>{item.name.charAt(0).toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Text style={styles.meta}>{item.niche} · {item.country}</Text>
                    <Text style={styles.price}>₹{item.pricePerPost.toLocaleString()} / post</Text>
                    {item.riskLevel && (
                      <View style={[styles.badge, { borderColor: tierColor, backgroundColor: tierColor + '18' }]}>
                        <Text style={[styles.badgeText, { color: tierColor }]}>
                          {item.authenticityScore} · {item.riskLevel}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={() => handleRemove(item._id)}
                  disabled={removing === item._id}>
                  {removing === item._id
                    ? <ActivityIndicator size="small" color={COLORS.inauthentic} />
                    : <Text style={styles.removeText}>Remove</Text>
                  }
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex:          { flex: 1, backgroundColor: COLORS.background },
  center:        { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header:        { paddingTop: 20, paddingBottom: 12 },
  title:         { fontSize: 22, fontWeight: '800', color: COLORS.primary },
  sub:           { fontSize: 13, color: COLORS.textSub, marginTop: 2 },
  empty:         { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon:     { fontSize: 48, marginBottom: 16 },
  emptyTitle:    { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  emptySub:      { fontSize: 14, color: COLORS.textSub, textAlign: 'center', lineHeight: 20 },
  card:          { backgroundColor: COLORS.white, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardLeft:      { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  avatar:        { width: 52, height: 52, borderRadius: 26 },
  avatarFallback:{ backgroundColor: COLORS.primary + '18', borderWidth: 1, borderColor: COLORS.primary + '40', justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  name:          { fontSize: 15, fontWeight: '700', color: COLORS.text },
  meta:          { fontSize: 12, color: COLORS.textSub, marginTop: 2 },
  price:         { fontSize: 13, fontWeight: '600', color: COLORS.text, marginTop: 3 },
  badge:         { marginTop: 5, borderWidth: 1, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, alignSelf: 'flex-start' },
  badgeText:     { fontSize: 11, fontWeight: '600' },
  removeBtn:     { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: COLORS.inauthentic + '60', backgroundColor: COLORS.inauthentic + '10', marginLeft: 8 },
  removeText:    { fontSize: 12, fontWeight: '600', color: COLORS.inauthentic },
});
