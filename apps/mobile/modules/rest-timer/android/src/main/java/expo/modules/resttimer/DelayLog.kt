package expo.modules.resttimer

import android.content.Context

/** How late the last alerts fired, in ms, newest first. Lets the phone setup screen show the result. */
internal object DelayLog {
  private const val PREFS = "rest-timer"
  private const val KEY = "delays"
  private const val LIMIT = 10

  fun add(context: Context, delayMs: Long) {
    val delays = (listOf(delayMs.toDouble()) + recent(context)).take(LIMIT)
    prefs(context).edit().putString(KEY, delays.joinToString(",") { it.toLong().toString() }).apply()
  }

  fun recent(context: Context): List<Double> =
    prefs(context).getString(KEY, "").orEmpty().split(",").mapNotNull { it.toDoubleOrNull() }

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
}
