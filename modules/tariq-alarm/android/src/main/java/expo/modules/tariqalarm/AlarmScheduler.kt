package expo.modules.tariqalarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import java.util.Calendar

object AlarmScheduler {
  const val ACTION_FIRE = "expo.modules.tariqalarm.FIRE"
  const val EXTRA_ID = "alarmId"
  const val EXTRA_SNOOZE = "snooze"
  /** Alarms made by "Try it" only ring once. */
  const val TEST_PREFIX = "test-"

  private fun manager(c: Context) = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager

  fun canScheduleExact(c: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager(c).canScheduleExactAlarms()

  private fun fireIntent(c: Context, id: String, snooze: Boolean): PendingIntent {
    val intent = Intent(c, AlarmReceiver::class.java).setAction(ACTION_FIRE).putExtra(EXTRA_ID, id).putExtra(EXTRA_SNOOZE, snooze)
    val code = (if (snooze) "snooze:$id" else id).hashCode()
    return PendingIntent.getBroadcast(c, code, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  private fun showIntent(c: Context): PendingIntent? {
    val launch = c.packageManager.getLaunchIntentForPackage(c.packageName) ?: return null
    return PendingIntent.getActivity(c, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  /** Next time this alarm's hour:minute comes round. */
  fun nextTrigger(spec: AlarmSpec, now: Long = System.currentTimeMillis()): Long {
    val cal = Calendar.getInstance().apply {
      timeInMillis = now
      set(Calendar.HOUR_OF_DAY, spec.hour)
      set(Calendar.MINUTE, spec.minute)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }
    if (cal.timeInMillis <= now + 1000) cal.add(Calendar.DAY_OF_YEAR, 1)
    return cal.timeInMillis
  }

  private fun setAt(c: Context, at: Long, pi: PendingIntent) {
    val am = manager(c)
    if (canScheduleExact(c)) {
      // An alarm clock: exact, shown in the status bar, and allowed to start the alarm screen.
      am.setAlarmClock(AlarmManager.AlarmClockInfo(at, showIntent(c)), pi)
    } else {
      // Without the exact-alarm permission Android may delay this by a few minutes.
      am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
    }
  }

  fun schedule(c: Context, spec: AlarmSpec) {
    AlarmStore.put(c, spec)
    setAt(c, nextTrigger(spec), fireIntent(c, spec.id, false))
  }

  fun snooze(c: Context, id: String, minutes: Int) = fireIn(c, id, minutes * 60_000L)

  /** One ring after a delay, without touching the daily schedule (snooze and "Try it"). */
  fun fireIn(c: Context, id: String, delayMs: Long) {
    setAt(c, System.currentTimeMillis() + delayMs, fireIntent(c, id, true))
  }

  /** Calls off a pending re-ring (snooze, or the repeat of an unfinished wake-up task). */
  fun cancelSnooze(c: Context, id: String) = manager(c).cancel(fireIntent(c, id, true))

  fun cancel(c: Context, id: String) {
    manager(c).cancel(fireIntent(c, id, false))
    manager(c).cancel(fireIntent(c, id, true))
    AlarmStore.remove(c, id)
  }

  fun rescheduleAll(c: Context) = AlarmStore.all(c).filterNot { it.id.startsWith(TEST_PREFIX) }.forEach { setAt(c, nextTrigger(it), fireIntent(c, it.id, false)) }
}
