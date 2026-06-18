import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, Text, View } from 'react-native';
import { BorderRadius, Colors, Spacing, Typography } from '../theme';
import { useLanguage } from './lib/LanguageContext';

interface BookCardProps {
  title: string;
  author: string;
  rating: number;       // 1–5
  progress: number;     // 0–100
  coverUri?: string;
  coverSource?: ImageSourcePropType;
}

export const BookCard: React.FC<BookCardProps> = ({
  title,
  author,
  rating,
  progress,
  coverUri,
  coverSource,
}) => {
  const { isRTL, flexDirection, textAlign } = useLanguage();

  const stars = Array.from({ length: 5 }, (_, i) => (
    <Ionicons
      key={i}
      name={i < rating ? 'star' : 'star-outline'}
      size={14}
      color={i < rating ? Colors.star : Colors.starEmpty}
      style={[
        styles.starIcon,
        {
          marginEnd: isRTL ? 0 : 2,
          marginStart: isRTL ? 2 : 0,
        }
      ]}
    />
  ));

  const imageSource = coverSource
    ? coverSource
    : coverUri
      ? { uri: coverUri }
      : undefined;

  return (
    <View style={[styles.container, { flexDirection }]}>
      {/* Cover */}
      <View style={[
        styles.coverContainer,
        {
          marginEnd: isRTL ? 0 : Spacing.md,
          marginStart: isRTL ? Spacing.md : 0,
        }
      ]}>
        {imageSource ? (
          <Image source={imageSource} style={styles.cover} />
        ) : (
          <View style={styles.coverPlaceholder}>
            <Ionicons name="book" size={28} color={Colors.textTertiary} />
          </View>
        )}
      </View>

      {/* Info */}
      <View style={styles.info}>
        <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
          <Text style={[styles.title, { textAlign }]} numberOfLines={2}>
            {title}
          </Text>
          <Text style={[styles.author, { textAlign }]} numberOfLines={1}>
            {author}
          </Text>
        </View>

        {/* Stars */}
        <View style={[styles.starsRow, { flexDirection }]}>{stars}</View>

        {/* Progress bar */}
        <View style={[styles.progressContainer, { flexDirection }]}>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(progress, 100)}%` },
              ]}
            />
          </View>
          <Text style={[
            styles.progressText,
            { textAlign: isRTL ? 'left' : 'right' }
          ]}>
            {progress}%
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  coverContainer: {
    width: 72,
    height: 104,
    borderRadius: BorderRadius.sm,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  coverPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.sand,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
  },
  info: {
    flex: 1,
    justifyContent: 'space-between',
  },
  title: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    marginBottom: 2,
    width: '100%',
  },
  author: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
    width: '100%',
  },
  starsRow: {
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  starIcon: {
    // Spacing handled dynamically
  },
  progressContainer: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.sandDark,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  progressText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    width: 36,
  },
});