import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../src/theme';
import { useLanguage } from '../src/components/lib/LanguageContext';
import { useBookStore } from '../src/components/store/useBookStore';
import { TimerDisplay } from '../src/components/TimerDisplay';
import { ZelligePattern } from '../src/components/ZelligePattern';

export default function SessionScreen() {
  const { t, textAlign, isRTL } = useLanguage();
  const { books, updateBookProgress, addReadingSession } = useBookStore();
  
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  
  const [isRunning, setIsRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [newProgress, setNewProgress] = useState('');

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  const handleToggleTimer = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setIsRunning(!isRunning);
  };

  const handleStopSession = () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setIsRunning(false);
    setShowProgressModal(true);
  };

  const handleSaveProgress = () => {
    if (selectedBookId) {
      if (newProgress) {
        updateBookProgress(selectedBookId, parseInt(newProgress, 10) || 0);
      }
      if (seconds > 0) {
        addReadingSession(selectedBookId, Math.round(seconds / 60));
      }
    }
    setShowProgressModal(false);
    setSeconds(0);
    setNewProgress('');
    setSelectedBookId(null);
  };
  
  const selectedBook = books.find(b => b.id === selectedBookId);

  // If no book selected, show list to choose
  if (!selectedBookId || !selectedBook) {
    return (
      <Animated.View entering={FadeIn.duration(400)} style={{ flex: 1 }}>
        <SafeAreaView style={styles.container} edges={['top']}>
          <View style={styles.header}>
            <ZelligePattern />
            <Text style={[styles.title, { textAlign }]}>{t('sessionTitle')}</Text>
            <Text style={[styles.subtitle, { textAlign }]}>{t('selectABookToStart')}</Text>
          </View>
          <ScrollView style={styles.bookList} contentContainerStyle={styles.bookListContent}>
            {books.map((book, index) => (
              <Animated.View key={book.id} entering={FadeInUp.delay(index * 100).duration(400)}>
                <TouchableOpacity 
                  style={[styles.bookCard, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
                  onPress={() => setSelectedBookId(book.id)}
                >
                  <View style={[styles.bookInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                    <Text style={[styles.bookTitle, { textAlign }]}>{book.title}</Text>
                    <Text style={[styles.bookAuthor, { textAlign }]}>{book.author}</Text>
                  </View>
                  <View style={styles.progressBadge}>
                    <Text style={styles.progressText}>{book.progress}%</Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={[styles.backButton, { flexDirection: isRTL ? 'row-reverse' : 'row', alignSelf: isRTL ? 'flex-end' : 'flex-start' }]} 
          onPress={() => {
            setIsRunning(false);
            setSelectedBookId(null);
          }}
        >
          <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color={Colors.primary} />
          <Text style={styles.backText}>{t('buttonCancel')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.bookDetail}>
          <Text style={[styles.activeBookTitle, { textAlign: 'center' }]} numberOfLines={2}>{selectedBook.title}</Text>
          <Text style={[styles.activeBookAuthor, { textAlign: 'center' }]}>{selectedBook.author}</Text>
        </View>

        <TimerDisplay seconds={seconds} />

        <View style={styles.controls}>
          <TouchableOpacity 
            style={[styles.playButton, isRunning && styles.pauseButton]} 
            onPress={handleToggleTimer}
          >
            <Ionicons name={isRunning ? "pause" : "play"} size={36} color={Colors.surface} style={{ marginLeft: isRunning ? 0 : 4 }} />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.stopButton, (seconds === 0 && !isRunning) && styles.stopButtonDisabled]} 
            onPress={handleStopSession}
            disabled={seconds === 0 && !isRunning}
          >
            <Text style={[styles.stopText, (seconds === 0 && !isRunning) && styles.stopTextDisabled]}>
              {t('finishSession')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Progress Modal */}
      <Modal visible={showProgressModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('updateProgress')}</Text>
            <Text style={styles.modalSubtitle}>
              {t('howFarDidYouRead').replace('{progress}', selectedBook.progress.toString())}
            </Text>
            
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              placeholder={isRTL ? "مثال: 50" : "e.g. 50"}
              placeholderTextColor={Colors.textTertiary}
              value={newProgress}
              onChangeText={setNewProgress}
            />

            <View style={[styles.modalButtons, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <TouchableOpacity 
                style={styles.modalCancel} 
                onPress={() => {
                  setShowProgressModal(false);
                  setSelectedBookId(null);
                  setSeconds(0);
                }}
              >
                <Text style={styles.modalCancelText}>{t('buttonCancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleSaveProgress}>
                <Text style={styles.modalSaveText}>{t('confirm')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
    overflow: 'hidden',
  },
  title: {
    ...Typography.title,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  bookList: {
    flex: 1,
  },
  bookListContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 10,
  },
  bookCard: {
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  bookInfo: {
    flex: 1,
  },
  bookTitle: {
    ...Typography.subtitle,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  bookAuthor: {
    ...Typography.caption,
    color: Colors.textTertiary,
  },
  progressBadge: {
    backgroundColor: Colors.sandLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginHorizontal: 8,
  },
  progressText: {
    ...Typography.caption,
    color: Colors.primary,
    fontWeight: '600',
  },
  backButton: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  backText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  bookDetail: {
    marginTop: 20,
    alignItems: 'center',
  },
  activeBookTitle: {
    ...Typography.title,
    fontSize: 24,
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  activeBookAuthor: {
    ...Typography.body,
    color: Colors.textTertiary,
  },
  controls: {
    alignItems: 'center',
    marginTop: 40,
  },
  playButton: {
    backgroundColor: Colors.primary,
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
    marginBottom: 32,
  },
  pauseButton: {
    backgroundColor: Colors.terracotta,
    shadowColor: Colors.terracotta,
  },
  stopButton: {
    backgroundColor: Colors.sand,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 24,
  },
  stopButtonDisabled: {
    opacity: 0.5,
  },
  stopText: {
    ...Typography.button,
    color: Colors.primaryDark,
  },
  stopTextDisabled: {
    color: Colors.textTertiary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 24,
    width: '100%',
    shadowColor: Colors.shadowMedium,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    ...Typography.title,
    color: Colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  modalSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: 24,
    textAlign: 'center',
  },
  input: {
    backgroundColor: Colors.sandLight,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 24,
    color: Colors.textPrimary,
    ...Typography.body,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancel: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: Colors.sandLight,
    alignItems: 'center',
  },
  modalCancelText: {
    ...Typography.button,
    color: Colors.textSecondary,
  },
  modalSave: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  modalSaveText: {
    ...Typography.button,
    color: Colors.surface,
  },
});
