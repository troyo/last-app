import ExpoModulesCore

/// The fix itself is in TypingFix.m and starts with the app. This only says whether it's on.
public class TypingModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Typing")

    Constant("on") { TypingFix.isOn }
  }
}
