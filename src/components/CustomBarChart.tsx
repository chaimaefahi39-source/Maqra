import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing, withDelay } from 'react-native-reanimated';
import { Colors, Typography } from '../theme';

interface ChartDataPoint {
  label: string;
  value: number;
}

interface CustomBarChartProps {
  data: ChartDataPoint[];
  height?: number;
  color?: string;
}

const AnimatedBar = ({ value, maxValue, maxHeight, color, index }: { value: number, maxValue: number, maxHeight: number, color: string, index: number }) => {
  const heightAnim = useSharedValue(0);

  useEffect(() => {
    // If value is 0, give it a minimum height of 4 to show it exists but empty
    const targetHeight = maxValue > 0 ? Math.max((value / maxValue) * maxHeight, 4) : 4;
    heightAnim.value = withDelay(
      index * 100, 
      withTiming(targetHeight, { duration: 600, easing: Easing.out(Easing.cubic) })
    );
  }, [value, maxValue, maxHeight, index]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      height: heightAnim.value,
    };
  });

  return (
    <View style={styles.barContainer}>
      <Animated.View style={[styles.bar, { backgroundColor: value > 0 ? color : Colors.cardBorder }, animatedStyle]} />
    </View>
  );
};

export const CustomBarChart: React.FC<CustomBarChartProps> = ({ data, height = 150, color = Colors.primary }) => {
  const maxValue = Math.max(...data.map(d => d.value), 1);

  return (
    <View style={[styles.chartContainer, { height: height + 30 }]}>
      <View style={[styles.barsWrapper, { height }]}>
        {data.map((item, index) => (
          <AnimatedBar 
            key={index}
            index={index}
            value={item.value} 
            maxValue={maxValue} 
            maxHeight={height} 
            color={color} 
          />
        ))}
      </View>
      <View style={styles.labelsWrapper}>
        {data.map((item, index) => (
          <Text key={index} style={styles.labelText}>{item.label}</Text>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  chartContainer: {
    width: '100%',
    marginVertical: 16,
  },
  barsWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 2,
  },
  bar: {
    width: 28,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  labelsWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  labelText: {
    flex: 1,
    textAlign: 'center',
    ...Typography.caption,
    color: Colors.textTertiary,
  },
});
