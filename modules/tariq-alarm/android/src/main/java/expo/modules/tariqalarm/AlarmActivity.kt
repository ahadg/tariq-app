package expo.modules.tariqalarm

import android.app.Activity
import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.animation.AlphaAnimation
import android.view.animation.Animation
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.ContextCompat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** The full-screen Tahajjud alarm, shown over the lock screen. */
class AlarmActivity : Activity() {
  companion object {
    const val ACTION_CLOSE = "expo.modules.tariqalarm.CLOSE"
    private const val GOLD = 0xFFFDE68A.toInt()
    private const val GOLD_DEEP = 0xFFCA8A04.toInt()
    private const val INK = 0xFF0B1120.toInt()
  }

  private val handler = Handler(Looper.getMainLooper())
  private lateinit var clock: TextView
  private var spec: AlarmSpec? = null
  private val closer = object : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) = finish()
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    showOverLockScreen()
    spec = intent.getStringExtra(AlarmScheduler.EXTRA_ID)?.let { AlarmStore.get(this, it) }
    setContentView(buildView())
    ContextCompat.registerReceiver(this, closer, IntentFilter(ACTION_CLOSE), ContextCompat.RECEIVER_NOT_EXPORTED)
    tick()
  }

  private fun showOverLockScreen() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    window.statusBarColor = Color.TRANSPARENT
    window.navigationBarColor = 0xFF05070F.toInt()
  }

  private fun dp(v: Float) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, resources.displayMetrics)
  private fun dpi(v: Int) = dp(v.toFloat()).toInt()

  private fun text(s: String, size: Float, color: Int, bold: Boolean = false) = TextView(this).apply {
    text = s
    setTextColor(color)
    setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
    typeface = if (bold) Typeface.create("sans-serif-medium", Typeface.BOLD) else Typeface.create("sans-serif", Typeface.NORMAL)
    gravity = Gravity.CENTER
  }

  private fun button(label: String, filled: Boolean, onTap: () -> Unit) = TextView(this).apply {
    text = label
    gravity = Gravity.CENTER
    setTextSize(TypedValue.COMPLEX_UNIT_SP, if (filled) 19f else 17f)
    typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
    setTextColor(if (filled) INK else GOLD)
    background = GradientDrawable().apply {
      cornerRadius = dp(32f)
      if (filled) {
        orientation = GradientDrawable.Orientation.TL_BR
        colors = intArrayOf(GOLD, GOLD_DEEP)
      } else {
        setColor(0x14FDE68A)
        setStroke(dpi(1), 0x66FDE68A)
      }
    }
    isClickable = true
    isFocusable = true
    contentDescription = label
    setOnClickListener { onTap() }
    layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dpi(if (filled) 66 else 56)).apply { topMargin = dpi(12) }
  }

  private fun buildView(): View {
    val root = FrameLayout(this).apply {
      background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(0xFF1E1B4B.toInt(), 0xFF0B1028.toInt(), 0xFF05070F.toInt()))
    }
    val column = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setPadding(dpi(28), dpi(72), dpi(28), dpi(40))
    }

    // A softly breathing moon.
    val moon = text(if (spec?.isFajr == true) "☼" else "☾", 84f, GOLD).apply {
      background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(0x22FDE68A) }
      layoutParams = LinearLayout.LayoutParams(dpi(150), dpi(150))
    }
    moon.startAnimation(AlphaAnimation(0.55f, 1f).apply { duration = 2600; repeatMode = Animation.REVERSE; repeatCount = Animation.INFINITE })
    column.addView(moon)

    clock = text("", 64f, Color.WHITE, bold = true).apply { setPadding(0, dpi(18), 0, 0) }
    column.addView(clock)
    column.addView(text((spec?.title ?: if (spec?.isFajr == true) "Time for Fajr" else "Time for Tahajjud").uppercase(Locale.getDefault()), 14f, GOLD, bold = true).apply { letterSpacing = 0.12f; setPadding(0, dpi(4), 0, 0) })
    column.addView(text(spec?.body ?: "Your Lord is calling in the last third of the night.", 16f, 0xCCE2E8F0.toInt()).apply { setPadding(dpi(8), dpi(14), dpi(8), 0); setLineSpacing(0f, 1.25f) })

    column.addView(View(this), LinearLayout.LayoutParams(1, 0, 1f))

    val fajr = spec?.isFajr == true
    if (spec?.task == true) {
      // The alarm only stops once the wake-up task in the app is done.
      column.addView(button("Do your wake-up task", true) { send(AlarmService.ACTION_TASK) })
      column.addView(button("Snooze ${spec?.snoozeMinutes ?: 5} min", false) { send(AlarmService.ACTION_SNOOZE) })
      column.addView(text("The alarm keeps ringing softly until your task is done", 12f, 0x66E2E8F0.toInt()).apply { setPadding(0, dpi(18), 0, 0) })
    } else {
      column.addView(button(if (fajr) "I'm up for Fajr" else "Start Tahajjud", true) { send(AlarmService.ACTION_START) })
      column.addView(button("Snooze ${spec?.snoozeMinutes ?: 5} min", false) { send(AlarmService.ACTION_SNOOZE) })
      column.addView(text("Stop alarm", 15f, 0x99E2E8F0.toInt()).apply {
        setPadding(0, dpi(18), 0, dpi(6))
        isClickable = true
        contentDescription = "Stop alarm"
        setOnClickListener { send(AlarmService.ACTION_STOP) }
      })
      column.addView(text(if (fajr) "Tap I'm up to count your Fajr wake-up" else "Tap Start Tahajjud to keep your streak", 12f, 0x66E2E8F0.toInt()).apply { setPadding(0, dpi(4), 0, 0) })
    }

    root.addView(column, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
    return root
  }

  private fun tick() {
    clock.text = android.text.format.DateFormat.getTimeFormat(this).format(Date())
    handler.postDelayed({ tick() }, 5_000)
  }

  private fun send(action: String) {
    val id = spec?.id ?: AlarmService.ringingId
    startService(Intent(this, AlarmService::class.java).setAction(action).putExtra(AlarmScheduler.EXTRA_ID, id))
    if (action == AlarmService.ACTION_START || action == AlarmService.ACTION_TASK) {
      // Ask to unlock so the app can open on top.
      val km = getSystemService(KeyguardManager::class.java)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && km.isKeyguardLocked) km.requestDismissKeyguard(this, null)
    }
    finish()
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    try { unregisterReceiver(closer) } catch (_: Exception) {}
    super.onDestroy()
  }

  @Deprecated("Back does nothing: choose an action on the alarm.")
  override fun onBackPressed() {}
}
