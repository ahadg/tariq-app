package expo.modules.homewidgets

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** The app hands over what the widgets show for the next days (src/widgets/plan.ts). */
class HomeWidgetsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("HomeWidgets")

    Function("setPlan") { json: String ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      WidgetPlan.save(context, json)
      WidgetPlan.refresh(context)
    }
  }
}
