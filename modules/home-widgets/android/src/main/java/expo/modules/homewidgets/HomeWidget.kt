package expo.modules.homewidgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject

/** One widget. All of them draw the same layout from their own entries. */
abstract class HomeWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val entry = WidgetPlan.current(context, javaClass.simpleName)
    for (id in ids) manager.updateAppWidget(id, WidgetViews.draw(context, entry, manager.getAppWidgetOptions(id), id))
    WidgetPlan.scheduleNext(context)
  }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) =
    onUpdate(context, manager, intArrayOf(id))
}

/** Runs at each change in the plan, and when the clock changes or the phone restarts. */
class RefreshReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) = WidgetPlan.refresh(context)
}

object WidgetPlan {
  private fun prefs(c: Context) = c.getSharedPreferences("home_widgets", Context.MODE_PRIVATE)

  /** Replaces the widgets named in [json]; the others keep what they had. */
  fun save(c: Context, json: String) {
    val plan = read(c)
    val news = JSONObject(json)
    for (name in news.keys()) plan.put(name, news.get(name))
    prefs(c).edit().putString("plan", plan.toString()).apply()
  }

  private fun read(c: Context): JSONObject = try {
    JSONObject(prefs(c).getString("plan", null) ?: "{}")
  } catch (e: Exception) {
    JSONObject()
  }

  private fun JSONArray.entries() = (0 until length()).map { getJSONObject(it) }

  /** The last entry that has begun, or null before the app has been opened. */
  fun current(c: Context, name: String): JSONObject? =
    read(c).optJSONArray(name)?.entries()?.lastOrNull { it.optLong("at") <= System.currentTimeMillis() }

  fun refresh(c: Context) {
    val manager = AppWidgetManager.getInstance(c)
    for (type in WIDGETS) {
      val ids = manager.getAppWidgetIds(ComponentName(c, type))
      if (ids.isNotEmpty()) type.getDeclaredConstructor().newInstance().onUpdate(c, manager, ids)
    }
  }

  /** Wakes this app's widgets at the next change. It never wakes a sleeping phone. */
  fun scheduleNext(c: Context) {
    val manager = AppWidgetManager.getInstance(c)
    val plan = read(c)
    val now = System.currentTimeMillis()
    val next = WIDGETS
      .filter { manager.getAppWidgetIds(ComponentName(c, it)).isNotEmpty() }
      .flatMap { plan.optJSONArray(it.simpleName)?.entries().orEmpty() }
      .map { it.optLong("at") }
      .filter { it > now }
      .minOrNull() ?: return
    val alarms = c.getSystemService(AlarmManager::class.java)
    val intent = PendingIntent.getBroadcast(c, 7301, Intent(c, RefreshReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExact(AlarmManager.RTC, next, intent)
    else alarms.set(AlarmManager.RTC, next, intent)
  }
}

object WidgetViews {
  private fun JSONObject.text(key: String) = optString(key, "").ifEmpty { null }

  private fun RemoteViews.show(id: Int, text: String?) {
    setViewVisibility(id, if (text == null) View.GONE else View.VISIBLE)
    if (text != null) setTextViewText(id, text)
  }

  fun draw(c: Context, e: JSONObject?, options: Bundle, widgetId: Int): RemoteViews {
    val v = RemoteViews(c.packageName, R.layout.home_widget)
    val wide = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250) >= 220
    val tall = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 150) >= 120
    val appName = c.applicationInfo.loadLabel(c.packageManager).toString()
    v.show(R.id.label, e?.text("label") ?: appName)
    v.show(R.id.title, if (e == null) "Open $appName" else e.text("title"))
    v.show(R.id.line, if (e == null) "to start this widget" else e.text("line"))
    v.show(R.id.arabic, e?.text("arabic"))
    v.show(R.id.body, e?.text("body"))

    // A live countdown that Android itself keeps running.
    val until = e?.optLong("until") ?: 0L
    val left = until - System.currentTimeMillis()
    val counting = left > 0
    v.setViewVisibility(R.id.timer, if (counting) View.VISIBLE else View.GONE)
    v.setChronometerCountDown(R.id.timer, true)
    v.setChronometer(R.id.timer, SystemClock.elapsedRealtime() + left, null, counting)
    v.show(R.id.big, if (counting) null else e?.text("big"))

    val bar = e != null && e.has("progress")
    v.setViewVisibility(R.id.bar, if (bar) View.VISIBLE else View.GONE)
    if (bar) v.setProgressBar(R.id.bar, 100, (e!!.optDouble("progress", 0.0) * 100).toInt(), false)

    val items = e?.optJSONArray("items")
    v.removeAllViews(R.id.items)
    v.setViewVisibility(R.id.items, if (items != null && wide && tall) View.VISIBLE else View.GONE)
    if (items != null && wide && tall) {
      for (i in 0 until items.length()) {
        val x = items.getJSONObject(i)
        val done = x.optBoolean("done")
        val now = x.optBoolean("now")
        val cell = RemoteViews(c.packageName, R.layout.home_widget_item)
        val tint = c.getColor(if (done) R.color.home_widget_done else if (now) R.color.home_widget_accent else R.color.home_widget_soft)
        // Plain times, like suhoor and iftar, have nothing to tick.
        cell.show(R.id.mark, if (!x.has("done")) null else if (done) "\u2713" else if (now) "\u25CF" else "\u25CB")
        cell.setTextColor(R.id.mark, tint)
        cell.setTextViewText(R.id.name, x.optString("name"))
        cell.setTextColor(R.id.name, c.getColor(if (now) R.color.home_widget_accent else R.color.home_widget_text))
        cell.setTextViewText(R.id.time, x.optString("time"))
        v.addView(R.id.items, cell)
      }
    }

    val dots = e?.text("dots")
    v.setViewVisibility(R.id.dots, if (dots != null && wide) View.VISIBLE else View.GONE)
    if (dots != null && wide) v.setImageViewBitmap(R.id.dots, drawDots(c, dots))

    val open = Intent(Intent.ACTION_VIEW, Uri.parse(e?.text("url") ?: "")).setPackage(c.packageName)
    val intent = if (e == null) c.packageManager.getLaunchIntentForPackage(c.packageName) ?: open else open
    v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(c, widgetId, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
    return v
  }

  /** Thirty days, six to a row: filled = kept, ring = missed or to come, gold = today and odd nights. */
  private fun drawDots(c: Context, dots: String): Bitmap {
    val cell = 64f
    val bitmap = Bitmap.createBitmap((cell * 6).toInt(), (cell * 5).toInt(), Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeWidth = 5f }
    dots.forEachIndexed { i, d ->
      paint.color = c.getColor(when (d) {
        'k' -> R.color.home_widget_done
        't', 'o' -> R.color.home_widget_accent
        'm' -> R.color.home_widget_soft
        else -> R.color.home_widget_track
      })
      paint.style = if (d == 'k' || d == 't') Paint.Style.FILL else Paint.Style.STROKE
      canvas.drawCircle(cell * (i % 6) + cell / 2, cell * (i / 6) + cell / 2, if (d == 't') 25f else 20f, paint)
    }
    return bitmap
  }
}
