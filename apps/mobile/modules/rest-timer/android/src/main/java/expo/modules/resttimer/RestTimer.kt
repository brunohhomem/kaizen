package expo.modules.resttimer

import android.annotation.SuppressLint
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/**
 * The system draws the countdown and fires the alert, so neither depends on the app process.
 */
internal object RestTimer {
  const val EXTRA_BODY = "body"
  const val EXTRA_ENDS_AT = "endsAt"

  // Android never raises the importance of an existing channel, so the first, silent one was replaced.
  private const val CHANNEL_RUNNING_OLD = "rest-running"
  private const val CHANNEL_RUNNING = "rest-countdown"
  private const val CHANNEL_DONE = "rest-done"
  private const val RUNNING_ID = 1001
  private const val DONE_ID = 1002
  private const val REQUEST_CODE = 1001

  fun start(context: Context, endsAt: Long, title: String, body: String) {
    cancel(context)
    if (endsAt <= System.currentTimeMillis()) return

    createChannels(context)
    notify(
      context,
      RUNNING_ID,
      NotificationCompat.Builder(context, CHANNEL_RUNNING)
        .setSmallIcon(R.drawable.rest_timer_icon)
        .setContentTitle(title)
        .setContentText(body)
        .setContentIntent(openApp(context))
        .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setWhen(endsAt)
        .setShowWhen(true)
        .setUsesChronometer(true)
        .setChronometerCountDown(true)
        .setOngoing(true)
        // Android 16 Live Update: lock screen and the chip around the camera. Older versions ignore it.
        .setRequestPromotedOngoing(true)
        .setOnlyAlertOnce(true)
        .build()
    )
    scheduleAlert(context, endsAt, body)
  }

  fun cancel(context: Context) {
    // Extras do not take part in PendingIntent matching, so empty extras find the same alarm.
    alarmManager(context).cancel(alertIntent(context, 0, ""))
    NotificationManagerCompat.from(context).run {
      cancel(RUNNING_ID)
      cancel(DONE_ID)
    }
  }

  fun showFinished(context: Context, body: String) {
    createChannels(context)
    NotificationManagerCompat.from(context).cancel(RUNNING_ID)
    notify(
      context,
      DONE_ID,
      NotificationCompat.Builder(context, CHANNEL_DONE)
        .setSmallIcon(R.drawable.rest_timer_icon)
        .setContentTitle("Descanso acabou")
        .setContentText(body)
        .setContentIntent(openApp(context))
        .setCategory(NotificationCompat.CATEGORY_ALARM)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setDefaults(NotificationCompat.DEFAULT_ALL)
        .setAutoCancel(true)
        .build()
    )
  }

  fun canScheduleExact(context: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmManager(context).canScheduleExactAlarms()

  @SuppressLint("MissingPermission")
  private fun scheduleAlert(context: Context, endsAt: Long, body: String) {
    val alert = alertIntent(context, endsAt, body)
    if (canScheduleExact(context)) {
      // setAlarmClock is not rate-limited in Doze, unlike setExactAndAllowWhileIdle.
      alarmManager(context).setAlarmClock(AlarmManager.AlarmClockInfo(endsAt, openApp(context)), alert)
    } else {
      alarmManager(context).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endsAt, alert)
    }
  }

  // Without the notification permission the system drops the notification and nothing is thrown.
  @SuppressLint("MissingPermission")
  private fun notify(context: Context, id: Int, notification: Notification) {
    NotificationManagerCompat.from(context).notify(id, notification)
  }

  private fun createChannels(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val running = NotificationChannel(
      CHANNEL_RUNNING,
      "Descanso em andamento",
      // Below this, the lock screen may hide it.
      NotificationManager.IMPORTANCE_DEFAULT
    ).apply {
      setSound(null, null)
      enableVibration(false)
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    }
    val done = NotificationChannel(
      CHANNEL_DONE,
      "Fim do descanso",
      NotificationManager.IMPORTANCE_HIGH
    ).apply {
      enableVibration(true)
      vibrationPattern = longArrayOf(0, 400, 200, 400)
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    }
    context.getSystemService(NotificationManager::class.java).run {
      deleteNotificationChannel(CHANNEL_RUNNING_OLD)
      createNotificationChannels(listOf(running, done))
    }
  }

  private fun alertIntent(context: Context, endsAt: Long, body: String): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      REQUEST_CODE,
      Intent(context, RestFinishedReceiver::class.java)
        .putExtra(EXTRA_BODY, body)
        .putExtra(EXTRA_ENDS_AT, endsAt),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

  private fun openApp(context: Context): PendingIntent? =
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { intent ->
      PendingIntent.getActivity(
        context,
        REQUEST_CODE,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }

  private fun alarmManager(context: Context): AlarmManager =
    context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
}
