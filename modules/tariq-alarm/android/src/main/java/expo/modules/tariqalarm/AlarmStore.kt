package expo.modules.tariqalarm

import android.content.Context
import org.json.JSONObject

/** One daily Tahajjud alarm, kept on the device so it survives restarts. */
data class AlarmSpec(
  val id: String,
  val hour: Int,
  val minute: Int,
  val title: String,
  val body: String,
  /** "tariq_gentle_chime", "tariq_soft_dawn", or a file:// path to the person's own sound */
  val sound: String,
  val fadeSeconds: Int,
  val snoozeMinutes: Int,
  val vibrate: Boolean,
  /** "tahajjud" or "fajr" */
  val kind: String = "tahajjud",
  /** True when the alarm only stops after a wake-up task in the app. */
  val task: Boolean = false,
) {
  val isFajr get() = kind == "fajr"

  fun toJson(): JSONObject = JSONObject()
    .put("id", id).put("hour", hour).put("minute", minute)
    .put("title", title).put("body", body).put("sound", sound)
    .put("fadeSeconds", fadeSeconds).put("snoozeMinutes", snoozeMinutes).put("vibrate", vibrate)
    .put("kind", kind).put("task", task)

  companion object {
    fun fromJson(j: JSONObject) = AlarmSpec(
      id = j.getString("id"),
      hour = j.getInt("hour"),
      minute = j.getInt("minute"),
      title = j.optString("title", "Time for Tahajjud"),
      body = j.optString("body", ""),
      sound = j.optString("sound", "tariq_gentle_chime"),
      fadeSeconds = j.optInt("fadeSeconds", 30),
      snoozeMinutes = j.optInt("snoozeMinutes", 5),
      vibrate = j.optBoolean("vibrate", true),
      kind = j.optString("kind", "tahajjud"),
      task = j.optBoolean("task", false),
    )
  }
}

object AlarmStore {
  private const val PREFS = "tariq.alarm"
  private const val ALARMS = "alarms"
  private const val LAUNCH_ACTION = "launchAction"

  private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun all(c: Context): List<AlarmSpec> {
    val raw = prefs(c).getString(ALARMS, null) ?: return emptyList()
    val obj = JSONObject(raw)
    return obj.keys().asSequence().map { AlarmSpec.fromJson(obj.getJSONObject(it)) }.toList()
  }

  fun get(c: Context, id: String) = all(c).firstOrNull { it.id == id }

  fun put(c: Context, spec: AlarmSpec) {
    val obj = JSONObject(prefs(c).getString(ALARMS, null) ?: "{}")
    obj.put(spec.id, spec.toJson())
    prefs(c).edit().putString(ALARMS, obj.toString()).apply()
  }

  fun remove(c: Context, id: String) {
    val obj = JSONObject(prefs(c).getString(ALARMS, null) ?: "{}")
    obj.remove(id)
    prefs(c).edit().putString(ALARMS, obj.toString()).apply()
  }

  /** What the person chose on the alarm screen, read once by the app when it opens. */
  fun setLaunchAction(c: Context, action: String) = prefs(c).edit().putString(LAUNCH_ACTION, action).apply()

  fun consumeLaunchAction(c: Context): String? {
    val p = prefs(c)
    val action = p.getString(LAUNCH_ACTION, null)
    if (action != null) p.edit().remove(LAUNCH_ACTION).apply()
    return action
  }
}
