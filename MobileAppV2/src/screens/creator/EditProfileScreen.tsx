import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Modal,
  ScrollView, Alert, ActivityIndicator, Switch, Image, useWindowDimensions,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { useAuth } from '../../context/AuthContext';
import InputField from '../../components/InputField';
import SelectField from '../../components/SelectField';
import DateField from '../../components/DateField';
import { getCreatorById, updateCreator } from '../../api/creator.api';
import { COLORS } from '../../theme/colors';
import { CreatorStackParams } from '../../navigation/RootNavigator';

type Props = NativeStackScreenProps<CreatorStackParams, 'EditProfile'>;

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
  'Pakistan', 'Bangladesh', 'Nigeria', 'Kenya', 'South Africa',
  'Malaysia', 'Philippines', 'Italy', 'Spain', 'Netherlands',
  'Sweden', 'Switzerland', 'Thailand', 'Vietnam', 'Egypt', 'Mexico',
  'Saudi Arabia', 'Turkey', 'China', 'Sri Lanka', 'Nepal', 'Other',
];

export default function EditProfileScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { width } = useWindowDimensions();

  const [fetching,      setFetching]      = useState(true);
  const [loading,       setLoading]       = useState(false);
  const [uploading,     setUploading]     = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [errors,        setErrors]        = useState<Record<string, string>>({});

  // Basic info
  const [name,            setName]            = useState('');
  const [niche,           setNiche]           = useState('');
  const [country,         setCountry]         = useState('');
  const [pricePerPost,    setPricePerPost]    = useState('');
  const [profileImageUrl, setProfileImageUrl] = useState('');

  // Platform handles
  const [igUsername,  setIgUsername]  = useState('');
  const [igFollowers, setIgFollowers] = useState('');
  const [ytChannel,   setYtChannel]   = useState('');
  const [ytSubs,      setYtSubs]      = useState('');

  // Social stats
  const [followers,     setFollowers]     = useState('');
  const [following,     setFollowing]     = useState('');
  const [posts,         setPosts]         = useState('');
  const [likes,         setLikes]         = useState('');
  const [accountDate,   setAccountDate]   = useState('');
  const [screenName,    setScreenName]    = useState('');
  const [isVerified,    setIsVerified]    = useState(false);
  const [hasProfileImg, setHasProfileImg] = useState(true);
  const [hasDesc,       setHasDesc]       = useState(true);
  const [hasUrl,        setHasUrl]        = useState(false);

  useEffect(() => {
    if (!user?.profileId) return;
    getCreatorById(user.profileId)
      .then(c => {
        setName(c.name ?? '');
        setNiche(c.niche ?? '');
        setCountry(c.country ?? '');
        setPricePerPost(String(c.pricePerPost ?? ''));
        setProfileImageUrl(c.profileImageUrl ?? '');
        setIgUsername(c.platforms?.instagram?.username ?? '');
        setIgFollowers(String(c.platforms?.instagram?.followers ?? ''));
        setYtChannel(c.platforms?.youtube?.channelName ?? '');
        setYtSubs(String(c.platforms?.youtube?.subscribers ?? ''));
        if (c.socialStats) {
          const s = c.socialStats;
          setFollowers(String(s.totalFollowers ?? ''));
          setFollowing(String(s.totalFollowing ?? ''));
          setPosts(String(s.totalPosts ?? ''));
          setLikes(String(s.totalLikes ?? ''));
          setScreenName(s.screenName ?? '');
          setIsVerified(s.isVerified ?? false);
          setHasProfileImg(s.hasProfileImage ?? true);
          setHasDesc(s.hasDescription ?? true);
          setHasUrl(s.hasUrl ?? false);
          if (s.accountCreatedAt) {
            setAccountDate(new Date(s.accountCreatedAt).toISOString().slice(0, 10));
          }
        }
      })
      .catch(() => Alert.alert('Error', 'Failed to load your profile'))
      .finally(() => setFetching(false));
  }, [user]);

  const doLaunch = (source: 'camera' | 'library') => {
    setPickerVisible(false);
    const options = {
      mediaType: 'photo' as const,
      quality: 0.5 as const,
      maxWidth: 512,
      maxHeight: 512,
      includeBase64: true,
    };
    const launch = source === 'camera' ? launchCamera : launchImageLibrary;

    setTimeout(() => {
      try {
        launch(options, response => {
          if (response.didCancel || response.errorCode) return;
          const asset = response.assets?.[0];
          if (!asset?.base64) return;
          setUploading(true);
          const dataUri = `data:image/jpeg;base64,${asset.base64}`;
          setProfileImageUrl(dataUri);
          setUploading(false);
        });
      } catch {
        Alert.alert('Rebuild Required', 'Image picker needs a fresh APK build to work. All other features work normally.');
      }
    }, 300);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim())                                 e.name         = 'Required';
    if (!niche)                                       e.niche        = 'Required';
    if (!country)                                     e.country      = 'Required';
    if (!pricePerPost || isNaN(Number(pricePerPost))) e.pricePerPost = 'Enter a valid number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || !user) return;
    setLoading(true);
    try {
      const platforms: any = {};
      if (igUsername.trim()) {
        platforms.instagram = { username: igUsername.trim(), followers: Number(igFollowers) || 0, engagementRate: 0 };
      }
      if (ytChannel.trim()) {
        platforms.youtube = { channelName: ytChannel.trim(), subscribers: Number(ytSubs) || 0, avgViews: 0 };
      }

      const statsChanged = followers || following || posts || likes || accountDate || screenName;
      const socialStats = statsChanged ? {
        totalFollowers:   Number(followers) || 0,
        totalFollowing:   Number(following) || 0,
        totalPosts:       Number(posts)     || 0,
        totalLikes:       Number(likes)     || 0,
        accountCreatedAt: accountDate.trim() || undefined,
        isVerified,
        hasProfileImage:  hasProfileImg,
        hasDescription:   hasDesc,
        hasUrl,
        screenName:       screenName.trim() || undefined,
      } : undefined;

      await (updateCreator as any)(user.idToken, {
        name: name.trim(),
        niche,
        country,
        pricePerPost: Number(pricePerPost),
        profileImageUrl: profileImageUrl || null,
        ...(Object.keys(platforms).length > 0 && { platforms }),
        ...(socialStats && { socialStats }),
      });

      Alert.alert('Saved', 'Your profile has been updated.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  const pad = width * 0.05;

  if (fetching) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.container, { padding: pad, paddingBottom: 40 }]}
        keyboardShouldPersistTaps="handled">

        {/* ── Profile photo ──────────────────────────────────────── */}
        <View style={styles.photoCard}>
          <TouchableOpacity
            onPress={() => setPickerVisible(true)}
            disabled={uploading}
            activeOpacity={0.8}>
            {profileImageUrl ? (
              <View>
                <Image source={{ uri: profileImageUrl }} style={styles.avatar} />
                {/* Edit overlay */}
                <View style={styles.editOverlay}>
                  <Text style={styles.editOverlayText}>✏</Text>
                </View>
              </View>
            ) : (
              <View style={[styles.avatar, styles.avatarEmpty]}>
                {uploading
                  ? <ActivityIndicator color={COLORS.primary} size="large" />
                  : <>
                      <Text style={styles.avatarPlus}>+</Text>
                      <Text style={styles.avatarAddLabel}>Photo</Text>
                    </>
                }
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.photoInfo}>
            <Text style={styles.photoName}>{name || 'Your Name'}</Text>
            <TouchableOpacity
              onPress={() => setPickerVisible(true)}
              disabled={uploading}
              style={styles.changePhotoBtn}>
              {uploading
                ? <ActivityIndicator color={COLORS.primary} size="small" />
                : <Text style={styles.changePhotoText}>
                    {profileImageUrl ? 'Change Photo' : 'Add Profile Photo'}
                  </Text>
              }
            </TouchableOpacity>
            {profileImageUrl ? (
              <TouchableOpacity onPress={() => setProfileImageUrl('')}>
                <Text style={styles.removePhotoText}>Remove Photo</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <SectionCard title="Basic Information">
          <InputField label="Full Name"               value={name}         onChangeText={setName}         placeholder="Riya Sharma"  error={errors.name} />
          <SelectField label="Niche / Category"       value={niche}        options={NICHES}               onSelect={setNiche}        error={errors.niche} />
          <SelectField label="Country"                value={country}      options={COUNTRIES}            onSelect={setCountry}      error={errors.country} />
          <InputField  label="Price per Post (₹ / $)" value={pricePerPost} onChangeText={setPricePerPost} keyboardType="numeric" placeholder="5000" error={errors.pricePerPost} />
        </SectionCard>

        <SectionCard title="Platform Details">
          <Text style={styles.hint}>Leave blank if not applicable.</Text>
          <InputField label="Instagram Username"  value={igUsername}  onChangeText={setIgUsername}  placeholder="@riya_sharma" />
          <InputField label="Instagram Followers" value={igFollowers} onChangeText={setIgFollowers} keyboardType="numeric" placeholder="80000" />
          <InputField label="YouTube Channel"     value={ytChannel}   onChangeText={setYtChannel}   placeholder="Riya Sharma" />
          <InputField label="YouTube Subscribers" value={ytSubs}      onChangeText={setYtSubs}      keyboardType="numeric" placeholder="45000" />
        </SectionCard>

        <SectionCard title="Social Media Statistics">
          <Text style={styles.hint}>Update these to re-calculate your authenticity score.</Text>
          <InputField label="Total Followers"       value={followers}  onChangeText={setFollowers}  keyboardType="numeric" placeholder="85000" />
          <InputField label="Total Following"       value={following}  onChangeText={setFollowing}  keyboardType="numeric" placeholder="320" />
          <InputField label="Total Posts"           value={posts}      onChangeText={setPosts}      keyboardType="numeric" placeholder="1200" />
          <InputField label="Total Likes Given"     value={likes}      onChangeText={setLikes}      keyboardType="numeric" placeholder="62000" />
          <DateField  label="Account Created Date"  value={accountDate} onChangeText={setAccountDate} />
          <InputField label="Screen Name / Handle"  value={screenName} onChangeText={setScreenName} placeholder="riya_sharma" />
          <ToggleRow label="Verified account?"       value={isVerified}    onToggle={setIsVerified} />
          <ToggleRow label="Has profile picture?"     value={hasProfileImg} onToggle={setHasProfileImg} />
          <ToggleRow label="Has bio / description?"   value={hasDesc}       onToggle={setHasDesc} />
          <ToggleRow label="Has website link in bio?" value={hasUrl}        onToggle={setHasUrl} />
        </SectionCard>

        <TouchableOpacity
          style={[styles.saveBtn, loading && styles.btnDisabled]}
          onPress={handleSave}
          disabled={loading}>
          {loading
            ? <ActivityIndicator color={COLORS.white} />
            : <Text style={styles.saveText}>Save Changes</Text>
          }
        </TouchableOpacity>

      </ScrollView>

      {/* ── Photo source picker modal ──────────────────────────── */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerVisible(false)}>
        <TouchableOpacity
          style={picker.overlay}
          activeOpacity={1}
          onPress={() => setPickerVisible(false)}>
          <View style={picker.sheet}>
            <View style={picker.handle} />
            <Text style={picker.title}>Profile Photo</Text>
            <Text style={picker.subtitle}>Choose how to update your photo</Text>

            <TouchableOpacity style={picker.option} onPress={() => doLaunch('camera')}>
              <View style={picker.optionIcon}>
                <Text style={picker.optionEmoji}>📷</Text>
              </View>
              <View>
                <Text style={picker.optionLabel}>Take a Photo</Text>
                <Text style={picker.optionSub}>Use your camera</Text>
              </View>
            </TouchableOpacity>

            <View style={picker.divider} />

            <TouchableOpacity style={picker.option} onPress={() => doLaunch('library')}>
              <View style={picker.optionIcon}>
                <Text style={picker.optionEmoji}>🖼️</Text>
              </View>
              <View>
                <Text style={picker.optionLabel}>Choose from Gallery</Text>
                <Text style={picker.optionSub}>Pick an existing photo</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={picker.cancelBtn}
              onPress={() => setPickerVisible(false)}>
              <Text style={picker.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={card.container}>
      <Text style={card.title}>{title}</Text>
      {children}
    </View>
  );
}

function ToggleRow({ label, value, onToggle }: { label: string; value: boolean; onToggle: (v: boolean) => void }) {
  return (
    <View style={toggle.row}>
      <Text style={toggle.label}>{label}</Text>
      <Switch value={value} onValueChange={onToggle} trackColor={{ true: COLORS.authentic, false: COLORS.border }} thumbColor={COLORS.white} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex:             { flex: 1, backgroundColor: COLORS.background },
  center:           { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container:        {},
  hint:             { fontSize: 12, color: COLORS.textSub, marginBottom: 14, lineHeight: 18 },
  saveBtn:          { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  btnDisabled:      { opacity: 0.6 },
  saveText:         { color: COLORS.white, fontSize: 16, fontWeight: '700' },

  // Photo card
  photoCard:        { backgroundColor: COLORS.white, borderRadius: 16, padding: 20, marginBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 1, borderColor: COLORS.border },
  avatar:           { width: 80, height: 80, borderRadius: 40 },
  avatarEmpty:      { backgroundColor: COLORS.primary + '12', borderWidth: 2, borderColor: COLORS.primary + '40', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' },
  avatarPlus:       { fontSize: 28, color: COLORS.primary, lineHeight: 32 },
  avatarAddLabel:   { fontSize: 11, color: COLORS.primary, fontWeight: '600' },
  editOverlay:      { position: 'absolute', bottom: 0, right: 0, width: 26, height: 26, borderRadius: 13, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: COLORS.white },
  editOverlayText:  { fontSize: 12, color: COLORS.white },
  photoInfo:        { flex: 1 },
  photoName:        { fontSize: 16, fontWeight: '700', color: COLORS.primary, marginBottom: 6 },
  changePhotoBtn:   { marginBottom: 4 },
  changePhotoText:  { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  removePhotoText:  { fontSize: 13, color: COLORS.inauthentic, marginTop: 4 },
});

const card = StyleSheet.create({
  container: { backgroundColor: COLORS.white, borderRadius: 14, padding: 18, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 2 },
  title:     { fontSize: 15, fontWeight: '700', color: COLORS.primary, marginBottom: 14 },
});

const toggle = StyleSheet.create({
  row:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  label: { fontSize: 14, color: COLORS.text, flex: 1 },
});

const picker = StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: '#00000060', justifyContent: 'flex-end' },
  sheet:       { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingBottom: 36, paddingTop: 12 },
  handle:      { width: 40, height: 4, backgroundColor: COLORS.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  title:       { fontSize: 17, fontWeight: '800', color: COLORS.primary, textAlign: 'center', marginBottom: 4 },
  subtitle:    { fontSize: 13, color: COLORS.textSub, textAlign: 'center', marginBottom: 24 },
  option:      { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14 },
  optionIcon:  { width: 48, height: 48, borderRadius: 14, backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  optionEmoji: { fontSize: 22 },
  optionLabel: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  optionSub:   { fontSize: 12, color: COLORS.textSub, marginTop: 2 },
  divider:     { height: 1, backgroundColor: COLORS.border, marginLeft: 64 },
  cancelBtn:   { marginTop: 16, backgroundColor: COLORS.surface, borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  cancelText:  { fontSize: 15, fontWeight: '700', color: COLORS.text },
});
