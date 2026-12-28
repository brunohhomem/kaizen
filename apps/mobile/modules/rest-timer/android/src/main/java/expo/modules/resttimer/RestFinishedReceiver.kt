package expo.modules.resttimer

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class RestFinishedReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val now = System.currentTimeMillis()
    RestTimer.showFinished(context, intent.getStringExtra(RestTimer.EXTRA_BODY).orEmpty())
    DelayLog.add(context, now - intent.getLongExtra(RestTimer.EXTRA_ENDS_AT, now))
  }
}
