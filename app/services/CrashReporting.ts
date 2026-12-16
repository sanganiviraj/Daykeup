import { Platform } from 'react-native';
import {
  Crashlytics,
  getCrashlytics,
  log as crashlyticsLog,
  recordError as crashlyticsRecordError,
} from '@react-native-firebase/crashlytics';

// Breadcrumbs shown in a Crashlytics report to explain what happened before a crash.
// Names only: never put names, photos, quotes, sound titles or other personal data in a breadcrumb.
export type CrashBreadcrumb =
  | 'alarm_scheduled'
  | 'alarm_schedule_failed'
  | 'alarm_fired'
  | 'alarm_rang'
  | 'challenge_started'
  | 'challenge_completed'
  | 'challenge_failed'
  | 'challenge_game_load_failed'
  | 'emergency_snooze'
  | 'permission_denied';

let instance: Crashlytics | null | undefined;

// Crashlytics only exists when google-services.json was added at build time. When it is missing
// (or on iOS, which this app does not ship) every call here is a safe no-op.
function getInstance(): Crashlytics | null {
  if (instance !== undefined) {
    return instance;
  }
  try {
    instance = Platform.OS === 'android' ? getCrashlytics() : null;
  } catch {
    instance = null;
  }
  return instance;
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

export const CrashReporting = {
  // Installs the JS error handler. The anonymous user id is created natively (CrashLog.init).
  init(): void {
    getInstance();
  },

  // `detail` must be a short non-personal tag, e.g. the permission name.
  breadcrumb(event: CrashBreadcrumb, detail?: string): void {
    const crashlytics = getInstance();
    if (!crashlytics) {
      return;
    }
    try {
      crashlyticsLog(crashlytics, detail ? `${event}: ${detail}` : event);
    } catch {
      // Reporting must never break the alarm.
    }
  },

  // Non-fatal error on the alarm path: shows in the console in development and in Crashlytics.
  recordError(context: string, error: unknown): void {
    if (__DEV__) {
      console.warn(context, error);
    }
    const crashlytics = getInstance();
    if (!crashlytics) {
      return;
    }
    try {
      crashlyticsLog(crashlytics, context);
      crashlyticsRecordError(crashlytics, toError(error));
    } catch {
      // Reporting must never break the alarm.
    }
  },
};
