import React, { FC, memo, useCallback, useMemo, useRef, useState } from 'react';
import { TouchableOpacity, Vibration, View } from 'react-native';
import { WebView, WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import AppText from '../../app-text/AppText';
import AppIcon from '../../app-icon/AppIcon';
import { gamesString } from '../../../constants';
import { Colors } from '../../../theme/Colors';
import { getBowlingHtml } from './bowlingHtml';
import { MODAL_ICON_SIZE, styles } from './BowlingGameStyle';

const GameWebView = WebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<unknown> }
>;

export interface BowlingGameProps {
  mode?: 'frames' | 'pins';
  targetValue?: number;
  onSuccess?: (stats: { score: number; strikes: number; pins: number }) => void;
  onExit?: () => void;
  isAlarmMode?: boolean;
  // Called when the WebView fails to load or its renderer dies (the alarm falls back to math).
  onLoadError?: () => void;
}

const BowlingGame: FC<BowlingGameProps> = ({
  mode = 'frames',
  targetValue = 5,
  onSuccess,
  onExit,
  isAlarmMode = false,
  onLoadError,
}) => {
  const webViewRef = useRef<WebView>(null);
  const [stageCleared, setStageCleared] = useState<boolean>(false);
  const [finalScore, setFinalScore] = useState<number>(0);
  const [strikesCount, setStrikesCount] = useState<number>(0);

  const htmlSource = useMemo(() => {
    return { html: getBowlingHtml(mode, targetValue) };
  }, [mode, targetValue]);

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        switch (data.type) {
          case 'PIN_HIT':
            Vibration.vibrate(18);
            break;

          case 'STRIKE':
            Vibration.vibrate([0, 40, 30, 60]);
            break;

          case 'SPARE':
            Vibration.vibrate([0, 30, 30, 30]);
            break;

          case 'GUTTER':
            Vibration.vibrate(25);
            break;

          case 'STAGE_CLEAR':
            Vibration.vibrate([0, 60, 40, 60]);
            setFinalScore(data.score ?? 0);
            setStrikesCount(data.strikes ?? 0);
            if (isAlarmMode) {
              onSuccess?.({
                score: data.score ?? 0,
                strikes: data.strikes ?? 0,
                pins: data.pins ?? 0,
              });
            } else {
              setStageCleared(true);
            }
            break;

          default:
            break;
        }
      } catch {
        // Ignore JSON parse errors
      }
    },
    [isAlarmMode, onSuccess],
  );

  const handleRestart = useCallback(() => {
    setStageCleared(false);
    setFinalScore(0);
    setStrikesCount(0);
    webViewRef.current?.postMessage(JSON.stringify({ action: 'RESTART' }));
  }, []);

  return (
    <View style={styles.container}>
      <GameWebView
        ref={webViewRef}
        source={htmlSource}
        style={styles.webview}
        originWhitelist={['*']}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        onMessage={handleMessage}
        onError={() => onLoadError?.()}
        onRenderProcessGone={() => onLoadError?.()}
      />

      {stageCleared && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <AppIcon
              name="check"
              size={MODAL_ICON_SIZE}
              color={Colors.success}
              style={styles.modalIcon}
            />
            <AppText style={styles.modalTitle}>{gamesString.bowlingWon}</AppText>
            <AppText style={styles.modalSubtitle}>{gamesString.bowlingWonSub}</AppText>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <AppText style={styles.statLabel}>{gamesString.bowlingScoreLabel}</AppText>
                <AppText style={styles.statValue}>{finalScore}</AppText>
              </View>
              <View style={styles.statItem}>
                <AppText style={styles.statLabel}>{gamesString.strikesLabel}</AppText>
                <AppText style={styles.statValue}>{strikesCount}</AppText>
              </View>
            </View>

            <TouchableOpacity
              style={styles.btnPrimary}
              activeOpacity={0.8}
              onPress={handleRestart}
              accessible={true}
              accessibilityLabel={gamesString.playAgain}
              accessibilityRole="button"
              testID="bowling-play-again">
              <AppText style={styles.btnPrimaryText}>{gamesString.playAgain}</AppText>
            </TouchableOpacity>

            {onExit && (
              <TouchableOpacity
                style={styles.btnSecondary}
                activeOpacity={0.8}
                onPress={onExit}
                accessible={true}
                accessibilityLabel={gamesString.exitGame}
                accessibilityRole="button"
                testID="bowling-exit">
                <AppText style={styles.btnSecondaryText}>{gamesString.exitGame}</AppText>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );
};

export default memo(BowlingGame);
