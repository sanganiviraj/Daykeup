import React, {
  FC,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState, ScrollView, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AppIcon,
  AppText,
  CustomButton,
  SafeAreaContainer,
} from '../../components';
import { AppIconName } from '../../components/app-icon/AppIcon';
import {
  Routes,
  permissionsOemString,
  permissionsOemSubtitle,
  permissionsString,
} from '../../constants';
import { Colors } from '../../theme/Colors';
import {
  AlarmPermissionKey,
  AlarmPermissionStatus,
  AlarmService,
  DeviceOem,
} from '../../services';
import { RootStackParamList } from '../../types';
import { styles } from './PermissionsScreenStyles';

const RECHECK_DELAYS_MS = [500, 1500];

type ManualKey = 'lockScreen' | 'autostart';
// Android can't report these Xiaomi settings, so a row is only marked done once
// the user confirms it, never just because the settings screen was opened.
type ManualStep = 'idle' | 'opened' | 'confirmed';

interface PermissionRowProps {
  icon: AppIconName;
  title: string;
  description: string;
  done: boolean;
  actionLabel: string;
  doneLabel: string;
  onPress: () => void;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
}

const PermissionRow: FC<PermissionRowProps> = memo(
  ({
    icon,
    title,
    description,
    done,
    actionLabel,
    doneLabel,
    onPress,
    secondaryLabel,
    onSecondaryPress,
  }) => {
    const hasSecondary = Boolean(secondaryLabel && onSecondaryPress);
    return (
      <View style={[styles.row, done && styles.rowDone]}>
        <View style={styles.rowMain}>
          <View style={[styles.rowIcon, done && styles.rowIconDone]}>
            <AppIcon
              name={done ? 'check' : icon}
              size="md"
              color={done ? Colors.white : Colors.brandOrange}
            />
          </View>
          <View style={styles.rowText}>
            <AppText style={styles.rowTitle}>{title}</AppText>
            <AppText style={styles.rowDesc}>{description}</AppText>
          </View>
          {done ? (
            <AppText style={styles.doneText}>{doneLabel}</AppText>
          ) : hasSecondary ? null : (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={onPress}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${actionLabel} ${title}`}
            >
              <AppText style={styles.actionBtnText}>{actionLabel}</AppText>
            </TouchableOpacity>
          )}
        </View>
        {!done && hasSecondary ? (
          <View style={styles.actionGroup}>
            {secondaryLabel && onSecondaryPress ? (
              <TouchableOpacity
                onPress={onSecondaryPress}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`${secondaryLabel} ${title}`}
              >
                <AppText style={styles.secondaryBtnText}>
                  {secondaryLabel}
                </AppText>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={onPress}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${actionLabel} ${title}`}
            >
              <AppText style={styles.actionBtnText}>{actionLabel}</AppText>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    );
  },
);
PermissionRow.displayName = 'PermissionRow';

const REQUIRED_ROWS: ReadonlyArray<{
  key: AlarmPermissionKey;
  icon: AppIconName;
  title: string;
  description: string;
}> = [
  {
    key: 'notifications',
    icon: 'bell',
    title: permissionsString.notificationsTitle,
    description: permissionsString.notificationsDesc,
  },
  {
    key: 'exactAlarm',
    icon: 'alarmClock',
    title: permissionsString.exactAlarmTitle,
    description: permissionsString.exactAlarmDesc,
  },
  {
    key: 'overlay',
    icon: 'square',
    title: permissionsString.overlayTitle,
    description: permissionsString.overlayDesc,
  },
  {
    key: 'fullScreen',
    icon: 'bellRing',
    title: permissionsString.fullScreenTitle,
    description: permissionsString.fullScreenDesc,
  },
  {
    key: 'battery',
    icon: 'zap',
    title: permissionsString.batteryTitle,
    description: permissionsString.batteryDesc,
  },
];

const PermissionsScreen: FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [status, setStatus] = useState<AlarmPermissionStatus | null>(null);
  const [oem, setOem] = useState<DeviceOem>('other');
  const [steps, setSteps] = useState<Record<ManualKey, ManualStep>>({
    lockScreen: 'idle',
    autostart: 'idle',
  });

  const refresh = useCallback(async () => {
    const [nextStatus, brandInfo] = await Promise.all([
      AlarmService.getPermissionStatus(),
      AlarmService.getDeviceBrand(),
    ]);
    setStatus(nextStatus);
    setOem(brandInfo?.oem ?? 'other');
  }, []);

  // Permissions are granted on system screens, so re-check whenever the user comes back.
  // The system can apply a setting (e.g. battery "Unrestricted") a moment after the app
  // resumes, so re-check a few times instead of trusting the first read.
  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    const clearTimers = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    refresh();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        clearTimers();
        refresh();
        timers = RECHECK_DELAYS_MS.map(delay => setTimeout(refresh, delay));
      }
    });
    return () => {
      clearTimers();
      sub.remove();
    };
  }, [refresh]);

  const handleRequest = useCallback(
    async (key: AlarmPermissionKey) => {
      await AlarmService.requestPermission(key);
      refresh();
      RECHECK_DELAYS_MS.forEach(delay => setTimeout(refresh, delay));
    },
    [refresh],
  );

  const handleOpenLockScreen = useCallback(async () => {
    setSteps(prev => ({ ...prev, lockScreen: 'opened' }));
    await AlarmService.openLockScreenPermissionSettings();
  }, []);

  const handleOpenAutostart = useCallback(async () => {
    setSteps(prev => ({ ...prev, autostart: 'opened' }));
    await AlarmService.openAutoStartSettings();
  }, []);

  const confirmStep = useCallback((key: ManualKey) => {
    setSteps(prev => ({ ...prev, [key]: 'confirmed' }));
  }, []);

  const allGranted = useMemo(
    () => !!status && Object.values(status).every(Boolean),
    [status],
  );
  const oemCopy = oem === 'other' ? null : permissionsOemString[oem];
  const hasLockScreenStep = Boolean(oemCopy?.lockScreenTitle);
  const manualDone =
    !oemCopy ||
    (steps.autostart === 'confirmed' &&
      (!hasLockScreenStep || steps.lockScreen === 'confirmed'));
  const canContinue = allGranted && manualDone;

  const handleContinue = useCallback(async () => {
    await AlarmService.markPromptedLockScreen();
    navigation.reset({ index: 0, routes: [{ name: Routes.home }] });
  }, [navigation]);

  return (
    <SafeAreaContainer
      backgroundColor={Colors.white}
      edges={['top', 'left', 'right', 'bottom']}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.iconBadge}>
          <AppIcon name="shieldCheck" size="lg" color={Colors.brandOrange} />
        </View>
        <View style={styles.badge}>
          <AppText style={styles.badgeText}>{permissionsString.badge}</AppText>
        </View>
        <AppText style={styles.title}>{permissionsString.title}</AppText>
        <AppText style={styles.subtitle}>
          {oemCopy
            ? oem === 'xiaomi'
              ? permissionsString.subtitleXiaomi
              : permissionsOemSubtitle
            : permissionsString.subtitle}
        </AppText>

        {REQUIRED_ROWS.map(row => (
          <PermissionRow
            key={row.key}
            icon={row.icon}
            title={row.title}
            description={row.description}
            done={!!status?.[row.key]}
            actionLabel={permissionsString.allowBtn}
            doneLabel={permissionsString.statusAllowed}
            onPress={() => handleRequest(row.key)}
          />
        ))}

        {oemCopy ? (
          <>
            <AppText style={styles.sectionTitle}>
              {oemCopy.section.toUpperCase()}
            </AppText>
            <AppText style={styles.sectionHint}>{oemCopy.hint}</AppText>
            {hasLockScreenStep ? (
            <PermissionRow
              icon="hand"
              title={oemCopy.lockScreenTitle ?? ''}
              description={oemCopy.lockScreenDesc ?? ''}
              done={steps.lockScreen === 'confirmed'}
              actionLabel={
                steps.lockScreen === 'opened'
                  ? permissionsString.confirmBtn
                  : permissionsString.openBtn
              }
              doneLabel={permissionsString.statusDone}
              onPress={
                steps.lockScreen === 'opened'
                  ? () => confirmStep('lockScreen')
                  : handleOpenLockScreen
              }
              secondaryLabel={
                steps.lockScreen === 'opened'
                  ? permissionsString.openAgainBtn
                  : undefined
              }
              onSecondaryPress={handleOpenLockScreen}
            />
            ) : null}
            <PermissionRow
              icon="play"
              title={oemCopy.autostartTitle}
              description={oemCopy.autostartDesc}
              done={steps.autostart === 'confirmed'}
              actionLabel={
                steps.autostart === 'opened'
                  ? permissionsString.confirmBtn
                  : permissionsString.openBtn
              }
              doneLabel={permissionsString.statusDone}
              onPress={
                steps.autostart === 'opened'
                  ? () => confirmStep('autostart')
                  : handleOpenAutostart
              }
              secondaryLabel={
                steps.autostart === 'opened'
                  ? permissionsString.openAgainBtn
                  : undefined
              }
              onSecondaryPress={handleOpenAutostart}
            />
          </>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {!canContinue ? (
          <AppText style={styles.footerHint}>
            {permissionsString.remainingHint}
          </AppText>
        ) : null}
        <CustomButton
          title={permissionsString.continueBtn}
          onPress={handleContinue}
          disabled={!canContinue}
          style={styles.continueBtn}
        />
      </View>
    </SafeAreaContainer>
  );
};

export default memo(PermissionsScreen);
