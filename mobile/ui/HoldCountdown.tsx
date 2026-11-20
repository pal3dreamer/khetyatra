import React from "react";
import { View, Pressable, useColorScheme, Animated, Easing } from "react-native";
import { colors, spacing, radius, typography, elevation, fonts } from "../core/theme";
import { Text } from "./Text";

/**
 * HoldCountdown — Long-press countdown timer
 * Used for dangerous actions (delete, reset) requiring confirmation
 */

interface HoldCountdownProps {
  duration?: number; // milliseconds
  onComplete: () => void;
  onCancel?: () => void;
  label: string;
  destructive?: boolean;
}

export function HoldCountdown({
  duration = 3000,
  onComplete,
  onCancel,
  label,
  destructive = false,
}: HoldCountdownProps) {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  const [progress, setProgress] = React.useState(0);
  const [isHolding, setIsHolding] = React.useState(false);
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);

  const handlePressIn = () => {
    setIsHolding(true);
    let elapsed = 0;

    timerRef.current = setInterval(() => {
      elapsed += 50;
      const newProgress = Math.min(elapsed / duration, 1);
      setProgress(newProgress);

      if (newProgress >= 1) {
        clearInterval(timerRef.current!);
        setIsHolding(false);
        onComplete();
      }
    }, 50);
  };

  const handlePressOut = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    if (progress < 1) {
      setProgress(0);
      setIsHolding(false);
      onCancel?.();
    }
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={progress >= 1}
      style={({ pressed }) => [
        {
          position: "relative",
          height: theme.HIT_SIZE,
          borderRadius: theme.radius.md,
          backgroundColor: destructive ? colors.error : colors.brandGreen,
          justifyContent: "center",
          alignItems: "center",
          opacity: pressed ? 0.8 : 1,
          overflow: "hidden",
        },
      ]}
    >
      {/* Progress overlay */}
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: `${progress * 100}%`,
          backgroundColor: destructive ? colors.error : colors.brandGreen,
          opacity: 0.2,
        }}
      />

      {/* Text */}
      <Text
        variant="label"
        color="#FFFFFF"
        style={{ zIndex: 1 }}
      >
        {isHolding
          ? `Hold ${Math.ceil((1 - progress) * (duration / 1000))}...`
          : label}
      </Text>
    </Pressable>
  );
}

export default HoldCountdown;
