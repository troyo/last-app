import AVFoundation
import ExpoModulesCore

// Three small things the read-aloud guides need and no library offers: how loud the phone is set
// (to say "turn it up" when nobody could hear it), buzzing while the microphone is open (the CPR
// beat is felt as well as seen), and a microphone that doesn't hear the phone's own voice.
public class SpeakerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Speaker")

    Function("volume") { () -> Float in
      AVAudioSession.sharedInstance().outputVolume
    }

    Function("keepBuzzing") { () in
      try AVAudioSession.sharedInstance().setAllowHapticsAndSystemSoundsDuringRecording(true)
    }

    // iPhones from late 2024 on can take their own speaker out of what the microphone hears.
    // Only works with playAndRecord in the default mode, which is what guide-voice.ts sets.
    Function("cancelEcho") { () -> Bool in
      guard #available(iOS 18.2, *) else { return false }
      let session = AVAudioSession.sharedInstance()
      guard session.isEchoCancelledInputAvailable else { return false }
      try session.setPrefersEchoCancelledInput(true)
      return true
    }
  }
}
