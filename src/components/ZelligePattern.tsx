import React from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { Colors } from '../theme';

export const ZelligePattern = () => {
  const { width } = useWindowDimensions();
  const patternSize = 40;
  const cols = Math.ceil(width / patternSize) + 1;
  const rows = 4;

  return (
    <View style={[styles.container, { width }]} pointerEvents="none">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <View key={`row-${rowIndex}`} style={[styles.row, { marginLeft: rowIndex % 2 === 0 ? 0 : -20 }]}>
          {Array.from({ length: cols }).map((_, colIndex) => (
            <View key={`cell-${rowIndex}-${colIndex}`} style={styles.cell}>
              <View style={[styles.shape, styles.shapeRotate]} />
              <View style={styles.shape} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 160,
    overflow: 'hidden',
    zIndex: -1,
    opacity: 0.15, // Subtle background effect
  },
  row: {
    flexDirection: 'row',
    marginTop: -10, // Interlock rows
  },
  cell: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shape: {
    position: 'absolute',
    width: 24,
    height: 24,
    backgroundColor: Colors.zellige,
    borderRadius: 2,
  },
  shapeRotate: {
    transform: [{ rotate: '45deg' }],
    backgroundColor: Colors.primary,
  },
});
