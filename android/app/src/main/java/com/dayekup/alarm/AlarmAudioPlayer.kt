package com.dayekup.alarm

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.Ringtone
import android.media.RingtoneManager
import android.media.ToneGenerator
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

// Plays the alarm sound on the alarm stream (rings in silent mode) and vibrates. A broken custom
// sound never means silence: it falls back to the default alarm, ringtone, notification sound and,
// as a last resort, a generated alarm tone.
object AlarmAudioPlayer {
    private const val MAX_RING_MS = 10 * 60 * 1000L

    private var mediaPlayer: MediaPlayer? = null
    private var fallbackRingtone: Ringtone? = null
    private var toneGenerator: ToneGenerator? = null
    private var toneRunnable: Runnable? = null
    private var vibrator: Vibrator? = null
    private var audioFocusRequest: AudioFocusRequest? = null
    private var audioManager: AudioManager? = null
    private var appContext: Context? = null

    private var currentAlarmId: String? = null
    // True while the wake-up challenge is being played: the ring is silenced on purpose.
    private var paused = false

    private var previewMediaPlayer: MediaPlayer? = null
    private var previewRingtone: Ringtone? = null

    private val mainHandler = Handler(Looper.getMainLooper())

    private val focusListener = AudioManager.OnAudioFocusChangeListener { change ->
        // An alarm must not be silenced by a call, a notification or other media: keep ringing
        // at full volume whatever focus event arrives.
        if (change == AudioManager.AUDIOFOCUS_GAIN || change == AudioManager.AUDIOFOCUS_LOSS ||
            change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT ||
            change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK
        ) {
            keepPlaying()
        }
    }

    @Synchronized
    fun isRinging(): Boolean = mediaPlayer != null || fallbackRingtone != null || toneGenerator != null

    @Synchronized
    fun isPaused(): Boolean = paused

    @Synchronized
    fun ringingAlarmId(): String? = currentAlarmId

    @Synchronized
    private fun keepPlaying() {
        try {
            mediaPlayer?.let {
                it.setVolume(1f, 1f)
                if (!it.isPlaying) it.start()
            }
        } catch (e: Exception) {
            CrashLog.record(e, "keepPlaying")
        }
    }

    @Synchronized
    fun start(
        context: Context,
        soundUriString: String? = null,
        vibrate: Boolean = true,
        alarmId: String? = null
    ) {
        stopPlayback()
        paused = false
        currentAlarmId = alarmId
        appContext = context.applicationContext

        // Keeps the CPU running while the alarm rings; released in stop() and bounded by a timeout.
        AlarmWakeLocks.acquireCpu(context, MAX_RING_MS)

        val am = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        audioManager = am
        raiseAlarmVolume(am)
        requestFocus(am)

        val soundStarted = startSound(context, soundUriString)
        CrashLog.log("alarm sound started=$soundStarted")

        // Never ring silently: if even the generated tone failed, vibration is forced on.
        if (vibrate || !soundStarted) startVibration(context)
    }

    private fun raiseAlarmVolume(am: AudioManager?) {
        try {
            am?.let {
                val maxVol = it.getStreamMaxVolume(AudioManager.STREAM_ALARM)
                val currentVol = it.getStreamVolume(AudioManager.STREAM_ALARM)
                val targetVol = (maxVol * 0.85).toInt().coerceAtLeast(1)
                if (currentVol < targetVol) {
                    it.setStreamVolume(AudioManager.STREAM_ALARM, targetVol, 0)
                }
            }
        } catch (e: Exception) {
            CrashLog.record(e, "raise alarm volume")
        }
    }

    private fun alarmAttributes(): AudioAttributes =
        AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()

