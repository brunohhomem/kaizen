package expo.modules.resttimer

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class RestFinishedReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    RestTimer.showFinished(context, intent.getStringExtra(RestTimer.EXTRA_BODY).orEmpty())
  }
}
