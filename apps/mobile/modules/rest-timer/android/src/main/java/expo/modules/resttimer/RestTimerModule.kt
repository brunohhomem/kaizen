package expo.modules.resttimer

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class RestTimerModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("RestTimer")

    // endsAt is a Double because JavaScript numbers do not fit in an Int.
    Function("start") { endsAt: Double, title: String, body: String ->
      RestTimer.start(context, endsAt.toLong(), title, body)
    }

    Function("cancel") {
      RestTimer.cancel(context)
    }

    Function("canScheduleExact") {
      RestTimer.canScheduleExact(context)
    }

    Function("recentDelays") {
      DelayLog.recent(context)
    }
  }
}
