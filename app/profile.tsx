import React, { useMemo, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  TextInput,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInUp, FadeIn, ZoomIn } from 'react-native-reanimated';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../src/theme';
import { useLanguage } from '../src/components/lib/LanguageContext';
import { useBookStore } from '../src/components/store/useBookStore';
import { CustomBarChart } from '../src/components/CustomBarChart';
import { ZelligePattern } from '../src/components/ZelligePattern';
import { ProgressRing } from '../src/components/ProgressRing';

// ─── Annual Reading Goal (hardcoded target, could be made editable later) ───
const READING_GOAL = 24;

// ─── Achievement definitions ─────────────────────────────────────────────────
interface Achievement {
  id: string;
  icon: string;
  color: string;
  titleKey: string;
  descKey: string;
  unlocked: (booksRead: number, streak: number, totalMins: number) => boolean;
}

const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_book',
    icon: '📖',
    color: Colors.zellige,
    titleKey: 'achievementFirstBook',
    descKey: 'achievementFirstBookDesc',
    unlocked: (b) => b >= 1,
  },
  {
    id: 'week_streak',
    icon: '🔥',
    color: Colors.terracotta,
    titleKey: 'achievementWeekStreak',
    descKey: 'achievementWeekStreakDesc',
    unlocked: (_, s) => s >= 7,
  },
  {
    id: 'night_owl',
    icon: '🦉',
    color: Colors.primaryDark,
    titleKey: 'achievementNightOwl',
    descKey: 'achievementNightOwlDesc',
    unlocked: (b) => b >= 5,
  },
  {
    id: 'bookworm',
    icon: '🐛',
    color: Colors.success,
    titleKey: 'achievementBookworm',
    descKey: 'achievementBookwormDesc',
    unlocked: (b) => b >= 10,
  },
  {
    id: 'speed_reader',
    icon: '⚡',
    color: Colors.star,
    titleKey: 'achievementSpeedReader',
    descKey: 'achievementSpeedReaderDesc',
    unlocked: (_, __, m) => m >= 100,
  },
  {
    id: 'scholar',
    icon: '🎓',
    color: Colors.terracottaDark,
    titleKey: 'achievementScholar',
    descKey: 'achievementScholarDesc',
    unlocked: (_, __, m) => m >= 500,
  },
];

// ─── Star Rating Display ──────────────────────────────────────────────────────
const StarRating = ({ rating }: { rating: number }) => (
  <View style={{ flexDirection: 'row', gap: 2 }}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Ionicons
        key={i}
        name={i <= rating ? 'star' : 'star-outline'}
        size={12}
        color={i <= rating ? Colors.star : Colors.starEmpty}
      />
    ))}
  </View>
);

