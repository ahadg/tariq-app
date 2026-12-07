package expo.modules.tariqalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != AlarmScheduler.ACTION_FIRE) return
    val id = intent.getStringExtra(AlarmScheduler.EXTRA_ID) ?: return
    val spec = AlarmStore.get(context, id) ?: return
    // Daily alarms are one-shot on Android, so book tomorrow's straight away.
    if (!intent.getBooleanExtra(AlarmScheduler.EXTRA_SNOOZE, false)) AlarmScheduler.schedule(context, spec)
    val service = Intent(context, AlarmService::class.java).setAction(AlarmService.ACTION_RING).putExtra(AlarmScheduler.EXTRA_ID, id)
    try {
      ContextCompat.startForegroundService(context, service)
    } catch (e: Exception) {
      // Some phones refuse to start the service from the background: show the alarm without it.
      AlarmService.postAlarmNotification(context, spec, withSound = true)
    }
  }
}

class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) = AlarmScheduler.rescheduleAll(context)
}
