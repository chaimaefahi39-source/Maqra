import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Colors } from '../theme';

interface ProgressRingProps {
  progress: number; // 0 to 1
  size: number;
  strokeWidth: number;
  color?: string;
  backgroundColor?: string;
  children?: React.ReactNode;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size,
  strokeWidth,
  color = Colors.primary,
  backgroundColor = Colors.sandDark,
  children,
}) => {
  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  const totalSegments = 60;
  const activeSegments = Math.round(clampedProgress * totalSegments);
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;

  const segments = Array.from({ length: totalSegments }, (_, i) => {
    const angle = (i / totalSegments) * 360 - 90;
    const radians = (angle * Math.PI) / 180;
    const isActive = i < activeSegments;

    const innerRadius = radius - strokeWidth / 2;
    const outerRadius = radius + strokeWidth / 2;

    const x1 = center + innerRadius * Math.cos(radians);
    const y1 = center + innerRadius * Math.sin(radians);
    const x2 = center + outerRadius * Math.cos(radians);
    const y2 = center + outerRadius * Math.sin(radians);

    const segmentLength = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
    const rotationDeg = angle + 90;

    return (
      <View
        key={i}
        style={[
          styles.segment,
          {
            width: 3,
            height: segmentLength,
            backgroundColor: isActive ? color : backgroundColor,
            left: x1 - 1.5,
            top: y1,
            transform: [{ rotate: `${rotationDeg}deg` }],
            borderRadius: 1.5,
            opacity: isActive ? 1 : 0.4,
          },
        ]}
      />
    );
  });

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {segments}
      <View style={styles.content}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  segment: {
    position: 'absolute',
  },
  content: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
