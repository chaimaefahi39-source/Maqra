import React from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius } from '../theme';
import { useLanguage } from './lib/LanguageContext';

interface SearchBarProps {
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  placeholder = 'Search your library...',
  value,
  onChangeText,
}) => {
  const { isRTL, flexDirection, textAlign } = useLanguage();

  return (
    <View style={[styles.container, { flexDirection }]}>
      <Ionicons
        name="search-outline"
        size={20}
        color={Colors.textTertiary}
        style={[
          styles.icon,
          {
            marginEnd: isRTL ? 0 : Spacing.sm,
            marginStart: isRTL ? Spacing.sm : 0,
          }
        ]}
      />
      <TextInput
        style={[
          styles.input,
          {
            textAlign,
            // Ensure typography and color settings
            ...Typography.body,
          }
        ]}
        placeholder={placeholder}
        placeholderTextColor={Colors.textTertiary}
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {value.length > 0 && (
        <TouchableOpacity
          onPress={() => onChangeText('')}
          activeOpacity={0.7}
          style={styles.clearButton}
        >
          <Ionicons
            name="close-circle"
            size={18}
            color={Colors.textTertiary}
          />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm, // reduced padding for better inputs
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    height: 48,
  },
  icon: {
    // Spacing handled dynamically
  },
  input: {
    flex: 1,
    color: Colors.textPrimary,
    height: '100%',
    padding: 0, // Reset default padding
  },
  clearButton: {
    padding: Spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

