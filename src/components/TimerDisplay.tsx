import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Typography, Colors } from '../theme';
import { ProgressRing } from './ProgressRing';

interface TimerDisplayProps {
  seconds: number;
}

export const TimerDisplay: React.FC<TimerDisplayProps> = ({ seconds }) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  const formatTime = (time: number) => (time < 10 ? `0${time}` : `${time}`);

  // Visual representation of the seconds in a 60-second cycle
  const progress = s / 60;

  return (
    <View style={styles.container}>
      <ProgressRing 
        progress={progress} 
        size={250} 
        strokeWidth={12} 
        color={Colors.primary} 
        backgroundColor={Colors.cardBorder}
      >
        <View style={styles.timeContainer}>
          {h > 0 && (
            <>
              <Text style={styles.timeText}>{formatTime(h)}</Text>
              <Text style={styles.colon}>:</Text>
            </>
          )}
          <Text style={styles.timeText}>{formatTime(m)}</Text>
          <Text style={styles.colon}>:</Text>
          <Text style={styles.timeText}>{formatTime(s)}</Text>
        </View>
        <Text style={styles.label}>Focus time</Text>
      </ProgressRing>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 40,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  timeText: {
    ...Typography.title,
    fontSize: 52,
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  colon: {
    ...Typography.title,
    fontSize: 44,
    color: Colors.textTertiary,
    marginHorizontal: 4,
    paddingBottom: 4,
  },
  label: {
    ...Typography.caption,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
});