    private fun requestFocus(am: AudioManager?) {
        try {
            am ?: return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE)
                    .setAudioAttributes(alarmAttributes())
                    .setAcceptsDelayedFocusGain(true)
                    .setOnAudioFocusChangeListener(focusListener, mainHandler)
                    .build()
                audioFocusRequest = req
                am.requestAudioFocus(req)
            } else {
                @Suppress("DEPRECATION")
                am.requestAudioFocus(
                    focusListener,
                    AudioManager.STREAM_ALARM,
                    AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE
                )
            }
        } catch (e: Exception) {
            CrashLog.record(e, "request audio focus")
        }
    }

    private fun abandonFocus() {
        try {
            val am = audioManager ?: return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                audioFocusRequest?.let { am.abandonAudioFocusRequest(it) }
            } else {
                @Suppress("DEPRECATION")
                am.abandonAudioFocus(focusListener)
            }
        } catch (e: Exception) {
            CrashLog.record(e, "abandon audio focus")
        }
        audioFocusRequest = null
    }

    // Custom sound first, then the system defaults. Returns true once something is audible.
    private fun startSound(context: Context, customSound: String?): Boolean {
        val candidates = mutableListOf<Uri>()
        if (!customSound.isNullOrEmpty()) {
            try {
                candidates.add(Uri.parse(customSound))
            } catch (e: Exception) {
                CrashLog.record(e, "parse custom sound uri")
            }
        }
        for (type in intArrayOf(
            RingtoneManager.TYPE_ALARM,
            RingtoneManager.TYPE_RINGTONE,
            RingtoneManager.TYPE_NOTIFICATION
        )) {
            RingtoneManager.getDefaultUri(type)?.let { if (!candidates.contains(it)) candidates.add(it) }
        }

        for ((index, uri) in candidates.withIndex()) {
            val player = tryMediaPlayer(context, uri)
            if (player != null) {
                mediaPlayer = player
                if (index > 0 && !customSound.isNullOrEmpty()) CrashLog.log("custom sound unusable, using default")
                return true
            }
        }
        for (uri in candidates) {
            val ringtone = tryRingtone(context, uri)
            if (ringtone != null) {
                fallbackRingtone = ringtone
                return true
            }
        }
        return startToneFallback()
    }

    private fun tryMediaPlayer(context: Context, uri: Uri): MediaPlayer? {
        val mp = MediaPlayer()
        return try {
            mp.setAudioAttributes(alarmAttributes())
            mp.setWakeMode(context, android.os.PowerManager.PARTIAL_WAKE_LOCK)
            try {
                mp.setDataSource(context, uri)
            } catch (e: Exception) {
                // content:// URIs from some providers only open through a file descriptor.
                context.contentResolver.openAssetFileDescriptor(uri, "r")?.use { afd ->
                    mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
                } ?: throw e
            }
            mp.isLooping = true
            mp.setOnErrorListener { player, _, _ ->
                onPlaybackError(player)
                true
            }
            mp.prepare()
            preferBuiltInSpeaker(context, mp)
            mp.start()
            mp
        } catch (e: Exception) {
            CrashLog.record(e, "media player failed for $uri")
            try {
                mp.release()
            } catch (_: Exception) {
            }
            null
        }
    }

    // Bluetooth earbuds in a drawer must not swallow the alarm: play on the phone speaker.
    private fun preferBuiltInSpeaker(context: Context, mp: MediaPlayer) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return
        try {
            val am = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
            am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
                .firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }
                ?.let { mp.setPreferredDevice(it) }
        } catch (e: Exception) {
            CrashLog.record(e, "prefer speaker")
        }
    }

    // The player died mid-ring (corrupt file, codec error): continue with the default sounds.
    private fun onPlaybackError(player: MediaPlayer) {
        synchronized(this) {
            if (player !== mediaPlayer) return
            CrashLog.log("media player error while ringing, falling back")
            try {
                player.release()
            } catch (_: Exception) {
            }
            mediaPlayer = null
            appContext?.let { startSound(it, null) }
        }
    }

    private fun tryRingtone(context: Context, uri: Uri): Ringtone? {
        return try {
            val rt = RingtoneManager.getRingtone(context, uri) ?: return null
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) rt.isLooping = true
            rt.audioAttributes = alarmAttributes()
            rt.play()
            if (rt.isPlaying) rt else null
        } catch (e: Exception) {
            CrashLog.record(e, "ringtone failed for $uri")
            null
        }
    }

    // Last resort that needs no file at all: a repeating generated alarm tone on the alarm stream.
    private fun startToneFallback(): Boolean {
        return try {
            val generator = ToneGenerator(AudioManager.STREAM_ALARM, 100)
            toneGenerator = generator
            val loop = object : Runnable {
                override fun run() {
                    toneGenerator?.startTone(ToneGenerator.TONE_CDMA_EMERGENCY_RINGBACK, 1200)
                    mainHandler.postDelayed(this, 1500)
                }
            }
            toneRunnable = loop
            mainHandler.post(loop)
            CrashLog.log("using generated alarm tone")
            true
        } catch (e: Exception) {
            CrashLog.record(e, "tone fallback")
            toneGenerator = null
            false
        }
    }

    private fun startVibration(context: Context) {
        try {
            vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }

            val pattern = longArrayOf(0, 1000, 500, 1000, 500)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                val attrs = VibrationAttributes.Builder().setUsage(VibrationAttributes.USAGE_ALARM).build()
                vibrator?.vibrate(VibrationEffect.createWaveform(pattern, 0), attrs)
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                @Suppress("DEPRECATION")
                vibrator?.vibrate(VibrationEffect.createWaveform(pattern, 0), alarmAttributes())
            } else {
                @Suppress("DEPRECATION")
                vibrator?.vibrate(pattern, 0)
            }
        } catch (e: Exception) {
            CrashLog.record(e, "vibration")
        }
    }

    @Synchronized
    fun playPreview(context: Context, soundUriString: String? = null) {
        stopPreview()

        var uri: Uri? = null
        if (!soundUriString.isNullOrEmpty()) {
            try {
                uri = Uri.parse(soundUriString)
            } catch (e: Exception) {
                CrashLog.record(e, "preview")
            }
        }
        if (uri == null) {
            uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
        }

        if (uri == null) return

        try {
            val mp = MediaPlayer()
            try {
                mp.setDataSource(context, uri)
            } catch (e: Exception) {
                context.contentResolver.openAssetFileDescriptor(uri, "r")?.use { afd ->
                    mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
                } ?: throw e
            }

            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            )
            mp.prepare()
            mp.isLooping = true
            mp.start()
            previewMediaPlayer = mp
        } catch (e: Exception) {
            // Fallback to Ringtone for preview
            try {
                val rt = RingtoneManager.getRingtone(context, uri)
                rt?.play()
                previewRingtone = rt
            } catch (ex: Exception) {
                CrashLog.record(ex, "preview")
            }
        }
    }

    @Synchronized
    fun stopPreview() {
        try {
            previewMediaPlayer?.let {
                if (it.isPlaying) {
                    it.stop()
                }
                it.release()
            }
            previewMediaPlayer = null
        } catch (e: Exception) {
            CrashLog.record(e, "preview")
        }

        try {
            previewRingtone?.stop()
            previewRingtone = null
        } catch (e: Exception) {
            CrashLog.record(e, "preview")
        }
    }

    // Stops sound and vibration without touching the ringing/paused bookkeeping.
    private fun stopPlayback() {
        try {
            mediaPlayer?.let {
                it.setOnErrorListener(null)
                if (it.isPlaying) it.stop()
                it.release()
            }
        } catch (e: Exception) {
            CrashLog.record(e, "stop media player")
        }
        mediaPlayer = null

        try {
            fallbackRingtone?.stop()
        } catch (e: Exception) {
            CrashLog.record(e, "stop ringtone")
        }
        fallbackRingtone = null

        toneRunnable?.let { mainHandler.removeCallbacks(it) }
        toneRunnable = null
        try {
            toneGenerator?.release()
        } catch (e: Exception) {
            CrashLog.record(e, "stop tone")
        }
        toneGenerator = null

        try {
            vibrator?.cancel()
        } catch (e: Exception) {
            CrashLog.record(e, "stop vibration")
        }
        vibrator = null

        abandonFocus()
        AlarmWakeLocks.releaseAll()
    }

    // Silences the ring on purpose while the challenge is played; the alarm is still active.
    @Synchronized
    fun pause() {
        stopPreview()
        stopPlayback()
        paused = true
    }

    // Ends the ring for good (challenge won, alarm cancelled, emergency snooze).
    @Synchronized
    fun stop() {
        stopPreview()
        stopPlayback()
        paused = false
        currentAlarmId = null
    }
}
