package expo.modules.tariqalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

/**
 * Rings one alarm: a sound that rises from a whisper to full volume, a soft
 * vibration once it is halfway up, and the full-screen alarm over the lock screen.
 */
class AlarmService : Service() {
  companion object {
    const val ACTION_RING = "expo.modules.tariqalarm.RING"
    const val ACTION_START = "expo.modules.tariqalarm.START"
    const val ACTION_SNOOZE = "expo.modules.tariqalarm.SNOOZE"
    const val ACTION_STOP = "expo.modules.tariqalarm.STOP"
    /** Opens the app for the wake-up task; the alarm keeps ringing, quietly. */
    const val ACTION_TASK = "expo.modules.tariqalarm.TASK"
    const val ACTION_QUIET = "expo.modules.tariqalarm.QUIET"
    const val EXTRA_SECONDS = "seconds"
    private const val QUIET_VOLUME = 0.12f
    /** An unfinished wake-up task rings again this long after the alarm times out, at most MAX_TASK_REPEATS times. */
    private const val TASK_REPEAT_MS = 60_000L
    private const val MAX_TASK_REPEATS = 3
    private const val CHANNEL = "tariq_tahajjud_alarm"
    private const val NOTIFICATION_ID = 7301
    private const val FADE_FROM = 0.03f
    private const val TIMEOUT_MS = 10 * 60_000L

    /** The alarm ringing right now, for the alarm screen. */
    @Volatile var ringingId: String? = null
    /** The alarm whose wake-up task isn't done yet, and how often it has rung again. */
    @Volatile var lastTaskId: String? = null
    @Volatile var taskRepeats = 0

    fun ensureChannel(c: Context) {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
      val nm = c.getSystemService(NotificationManager::class.java)
      if (nm.getNotificationChannel(CHANNEL) != null) return
      val ch = NotificationChannel(CHANNEL, "Tahajjud alarm", NotificationManager.IMPORTANCE_HIGH).apply {
        description = "The full-screen Tahajjud alarm"
        setSound(null, null) // the alarm plays its own sound, so it can fade in
        enableVibration(false)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      }
      nm.createNotificationChannel(ch)
    }

    private fun actionIntent(c: Context, action: String, id: String, code: Int) = PendingIntent.getService(
      c, code, Intent(c, AlarmService::class.java).setAction(action).putExtra(AlarmScheduler.EXTRA_ID, id),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    fun buildNotification(c: Context, spec: AlarmSpec): Notification {
      ensureChannel(c)
      val screen = PendingIntent.getActivity(
        c, 1, Intent(c, AlarmActivity::class.java).putExtra(AlarmScheduler.EXTRA_ID, spec.id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
      val icon = c.applicationInfo.icon.takeIf { it != 0 } ?: android.R.drawable.ic_lock_idle_alarm
      return NotificationCompat.Builder(c, CHANNEL)
        .setSmallIcon(icon)
        .setContentTitle(spec.title)
        .setContentText(spec.body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(spec.body))
        .setCategory(NotificationCompat.CATEGORY_ALARM)
        .setPriority(NotificationCompat.PRIORITY_MAX)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setOngoing(true)
        .setAutoCancel(false)
        .setContentIntent(screen)
        .setFullScreenIntent(screen, true)
        .apply {
          if (spec.task) {
            // No plain Stop: the alarm ends when the wake-up task is done.
            addAction(0, "Wake-up task", actionIntent(c, ACTION_TASK, spec.id, 5))
            addAction(0, "Snooze ${spec.snoozeMinutes} min", actionIntent(c, ACTION_SNOOZE, spec.id, 3))
          } else {
            addAction(0, if (spec.isFajr) "I'm up" else "Start Tahajjud", actionIntent(c, ACTION_START, spec.id, 2))
            addAction(0, "Snooze ${spec.snoozeMinutes} min", actionIntent(c, ACTION_SNOOZE, spec.id, 3))
            addAction(0, "Stop", actionIntent(c, ACTION_STOP, spec.id, 4))
          }
        }
        .build()
    }

    /** Used only when the service can't start: the screen still shows, with the phone's alarm sound. */
    fun postAlarmNotification(c: Context, spec: AlarmSpec, withSound: Boolean) {
      val n = buildNotification(c, spec)
      if (withSound) {
        @Suppress("DEPRECATION")
        n.sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
      }
      c.getSystemService(NotificationManager::class.java).notify(NOTIFICATION_ID, n)
    }

    /** Opens the app; it reads the action and starts tonight's Tahajjud session. */
    fun openApp(c: Context, action: String) {
      AlarmStore.setLaunchAction(c, action)
      val launch = c.packageManager.getLaunchIntentForPackage(c.packageName) ?: return
      launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      c.startActivity(launch)
    }
  }

  private val handler = Handler(Looper.getMainLooper())
  private var player: MediaPlayer? = null
  private var vibrator: Vibrator? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var startedAt = 0L

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val id = intent?.getStringExtra(AlarmScheduler.EXTRA_ID)
    when (intent?.action) {
      ACTION_RING -> {
        val spec = id?.let { AlarmStore.get(this, it) }
        if (spec == null) { stopSelf(); return START_NOT_STICKY }
        ring(spec)
      }
      ACTION_START -> {
        val spec = id?.let { AlarmStore.get(this, it) }
        finish()
        openApp(this, if (spec?.isFajr == true) "fajr" else "start")
      }
      ACTION_TASK -> {
        val spec = id?.let { AlarmStore.get(this, it) }
        if (ringingId != null) quiet(60) // keep ringing softly while the task is on screen
        sendBroadcast(Intent(AlarmActivity.ACTION_CLOSE).setPackage(packageName))
        openApp(this, "task:${spec?.kind ?: "tahajjud"}")
        if (ringingId == null) stopSelf()
      }
      ACTION_QUIET -> {
        if (ringingId != null) quiet(intent.getIntExtra(EXTRA_SECONDS, 45)) else stopSelf()
      }
      ACTION_SNOOZE -> {
        val spec = id?.let { AlarmStore.get(this, it) }
        if (spec != null) AlarmScheduler.snooze(this, spec.id, spec.snoozeMinutes)
        finish()
      }
      else -> finish()
    }
    return START_NOT_STICKY
  }

  private var currentSpec: AlarmSpec? = null
  private var fadeStep: Runnable? = null
  private val riseAgain = Runnable { fadeFrom(QUIET_VOLUME, 6) }

  private fun ring(spec: AlarmSpec) {
    stopSound()
    ringingId = spec.id
    currentSpec = spec
    if (spec.task) {
      if (lastTaskId != spec.id) taskRepeats = 0
      lastTaskId = spec.id
    }
    startedAt = System.currentTimeMillis()
    val notification = buildNotification(this, spec)
    ServiceCompat.startForeground(
      this, NOTIFICATION_ID, notification,
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0,
    )
    @Suppress("DEPRECATION")
    wakeLock = (getSystemService(Context.POWER_SERVICE) as PowerManager)
      .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "tariq:alarm").apply { acquire(TIMEOUT_MS) }
    // Bring the alarm screen up straight away when we are allowed to.
    try {
      startActivity(Intent(this, AlarmActivity::class.java).putExtra(AlarmScheduler.EXTRA_ID, spec.id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (_: Exception) {
      // The full-screen notification shows it instead.
    }
    playSound(spec)
    if (spec.vibrate) handler.postDelayed({ vibrate() }, spec.fadeSeconds * 500L)
    handler.postDelayed({ timedOut() }, TIMEOUT_MS)
  }

  /** Nobody answered. A wake-up task that isn't done rings again in a minute, a few times. */
  private fun timedOut() {
    val spec = currentSpec
    if (spec != null && spec.task && lastTaskId == spec.id && taskRepeats < MAX_TASK_REPEATS) {
      taskRepeats++
      AlarmScheduler.fireIn(this, spec.id, TASK_REPEAT_MS)
    }
    finish()
  }

  /** Drops to a whisper for a while, then rises back to full if the task isn't done. */
  private fun quiet(seconds: Int) {
    fadeStep?.let { handler.removeCallbacks(it) }
    handler.removeCallbacks(riseAgain)
    try { player?.setVolume(QUIET_VOLUME, QUIET_VOLUME) } catch (_: Exception) {}
    handler.postDelayed(riseAgain, seconds.coerceIn(5, 300) * 1000L)
  }

  private fun soundUri(spec: AlarmSpec): Uri {
    if (spec.sound.startsWith("file://") || spec.sound.startsWith("content://")) return Uri.parse(spec.sound)
    val res = resources.getIdentifier(spec.sound, "raw", packageName)
    return if (res != 0) Uri.parse("android.resource://$packageName/$res") else RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
  }

  private fun playSound(spec: AlarmSpec) {
    val mp = MediaPlayer()
    mp.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
    try {
      mp.setDataSource(this, soundUri(spec))
    } catch (_: Exception) {
      mp.reset()
      mp.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build())
      mp.setDataSource(this, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM))
    }
    mp.isLooping = true
    mp.setVolume(FADE_FROM, FADE_FROM)
    mp.setOnPreparedListener { it.start(); fadeFrom(FADE_FROM, spec.fadeSeconds) }
    mp.prepareAsync()
    player = mp
  }

  /** Rises slowly at first, then faster, like a voice getting closer. */
  private fun fadeFrom(from: Float, seconds: Int) {
    fadeStep?.let { handler.removeCallbacks(it) }
    val total = (seconds.coerceAtLeast(1)) * 1000L
    val begun = System.currentTimeMillis()
    val step = object : Runnable {
      override fun run() {
        val mp = player ?: return
        val k = ((System.currentTimeMillis() - begun).toFloat() / total).coerceIn(0f, 1f)
        val v = from + (1f - from) * k * k
        try { mp.setVolume(v, v) } catch (_: Exception) { return }
        if (k < 1f) handler.postDelayed(this, 200)
      }
    }
    fadeStep = step
    handler.post(step)
  }

  private fun vibrate() {
    val v = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
    } else {
      @Suppress("DEPRECATION") getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
    }
    vibrator = v
    val pattern = longArrayOf(0, 300, 900, 300, 2400)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) v.vibrate(VibrationEffect.createWaveform(pattern, 0))
    else @Suppress("DEPRECATION") v.vibrate(pattern, 0)
  }

  private fun stopSound() {
    handler.removeCallbacksAndMessages(null)
    player?.let { try { it.stop() } catch (_: Exception) {}; it.release() }
    player = null
    vibrator?.cancel()
    vibrator = null
  }

  private fun finish() {
    stopSound()
    ringingId = null
    currentSpec = null
    wakeLock?.let { if (it.isHeld) it.release() }
    wakeLock = null
    sendBroadcast(Intent(AlarmActivity.ACTION_CLOSE).setPackage(packageName))
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
    getSystemService(NotificationManager::class.java).cancel(NOTIFICATION_ID)
    stopSelf()
  }

  override fun onDestroy() {
    stopSound()
    super.onDestroy()
  }
}
