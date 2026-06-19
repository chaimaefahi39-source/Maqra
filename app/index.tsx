import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  ListRenderItemInfo,
  Modal,
  Image,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius } from '../src/theme';
import { ProgressRing } from '../src/components/ProgressRing';
import { StatCard } from '../src/components/StatCard';
import { BookCard } from '../src/components/BookCard';
import { SearchBar } from '../src/components/SearchBar';
import { FilterChip } from '../src/components/FilterChip';
import { useLanguage } from '../src/components/lib/LanguageContext';
import { Locale } from '../src/components/lib/i18n';
import { useBookStore, Book } from '../src/components/store/useBookStore';

const FILTERS_KEYS = ['filterAll', 'filterReading', 'filterCompleted', 'filterWantToRead'] as const;

// ─── Screen ───────────────────────────────────────────────────────
export default function DashboardScreen() {
  // Navigation / Modal States
  const [isLangModalVisible, setLangModalVisible] = useState(false);
  const [isAddModalVisible, setAddModalVisible] = useState(false);

  // Add Book Form States
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newRating, setNewRating] = useState(5);
  const [newProgress, setNewProgress] = useState('0');
  const [newCoverUri, setNewCoverUri] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<{ title?: string; author?: string }>({});

  const { 
    locale, 
    setLanguage, 
    t, 
    tBook, 
    isRTL, 
    flexDirection, 
    textAlign 
  } = useLanguage();

  // Zustand Store binding
  const {
    books,
    searchQuery,
    selectedFilter,
    addBook,
    setSearchQuery,
    setSelectedFilter,
  } = useBookStore();

  const handleSelectLanguage = async (lang: Locale) => {
    await setLanguage(lang);
    setLangModalVisible(false);
  };

  const handleOpenAddModal = () => {
    setNewTitle('');
    setNewAuthor('');
    setNewRating(5);
    setNewProgress('0');
    setNewCoverUri(null);
    setFormErrors({});
    setAddModalVisible(true);
  };

  const handlePickCover = () => {
    const launchGallery = async () => {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [2, 3],
        quality: 0.7,
      });
      if (!result.canceled) setNewCoverUri(result.assets[0].uri);
    };

    const launchCamera = async () => {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [2, 3],
        quality: 0.7,
      });
      if (!result.canceled) setNewCoverUri(result.assets[0].uri);
    };

    Alert.alert(
      t('bookCover'),
      '',
      [
        { text: t('takePhoto'), onPress: launchCamera },
        { text: t('chooseGallery'), onPress: launchGallery },
        { text: t('buttonCancel'), style: 'cancel' },
      ]
    );
  };

  const handleAddBook = () => {
    const errors: { title?: string; author?: string } = {};
    if (!newTitle.trim()) {
      errors.title = t('errorTitleRequired');
    }
    if (!newAuthor.trim()) {
      errors.author = t('errorAuthorRequired');
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    // Progress validation
    let prog = parseInt(newProgress, 10);
    if (isNaN(prog)) prog = 0;
    prog = Math.min(Math.max(prog, 0), 100);

    addBook(newTitle.trim(), newAuthor.trim(), newRating, prog, newCoverUri);
    setAddModalVisible(false);
  };

  // Dynamically filter books based on store states and current language translations
  const filteredBooks = books.filter((book) => {
    // 1. Category Filtering
    if (selectedFilter === 'filterReading') {
      if (book.progress <= 0 || book.progress >= 100) return false;
    } else if (selectedFilter === 'filterCompleted') {
      if (book.progress < 100) return false;
    } else if (selectedFilter === 'filterWantToRead') {
      if (book.progress > 0) return false;
    }

    // 2. Search Query Filtering (localized titles / authors)
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      // Search matches translations where possible, otherwise uses raw values
      const localizedTitle = (tBook(book.id, 'title') || book.title).toLowerCase();
      const localizedAuthor = (tBook(book.id, 'author') || book.author).toLowerCase();
      return localizedTitle.includes(query) || localizedAuthor.includes(query);
    }

    return true;
  });

  const renderBookItem = ({ item, index }: ListRenderItemInfo<Book>) => (
    <Animated.View entering={FadeInUp.delay(index * 100).duration(400)}>
      <BookCard
        title={tBook(item.id, 'title') || item.title}
        author={tBook(item.id, 'author') || item.author}
        rating={item.rating}
        progress={item.progress}
        coverUri={item.coverUri ?? undefined}
      />
    </Animated.View>
  );

  const keyExtractor = (item: Book) => item.id;

  // Compute stats dynamically from the actual books array
  const totalBooks = books.length;
  const completedBooksCount = books.filter((b) => b.progress === 100).length;
  // Estimate pages: progress * 3 pages (just a mock multiplier)
  const totalPagesRead = books.reduce((acc, b) => acc + Math.round(b.progress * 2.5), 0);

  const ListHeader = (
    <Animated.View entering={FadeIn.duration(600)}>
      {/* ── Header ─────────────────────────────────────────── */}
      <View style={[styles.header, { flexDirection }]}>
        <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start', flex: 1 }}>
          <Text style={[styles.greeting, { textAlign }]}>{t('appName')}</Text>
          <Text style={[styles.subGreeting, { textAlign }]}>{t('subGreeting')}</Text>
        </View>
        <TouchableOpacity 
          style={[styles.langButton, { flexDirection }]} 
          activeOpacity={0.7}
          onPress={() => setLangModalVisible(true)}
        >
          <Ionicons name="globe-outline" size={20} color={Colors.textSecondary} />
          <Text style={styles.langText}>{locale.toUpperCase()}</Text>
        </TouchableOpacity>
      </View>

      {/* ── Annual Reading Goal (Moroccan Zellige & Majorelle Design) ── */}
      <View style={styles.goalCard}>
        <Image
          source={require('../assets/images/zellige_pattern.png')}
          style={styles.zelligeBackground}
          resizeMode="cover"
        />
        <View style={styles.overlay} />
        
        <View style={[styles.goalContent, { flexDirection }]}>
          <View style={[styles.goalTextContainer, { 
            marginEnd: isRTL ? 0 : Spacing.base,
            marginStart: isRTL ? Spacing.base : 0,
            alignItems: isRTL ? 'flex-end' : 'flex-start'
          }]}>
            <Text style={[styles.goalLabel, { textAlign }]}>{t('annualGoal')}</Text>
            <Text style={[styles.goalTitle, { textAlign }]}>{t('challengeTitle')}</Text>
            <Text style={[styles.goalDescription, { textAlign }]}>
              {t('challengeDescription')}
            </Text>
          </View>
          <ProgressRing 
            progress={totalBooks > 0 ? completedBooksCount / 25 : 0.0} 
            size={100} 
            strokeWidth={6} 
            color={Colors.terracotta} 
            backgroundColor="rgba(255,255,255,0.2)"
          >
            <Text style={styles.goalNumber}>{completedBooksCount}</Text>
            <Text style={styles.goalDenominator}>{t('of')} 25</Text>
          </ProgressRing>
        </View>
      </View>

      {/* ── Quick Stats ────────────────────────────────────── */}
      <View style={[styles.statsRow, { flexDirection }]}>
        <StatCard
          icon="book"
          value={String(totalBooks)}
          label={t('booksRead')}
          iconColor={Colors.primary}
          iconBackgroundColor={Colors.sand}
        />
        <StatCard
          icon="document-text"
          value={totalPagesRead.toLocaleString()}
          label={t('pages')}
          iconColor={Colors.terracotta}
          iconBackgroundColor="#FDF0E9"
        />
        <StatCard
          icon="flame"
          value="14"
          label={t('dayStreak')}
          iconColor={Colors.zellige}
          iconBackgroundColor="#E8F4F8"
        />
      </View>

      {/* ── Search Bar ─────────────────────────────────────── */}
      <View style={styles.searchContainer}>
        <SearchBar 
          placeholder={t('searchPlaceholder')} 
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* ── Filter Chips ───────────────────────────────────── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.chipsContainer, { flexDirection }]}
        style={styles.chipsScroll}
      >
        {FILTERS_KEYS.map((filterKey) => (
          <FilterChip 
            key={filterKey} 
            label={t(filterKey)} 
            isActive={selectedFilter === filterKey} 
            onPress={() => setSelectedFilter(filterKey)}
          />
        ))}
      </ScrollView>

      {/* ── Section Title ──────────────────────────────────── */}
      <View style={[styles.sectionHeader, { flexDirection }]}>
        <Text style={styles.sectionTitle}>{t('sectionMyBooks')}</Text>
        <TouchableOpacity activeOpacity={0.7}>
          <Text style={styles.seeAll}>{t('seeAll')}</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <FlatList
        data={filteredBooks}
        renderItem={renderBookItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={ListHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* ── Floating Action Button (FAB) for adding new books ── */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={handleOpenAddModal}
      >
        <Ionicons name="add" size={28} color={Colors.textOnPrimary} />
      </TouchableOpacity>

      {/* ── Language Picker Modal ─────────────────────────── */}
      <Modal
        visible={isLangModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLangModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setLangModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('changeLanguage')}</Text>
            
            <TouchableOpacity 
              style={[styles.modalOption, locale === 'en' && styles.modalOptionActive]} 
              onPress={() => handleSelectLanguage('en')}
            >
              <Text style={[styles.modalOptionText, locale === 'en' && styles.modalOptionTextActive]}>
                {t('english')}
              </Text>
              {locale === 'en' && <Ionicons name="checkmark" size={20} color={Colors.primary} />}
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.modalOption, locale === 'ar' && styles.modalOptionActive]} 
              onPress={() => handleSelectLanguage('ar')}
            >
              <Text style={[styles.modalOptionText, locale === 'ar' && styles.modalOptionTextActive]}>
                {t('arabic')}
              </Text>
              {locale === 'ar' && <Ionicons name="checkmark" size={20} color={Colors.primary} />}
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.modalOption, locale === 'fr' && styles.modalOptionActive]} 
              onPress={() => handleSelectLanguage('fr')}
            >
              <Text style={[styles.modalOptionText, locale === 'fr' && styles.modalOptionTextActive]}>
                {t('french')}
              </Text>
              {locale === 'fr' && <Ionicons name="checkmark" size={20} color={Colors.primary} />}
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.modalCloseButton} 
              onPress={() => setLangModalVisible(false)}
            >
              <Text style={styles.modalCloseButtonText}>{t('confirm')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ── Add Book Modal (Slide-up Bottom Sheet Layout) ── */}
      <Modal
        visible={isAddModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity 
            style={styles.dismissOverlay} 
            activeOpacity={1} 
            onPress={() => setAddModalVisible(false)}
          />
          <View style={styles.addBookContent}>
            <Text style={styles.modalTitle}>{t('addBookTitle')}</Text>

            {/* ── Book Cover Picker ── */}
            <View style={styles.coverPickerSection}>
              <TouchableOpacity
                style={styles.coverPickerButton}
                activeOpacity={0.8}
                onPress={handlePickCover}
              >
                {newCoverUri ? (
                  <Image source={{ uri: newCoverUri }} style={styles.coverPreview} />
                ) : (
                  <View style={styles.coverPickerPlaceholder}>
                    <View style={styles.coverPickerIconWrap}>
                      <Ionicons name="camera" size={28} color={Colors.primary} />
                    </View>
                    <Text style={styles.coverPickerLabel}>{t('addCover')}</Text>
                    <Text style={styles.coverPickerHint}>{t('bookCover')}</Text>
                  </View>
                )}
              </TouchableOpacity>
              {newCoverUri && (
                <TouchableOpacity
                  style={styles.removeCoverBtn}
                  onPress={() => setNewCoverUri(null)}
                >
                  <Ionicons name="close-circle" size={22} color={Colors.error} />
                  <Text style={styles.removeCoverText}>{t('removeCover')}</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Title Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { textAlign }]}>{t('inputTitle')}</Text>
              <TextInput
                style={[styles.textInput, formErrors.title ? styles.inputError : null, { textAlign }]}
                value={newTitle}
                onChangeText={(txt) => {
                  setNewTitle(txt);
                  if (txt.trim()) setFormErrors((prev) => ({ ...prev, title: undefined }));
                }}
                placeholder={t('inputTitle')}
                placeholderTextColor={Colors.textTertiary}
              />
              {formErrors.title && <Text style={[styles.errorText, { textAlign }]}>{formErrors.title}</Text>}
            </View>

            {/* Author Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { textAlign }]}>{t('inputAuthor')}</Text>
              <TextInput
                style={[styles.textInput, formErrors.author ? styles.inputError : null, { textAlign }]}
                value={newAuthor}
                onChangeText={(txt) => {
                  setNewAuthor(txt);
                  if (txt.trim()) setFormErrors((prev) => ({ ...prev, author: undefined }));
                }}
                placeholder={t('inputAuthor')}
                placeholderTextColor={Colors.textTertiary}
              />
              {formErrors.author && <Text style={[styles.errorText, { textAlign }]}>{formErrors.author}</Text>}
            </View>

            {/* Progress and Rating row */}
            <View style={[styles.rowGroup, { flexDirection }]}>
              {/* Progress input */}
              <View style={[styles.inputGroup, { flex: 1, marginEnd: isRTL ? 0 : Spacing.md, marginStart: isRTL ? Spacing.md : 0 }]}>
                <Text style={[styles.inputLabel, { textAlign }]}>{t('inputProgress')}</Text>
                <TextInput
                  style={[styles.textInput, { textAlign }]}
                  keyboardType="numeric"
                  value={newProgress}
                  onChangeText={(txt) => {
                    const cleanVal = txt.replace(/[^0-9]/g, '');
                    setNewProgress(cleanVal);
                  }}
                  placeholder="0"
                  placeholderTextColor={Colors.textTertiary}
                />
              </View>

              {/* Rating Star Selector */}
              <View style={[styles.inputGroup, { flex: 1.2 }]}>
                <Text style={[styles.inputLabel, { textAlign }]}>{t('inputRating')}</Text>
                <View style={[styles.ratingSelectorRow, { flexDirection }]}>
                  {[1, 2, 3, 4, 5].map((starIdx) => (
                    <TouchableOpacity
                      key={starIdx}
                      activeOpacity={0.7}
                      onPress={() => setNewRating(starIdx)}
                      style={styles.starTouch}
                    >
                      <Ionicons
                        name={starIdx <= newRating ? 'star' : 'star-outline'}
                        size={22}
                        color={Colors.star}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            {/* Form actions */}
            <View style={[styles.formActionsRow, { flexDirection }]}>
              <TouchableOpacity
                style={[styles.actionButton, styles.cancelButton]}
                activeOpacity={0.7}
                onPress={() => setAddModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>{t('buttonCancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.saveButton]}
                activeOpacity={0.7}
                onPress={handleAddBook}
              >
                <Text style={styles.saveButtonText}>{t('buttonAdd')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl + 40, // space for FAB
  },

  // Header
  header: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.base,
    paddingBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
    width: '100%',
  },
  subGreeting: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
    width: '100%',
  },
  langButton: {
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  langText: {
    ...Typography.captionMedium,
    color: Colors.textSecondary,
  },

  // Goal card
  goalCard: {
    backgroundColor: Colors.zelligeDark,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
    position: 'relative',
    minHeight: 130,
    justifyContent: 'center',
  },
  zelligeBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.15,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(14, 31, 144, 0.2)',
  },
  goalContent: {
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  goalTextContainer: {
    flex: 1,
  },
  goalLabel: {
    ...Typography.label,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: Spacing.xs,
    width: '100%',
  },
  goalTitle: {
    ...Typography.subtitle,
    color: Colors.textOnPrimary,
    marginBottom: Spacing.xs,
    width: '100%',
  },
  goalDescription: {
    ...Typography.caption,
    color: 'rgba(255,255,255,0.85)',
    width: '100%',
  },
  goalNumber: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.textOnPrimary,
  },
  goalDenominator: {
    ...Typography.caption,
    color: 'rgba(255,255,255,0.75)',
    marginTop: -2,
  },

  // Stats
  statsRow: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },

  // Search
  searchContainer: {
    marginBottom: Spacing.md,
  },

  // Chips
  chipsScroll: {
    marginBottom: Spacing.lg,
  },
  chipsContainer: {
    paddingEnd: Spacing.base,
    gap: Spacing.sm,
  },

  // Section header
  sectionHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.subtitle,
    color: Colors.textPrimary,
  },
  seeAll: {
    ...Typography.captionMedium,
    color: Colors.primary,
  },

  // Floating Action Button (FAB)
  fab: {
    position: 'absolute',
    bottom: Spacing.xl,
    right: Spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.textPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
    zIndex: 10,
  },

  // Modal styles for language selection & add book
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(44, 36, 23, 0.4)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  modalContent: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
    paddingBottom: Spacing.xxl + 8,
  },
  addBookContent: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
    paddingBottom: Spacing.xxl + 12,
  },
  modalTitle: {
    ...Typography.subtitle,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
    textAlign: 'center',
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  modalOptionActive: {
    borderBottomColor: Colors.primaryLight,
  },
  modalOptionText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  modalOptionTextActive: {
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  modalCloseButton: {
    marginTop: Spacing.xl,
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    ...Typography.bodyMedium,
    color: Colors.textOnPrimary,
  },

  // Add Book Form Fields
  inputGroup: {
    marginBottom: Spacing.base,
  },
  rowGroup: {
    gap: Spacing.md,
    marginBottom: Spacing.base,
  },
  inputLabel: {
    ...Typography.captionMedium,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
    width: '100%',
  },
  textInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    color: Colors.textPrimary,
    ...Typography.body,
    width: '100%',
  },
  inputError: {
    borderColor: Colors.error,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.error,
    marginTop: Spacing.xs,
    width: '100%',
  },
  ratingSelectorRow: {
    alignItems: 'center',
    height: 48,
  },
  starTouch: {
    padding: Spacing.xs,
  },
  formActionsRow: {
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  actionButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  cancelButtonText: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
  },
  saveButton: {
    backgroundColor: Colors.primary,
  },
  saveButtonText: {
    ...Typography.bodyMedium,
    color: Colors.textOnPrimary,
  },

  // ── Book Cover Picker ────────────────────────────────────────────────────────
  coverPickerSection: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  coverPickerButton: {
    width: 100,
    height: 148,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
  },
  coverPickerPlaceholder: {
    flex: 1,
    backgroundColor: Colors.sandLight,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    padding: 8,
  },
  coverPickerIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primary + '18',
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverPickerLabel: {
    ...Typography.captionMedium,
    color: Colors.primary,
    fontWeight: '700',
    textAlign: 'center',
  },
  coverPickerHint: {
    ...Typography.caption,
    color: Colors.textTertiary,
    textAlign: 'center',
    fontSize: 10,
  },
  coverPreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeCoverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.error + '12',
    borderWidth: 1,
    borderColor: Colors.error + '30',
  },
  removeCoverText: {
    ...Typography.caption,
    color: Colors.error,
    fontWeight: '600',
  },
});