// ─── Section Header ───────────────────────────────────────────────────────────
const SectionHeader = ({
  title,
  textAlign,
}: {
  title: string;
  textAlign: 'left' | 'right';
}) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionAccent} />
    <Text style={[styles.sectionTitle, { textAlign }]}>{title}</Text>
  </View>
);

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const { t, textAlign, isRTL, locale, setLanguage, flexDirection } =
    useLanguage();
  const { profile, setProfile, readingSessions, books } = useBookStore();

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [tempName, setTempName] = useState(profile.name);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const nameInputRef = useRef<TextInput>(null);

  // ── Language cycling ────────────────────────────────────────────────────────
  const toggleLanguage = () => {
    const nextLang =
      locale === 'en' ? 'ar' : locale === 'ar' ? 'fr' : 'en';
    setLanguage(nextLang);
  };

  // ── Avatar picker ───────────────────────────────────────────────────────────
  const handlePickImage = async () => {
    Alert.alert(t('takePhoto'), t('chooseGallery'), [
      {
        text: t('takePhoto'),
        onPress: async () => {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) {
            Alert.alert(t('permissionRequired'), 'Camera access is required!');
            return;
          }
          const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.6,
          });
          if (!result.canceled) {
            setProfile(profile.name, result.assets[0].uri);
          }
        },
      },
      {
        text: t('chooseGallery'),
        onPress: async () => {
          const result = await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.6,
          });
          if (!result.canceled) {
            setProfile(profile.name, result.assets[0].uri);
          }
        },
      },
      { text: t('buttonCancel'), style: 'cancel' },
    ]);
  };

  // ── Name save ───────────────────────────────────────────────────────────────
  const handleSaveName = () => {
    const trimmed = tempName.trim();
    if (trimmed.length > 0) {
      setProfile(trimmed, profile.avatarUri);
    }
    setEditModalVisible(false);
  };

  // ── Stats computation ────────────────────────────────────────────────────────
  const {
    streak,
    chartData,
    totalReadingTime,
    totalBooksRead,
    avgDailyMinutes,
  } = useMemo(() => {
    // Streak
    let currentStreak = 0;
    const sortedSessions = [...readingSessions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const uniqueDates = Array.from(
      new Set(sortedSessions.map((s) => new Date(s.date).toISOString().split('T')[0]))
    );
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (uniqueDates.includes(today) || uniqueDates.includes(yesterday)) {
      currentStreak = 1;
      let checkDate = new Date(uniqueDates[0]);
      for (let i = 1; i < uniqueDates.length; i++) {
        const d = new Date(uniqueDates[i]);
        const diffDays = Math.floor((checkDate.getTime() - d.getTime()) / 86400000);
        if (diffDays === 1) {
          currentStreak++;
          checkDate = d;
        } else break;
      }
    }

    // Chart (last 7 days)
    const enDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const arDays = ['أحد', 'إثن', 'ثلث', 'أرب', 'خمس', 'جمع', 'سبت'];
    const frDays = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    const days = locale === 'ar' ? arDays : locale === 'fr' ? frDays : enDays;

    const cData = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const dateStr = d.toISOString().split('T')[0];
      const minutesOnDay = readingSessions
        .filter((s) => s.date.startsWith(dateStr))
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      cData.push({ label: days[d.getDay()], value: minutesOnDay });
    }

    const totalTime = readingSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const booksReadCount = books.filter((b) => b.progress >= 100).length;

    // Average daily minutes (over last 30 days that had sessions)
    const daysWithSessions = uniqueDates.length || 1;
    const avgDaily = Math.round(totalTime / Math.max(daysWithSessions, 1));

    return {
      streak: currentStreak,
      chartData: cData,
      totalReadingTime: totalTime,
      totalBooksRead: booksReadCount,
      avgDailyMinutes: avgDaily,
    };
  }, [readingSessions, books, locale]);

  const recentSessions = [...readingSessions].reverse().slice(0, 5);

  // Top rated books (rating >= 4, sorted desc)
  const topRatedBooks = [...books]
    .filter((b) => b.rating >= 4)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3);

  // Goal progress
  const goalProgress = Math.min(totalBooksRead / READING_GOAL, 1);

  // Initials for avatar placeholder
  const initials = profile.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  // Current language label
  const langLabel =
    locale === 'en' ? t('english') : locale === 'ar' ? t('arabic') : t('french');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ─────────────────── HEADER ─────────────────── */}
        <Animated.View entering={FadeIn.duration(500)} style={styles.header}>
          <ZelligePattern />

          {/* Avatar */}
          <TouchableOpacity onPress={handlePickImage} style={styles.avatarWrapper}>
            <View style={styles.avatarRing}>
              {profile.avatarUri ? (
                <Image source={{ uri: profile.avatarUri }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.initialsText}>{initials}</Text>
                </View>
              )}
            </View>
            <View style={styles.editBadge}>
              <Ionicons name="camera" size={14} color={Colors.surface} />
            </View>
          </TouchableOpacity>

          {/* Name row */}
          <View style={[styles.nameRow, { flexDirection }]}>
            <Text style={[styles.profileName, { textAlign }]}>{profile.name}</Text>
            <TouchableOpacity
              onPress={() => {
                setTempName(profile.name);
                setEditModalVisible(true);
              }}
              style={styles.editNameBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="pencil" size={16} color={Colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.badgeRow, { flexDirection }]}>
            <View style={styles.roleBadge}>
              <Ionicons name="book" size={12} color={Colors.surface} />
              <Text style={styles.roleBadgeText}>{t('activeReader')}</Text>
            </View>
            <View style={styles.langBadge}>
              <Text style={styles.langBadgeText}>{langLabel}</Text>
            </View>
          </View>
        </Animated.View>

        {/* ─────────────────── 4 STAT CARDS ─────────────────── */}
        <Animated.View
          entering={FadeInUp.delay(150).duration(500)}
          style={styles.statsGrid}
        >
          <StatCard
            icon="flame"
            iconColor={Colors.terracotta}
            value={String(streak)}
            label={t('dayStreak')}
            bgColor="#FFF5F0"
            delay={0}
          />
          <StatCard
            icon="book"
            iconColor={Colors.primary}
            value={String(totalBooksRead)}
            label={t('booksRead')}
            bgColor="#F0FBF6"
            delay={100}
          />
          <StatCard
            icon="time"
            iconColor={Colors.zellige}
            value={`${totalReadingTime}`}
            label={t('readingTime')}
            bgColor="#F0F3FF"
            delay={200}
          />
          <StatCard
            icon="trending-up"
            iconColor={Colors.star}
            value={`${avgDailyMinutes}`}
            label={t('avgDaily')}
            bgColor="#FFFBF0"
            delay={300}
          />
        </Animated.View>

        {/* ─────────────────── ANNUAL READING GOAL ─────────────────── */}
        <Animated.View
          entering={FadeInUp.delay(250).duration(500)}
          style={styles.section}
        >
          <SectionHeader title={t('annualChallenge')} textAlign={textAlign} />
          <View style={styles.goalCard}>
            <ProgressRing
              progress={goalProgress}
              size={120}
              strokeWidth={10}
              color={Colors.primary}
              backgroundColor={Colors.sandDark}
            >
              <View style={styles.goalRingInner}>
                <Text style={styles.goalRingValue}>{totalBooksRead}</Text>
                <Text style={styles.goalRingOf}>/ {READING_GOAL}</Text>
              </View>
            </ProgressRing>
            <View style={[styles.goalInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={[styles.goalTitle, { textAlign }]}>{t('readingGoal')}</Text>
              <Text style={[styles.goalSubtitle, { textAlign }]}>
                {totalBooksRead} {t('of')} {READING_GOAL} {t('booksTarget')}
              </Text>
              <View style={styles.goalProgressBar}>
                <View
                  style={[
                    styles.goalProgressFill,
                    { width: `${Math.min(goalProgress * 100, 100)}%` },
                  ]}
                />
              </View>
              <Text style={[styles.goalPct, { textAlign }]}>
                {Math.round(goalProgress * 100)}% {locale === 'fr' ? 'accompli' : locale === 'ar' ? 'مكتمل' : 'complete'}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* ─────────────────── WEEKLY ACTIVITY CHART ─────────────────── */}
        <Animated.View
          entering={FadeInUp.delay(350).duration(500)}
          style={styles.section}
        >
          <SectionHeader title={t('readingActivityThisWeek')} textAlign={textAlign} />
          <View style={styles.card}>
            <CustomBarChart data={chartData} height={110} color={Colors.primary} />
          </View>
        </Animated.View>

        {/* ─────────────────── ACHIEVEMENTS ─────────────────── */}
        <Animated.View
          entering={FadeInUp.delay(450).duration(500)}
          style={styles.section}
        >
          <SectionHeader title={t('achievements')} textAlign={textAlign} />
          <View style={styles.achievementsGrid}>
            {ACHIEVEMENTS.map((ach, idx) => {
              const isUnlocked = ach.unlocked(totalBooksRead, streak, totalReadingTime);
              return (
                <Animated.View
                  key={ach.id}
                  entering={ZoomIn.delay(idx * 80).duration(400)}
                  style={[
                    styles.achievementCard,
                    !isUnlocked && styles.achievementLocked,
                  ]}
                >
                  <View
                    style={[
                      styles.achievementIconWrap,
                      { backgroundColor: isUnlocked ? ach.color + '22' : Colors.sandLight },
                    ]}
                  >
                    <Text style={[styles.achievementEmoji, !isUnlocked && { opacity: 0.35 }]}>
                      {ach.icon}
                    </Text>
                    {isUnlocked && (
                      <View style={[styles.achievementCheck, { backgroundColor: ach.color }]}>
                        <Ionicons name="checkmark" size={8} color="#fff" />
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.achievementTitle,
                      !isUnlocked && { color: Colors.textTertiary },
                    ]}
                    numberOfLines={1}
                  >
                    {t(ach.titleKey as any)}
                  </Text>
                  <Text style={styles.achievementDesc} numberOfLines={2}>
                    {t(ach.descKey as any)}
                  </Text>
                </Animated.View>
              );
            })}
          </View>
        </Animated.View>

        {/* ─────────────────── TOP RATED BOOKS ─────────────────── */}
        <Animated.View
          entering={FadeInUp.delay(550).duration(500)}
          style={styles.section}
        >
          <SectionHeader title={t('topRatedBooks')} textAlign={textAlign} />
          {topRatedBooks.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="star-outline" size={40} color={Colors.sandDark} />
              <Text style={styles.emptyStateText}>{t('noTopBooks')}</Text>
            </View>
          ) : (
            topRatedBooks.map((book, i) => (
              <Animated.View
                key={book.id}
                entering={FadeInUp.delay(i * 80).duration(400)}
                style={[styles.topBookItem, { flexDirection }]}
              >
                <View style={[styles.bookRankBadge, { backgroundColor: i === 0 ? Colors.star : i === 1 ? Colors.sandDark : Colors.cardBorder }]}>
                  <Text style={styles.bookRankText}>{i + 1}</Text>
                </View>
                <View style={[styles.bookInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                  <Text style={[styles.bookTitle, { textAlign }]} numberOfLines={1}>
                    {book.title}
                  </Text>
                  <Text style={[styles.bookAuthor, { textAlign }]}>{book.author}</Text>
                  <StarRating rating={book.rating} />
                </View>
                <View style={styles.bookProgressPill}>
                  <Text style={styles.bookProgressText}>{book.progress}%</Text>
                </View>
              </Animated.View>
            ))
          )}
        </Animated.View>

        {/* ─────────────────── RECENT HISTORY ─────────────────── */}
        <Animated.View
          entering={FadeInUp.delay(650).duration(500)}
          style={styles.section}
        >
          <SectionHeader title={t('recentHistory')} textAlign={textAlign} />
          {recentSessions.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="journal-outline" size={40} color={Colors.sandDark} />
              <Text style={styles.emptyStateText}>{t('noRecentReading')}</Text>
            </View>
          ) : (
            recentSessions.map((session, i) => {
              const book = books.find((b) => b.id === session.bookId);
              const d = new Date(session.date);
              const dateStr = d.toLocaleDateString(
                locale === 'ar' ? 'ar-MA' : locale === 'fr' ? 'fr-FR' : 'en-GB',
                { day: 'numeric', month: 'short' }
              );
              return (
                <View
                  key={session.id}
                  style={[styles.historyItem, { flexDirection }]}
                >
                  <View style={styles.historyIconWrap}>
                    <Ionicons name="book-outline" size={22} color={Colors.primary} />
                  </View>
                  <View style={[styles.historyInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                    <Text style={[styles.historyBookTitle, { textAlign }]} numberOfLines={1}>
                      {book?.title || '—'}
                    </Text>
                    <Text style={[styles.historyDate, { textAlign }]}>{dateStr}</Text>
                  </View>
                  <View style={styles.durationPill}>
                    <Ionicons name="time-outline" size={12} color={Colors.surface} />
                    <Text style={styles.durationText}>
                      {session.durationMinutes} {t('minutesShort')}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </Animated.View>

        {/* ─────────────────── SETTINGS ─────────────────── */}
        <Animated.View
          entering={FadeInUp.delay(750).duration(500)}
          style={[styles.section, { marginBottom: 32 }]}
        >
          <SectionHeader title={t('settings')} textAlign={textAlign} />
          <View style={styles.settingsCard}>
            {/* Language */}
            <TouchableOpacity
              style={[styles.settingRow, { flexDirection }]}
              onPress={toggleLanguage}
            >
              <View style={[styles.settingIconWrap, { backgroundColor: Colors.primary + '18' }]}>
                <Ionicons name="language" size={20} color={Colors.primary} />
              </View>
              <View style={[styles.settingInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.settingTitle, { textAlign }]}>{t('changeLanguage')}</Text>
                <Text style={[styles.settingDesc, { textAlign }]}>{langLabel}</Text>
              </View>
              <Ionicons
                name={isRTL ? 'chevron-back' : 'chevron-forward'}
                size={18}
                color={Colors.textTertiary}
              />
            </TouchableOpacity>

            <View style={styles.settingDivider} />

            {/* Notifications */}
            <View style={[styles.settingRow, { flexDirection }]}>
              <View style={[styles.settingIconWrap, { backgroundColor: Colors.zellige + '18' }]}>
                <Ionicons name="notifications" size={20} color={Colors.zellige} />
              </View>
              <View style={[styles.settingInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.settingTitle, { textAlign }]}>{t('notifications')}</Text>
                <Text style={[styles.settingDesc, { textAlign }]}>{t('notificationsDesc')}</Text>
              </View>
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: Colors.sandDark, true: Colors.primaryLight }}
                thumbColor={notificationsEnabled ? Colors.primary : Colors.textTertiary}
                ios_backgroundColor={Colors.sandDark}
              />
            </View>

            <View style={styles.settingDivider} />

            {/* Privacy */}
            <TouchableOpacity style={[styles.settingRow, { flexDirection }]}>
              <View style={[styles.settingIconWrap, { backgroundColor: Colors.terracotta + '18' }]}>
                <Ionicons name="shield-checkmark" size={20} color={Colors.terracotta} />
              </View>
              <View style={[styles.settingInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.settingTitle, { textAlign }]}>{t('privacy')}</Text>
                <Text style={[styles.settingDesc, { textAlign }]}>{t('privacyDesc')}</Text>
              </View>
              <Ionicons
                name={isRTL ? 'chevron-back' : 'chevron-forward'}
                size={18}
                color={Colors.textTertiary}
              />
            </TouchableOpacity>

            <View style={styles.settingDivider} />

            {/* About */}
            <TouchableOpacity style={[styles.settingRow, { flexDirection }]}>
              <View style={[styles.settingIconWrap, { backgroundColor: Colors.star + '22' }]}>
                <Ionicons name="information-circle" size={20} color={Colors.star} />
              </View>
              <View style={[styles.settingInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.settingTitle, { textAlign }]}>{t('aboutApp')}</Text>
                <Text style={[styles.settingDesc, { textAlign }]}>{t('aboutAppDesc')}</Text>
              </View>
              <Ionicons
                name={isRTL ? 'chevron-back' : 'chevron-forward'}
                size={18}
                color={Colors.textTertiary}
              />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>

      {/* ─────────────────── EDIT NAME MODAL ─────────────────── */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View entering={ZoomIn.duration(250)} style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('editName')}</Text>
            <TextInput
              ref={nameInputRef}
              style={[
                styles.nameInput,
                { textAlign, writingDirection: isRTL ? 'rtl' : 'ltr' },
              ]}
              value={tempName}
              onChangeText={setTempName}
              placeholder={t('enterYourName')}
              placeholderTextColor={Colors.textTertiary}
              autoFocus
              maxLength={40}
              returnKeyType="done"
              onSubmitEditing={handleSaveName}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>{t('buttonCancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveName}>
                <Text style={styles.modalSaveText}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Inline StatCard subcomponent ────────────────────────────────────────────
function StatCard({
  icon,
  iconColor,
  value,
  label,
  bgColor,
  delay,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  value: string;
  label: string;
  bgColor: string;
  delay: number;
}) {
  return (
    <Animated.View
      entering={ZoomIn.delay(delay).duration(400)}
      style={[styles.statCard, { backgroundColor: bgColor }]}
    >
      <View style={[styles.statIconWrap, { backgroundColor: iconColor + '20' }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 24,
  },

  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 28,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
    overflow: 'hidden',
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 14,
  },
  avatarRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 3,
    borderColor: Colors.primary,
    padding: 3,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    fontSize: 36,
    fontWeight: '700',
    color: Colors.surface,
    letterSpacing: 1,
  },
  editBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: Colors.primary,
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: Colors.surface,
  },
  nameRow: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  profileName: {
    ...Typography.title,
    fontSize: 24,
    color: Colors.textPrimary,
  },
  editNameBtn: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: Colors.primary + '15',
  },
  badgeRow: {
    gap: 8,
    alignItems: 'center',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  roleBadgeText: {
    ...Typography.caption,
    color: Colors.surface,
    fontWeight: '600',
  },
  langBadge: {
    backgroundColor: Colors.sandLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  langBadgeText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '500',
  },

  // ── Stats Grid ───────────────────────────────────────────────────────────────
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: '40%',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.6,
    shadowRadius: 6,
    elevation: 2,
  },
  statIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    ...Typography.title,
    fontSize: 22,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  statLabel: {
    ...Typography.caption,
    color: Colors.textTertiary,
    textAlign: 'center',
  },

  // ── Sections ─────────────────────────────────────────────────────────────────
  section: {
    paddingHorizontal: 16,
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  sectionAccent: {
    width: 4,
    height: 20,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  sectionTitle: {
    ...Typography.subtitle,
    color: Colors.textPrimary,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 2,
  },

  // ── Goal Card ─────────────────────────────────────────────────────────────────
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 2,
  },
  goalRingInner: {
    alignItems: 'center',
  },
  goalRingValue: {
    ...Typography.title,
    fontSize: 26,
    color: Colors.textPrimary,
  },
  goalRingOf: {
    ...Typography.caption,
    color: Colors.textTertiary,
  },
  goalInfo: {
    flex: 1,
    gap: 6,
  },
  goalTitle: {
    ...Typography.subtitle,
    color: Colors.textPrimary,
  },
  goalSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  goalProgressBar: {
    height: 8,
    backgroundColor: Colors.sandDark,
    borderRadius: 4,
    overflow: 'hidden',
    width: '100%',
  },
  goalProgressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  goalPct: {
    ...Typography.captionMedium,
    color: Colors.primary,
    fontWeight: '700',
  },

  // ── Achievements ─────────────────────────────────────────────────────────────
  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  achievementCard: {
    flex: 1,
    minWidth: '28%',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 2,
  },
  achievementLocked: {
    opacity: 0.7,
    backgroundColor: Colors.sandLight,
  },
  achievementIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    position: 'relative',
  },
  achievementEmoji: {
    fontSize: 26,
  },
  achievementCheck: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  achievementTitle: {
    ...Typography.captionMedium,
    color: Colors.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 2,
  },
  achievementDesc: {
    ...Typography.caption,
    color: Colors.textTertiary,
    textAlign: 'center',
    fontSize: 10,
    lineHeight: 14,
  },

  // ── Top Rated Books ───────────────────────────────────────────────────────────
  topBookItem: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 1,
    gap: 12,
  },
  bookRankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookRankText: {
    ...Typography.captionMedium,
    color: Colors.surface,
    fontWeight: '800',
  },
  bookInfo: {
    flex: 1,
    gap: 3,
  },
  bookTitle: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  bookAuthor: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  bookProgressPill: {
    backgroundColor: Colors.primaryLight + '22',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.primary + '30',
  },
  bookProgressText: {
    ...Typography.caption,
    color: Colors.primary,
    fontWeight: '700',
  },

  // ── History ───────────────────────────────────────────────────────────────────
  historyItem: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 1,
    gap: 12,
  },
  historyIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyInfo: {
    flex: 1,
    gap: 3,
  },
  historyBookTitle: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  historyDate: {
    ...Typography.caption,
    color: Colors.textTertiary,
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  durationText: {
    ...Typography.caption,
    color: Colors.surface,
    fontWeight: '600',
  },

  // ── Settings Card ─────────────────────────────────────────────────────────────
  settingsCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  settingRow: {
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  settingIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingInfo: {
    flex: 1,
    gap: 2,
  },
  settingTitle: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  settingDesc: {
    ...Typography.caption,
    color: Colors.textTertiary,
  },
  settingDivider: {
    height: 1,
    backgroundColor: Colors.cardBorder,
    marginHorizontal: 16,
  },

  // ── Empty States ──────────────────────────────────────────────────────────────
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderStyle: 'dashed',
    gap: 10,
  },
  emptyStateText: {
    ...Typography.body,
    color: Colors.textTertiary,
    textAlign: 'center',
  },

  // ── Edit Name Modal ───────────────────────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(44,36,23,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  modalCard: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 20,
  },
  modalTitle: {
    ...Typography.subtitle,
    color: Colors.textPrimary,
    marginBottom: 16,
    textAlign: 'center',
  },
  nameInput: {
    height: 52,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    ...Typography.body,
    color: Colors.textPrimary,
    backgroundColor: Colors.sandLight,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.sandLight,
  },
  modalCancelText: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  modalSaveBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primary,
  },
  modalSaveText: {
    ...Typography.bodyMedium,
    color: Colors.surface,
    fontWeight: '700',
  },
});
