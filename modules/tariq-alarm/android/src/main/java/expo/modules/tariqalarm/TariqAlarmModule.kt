package expo.modules.tariqalarm

import android.app.NotificationManager
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File

class AlarmRecord : Record {
  @Field val id: String = ""
  @Field val hour: Int = 3
  @Field val minute: Int = 30
  @Field val title: String = "Time for Tahajjud"
  @Field val body: String = ""
  @Field val sound: String = "tariq_gentle_chime"
  @Field val fadeSeconds: Int = 30
  @Field val snoozeMinutes: Int = 5
  @Field val vibrate: Boolean = true
  @Field val kind: String = "tahajjud"
  @Field val task: Boolean = false
}

class TariqAlarmModule : Module() {
  private val context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("TariqAlarm")

    Function("isAvailable") { true }

    AsyncFunction("getStatus") {
      val c = context
      val nm = c.getSystemService(NotificationManager::class.java)
      mapOf(
        "authorized" to NotificationManagerCompat.from(c).areNotificationsEnabled(),
        "exactAlarms" to AlarmScheduler.canScheduleExact(c),
        "fullScreen" to (Build.VERSION.SDK_INT < 34 || nm.canUseFullScreenIntent()),
      )
    }

    Function("openSettings") { kind: String ->
      val c = context
      val pkg = Uri.parse("package:${c.packageName}")
      val intent = when {
        kind == "exactAlarms" && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, pkg)
        kind == "fullScreen" && Build.VERSION.SDK_INT >= 34 -> Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkg)
        kind == "notifications" && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, c.packageName)
        else -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg)
      }
      c.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    AsyncFunction("schedule") { r: AlarmRecord ->
      val spec = AlarmSpec(r.id, r.hour, r.minute, r.title, r.body, r.sound, r.fadeSeconds, r.snoozeMinutes, r.vibrate, r.kind, r.task)
      AlarmService.ensureChannel(context)
      AlarmScheduler.schedule(context, spec)
      spec.id
    }

    AsyncFunction("cancel") { id: String -> AlarmScheduler.cancel(context, id) }

    /** Copies a sound the person picked into the app, so the alarm can still play it later. */
    AsyncFunction("importSound") { uri: String, name: String ->
      val c = context
      val dir = File(c.filesDir, "alarm_sounds").apply { mkdirs() }
      val safe = name.replace(Regex("[^A-Za-z0-9._-]"), "_")
      val out = File(dir, safe)
      c.contentResolver.openInputStream(Uri.parse(uri)).use { input ->
        requireNotNull(input) { "Could not read the sound file" }
        out.outputStream().use { input.copyTo(it) }
      }
      Uri.fromFile(out).toString()
    }

    /** "start" if the person tapped Start Tahajjud on the alarm since the app last asked. */
    Function("consumeLaunchAction") { AlarmStore.consumeLaunchAction(context) }

    /** The wake-up task is done: stop the alarm and any repeat that was waiting. */
    AsyncFunction("stopRinging") {
      val c = context
      AlarmService.taskRepeats = 0
      AlarmService.lastTaskId?.let { AlarmScheduler.cancelSnooze(c, it) }
      AlarmService.lastTaskId = null
      if (AlarmService.ringingId != null) {
        c.startService(Intent(c, AlarmService::class.java).setAction(AlarmService.ACTION_STOP))
      }
    }

    /** Rings quietly while the person works on the task, then rises again if they stop. */
    Function("quiet") { seconds: Int ->
      val c = context
      if (AlarmService.ringingId != null) {
        c.startService(Intent(c, AlarmService::class.java).setAction(AlarmService.ACTION_QUIET).putExtra(AlarmService.EXTRA_SECONDS, seconds))
      }
    }

    /** The alarm ringing now, if any. */
    Function("ringing") {
      val id = AlarmService.ringingId ?: return@Function null
      val spec = AlarmStore.get(context, id) ?: return@Function null
      mapOf("id" to spec.id, "kind" to spec.kind, "task" to spec.task)
    }

    /** Rings an alarm in a few seconds, to try the alarm screen and sound. */
    AsyncFunction("test") { r: AlarmRecord, seconds: Int ->
      val spec = AlarmSpec(AlarmScheduler.TEST_PREFIX + r.id, r.hour, r.minute, r.title, r.body, r.sound, r.fadeSeconds, r.snoozeMinutes, r.vibrate, r.kind, r.task)
      AlarmService.ensureChannel(context)
      AlarmStore.put(context, spec)
      AlarmScheduler.fireIn(context, spec.id, seconds * 1000L)
    }
  }
}
