import AVFoundation
import ExpoModulesCore

// Two small things the read-aloud guides need and no library offers: how loud the phone is set
// (to say "turn it up" when nobody could hear it), and buzzing while the microphone is open
// (the CPR beat is felt as well as seen).
public class SpeakerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Speaker")

    Function("volume") { () -> Float in
      AVAudioSession.sharedInstance().outputVolume
    }

    Function("keepBuzzing") { () in
      try AVAudioSession.sharedInstance().setAllowHapticsAndSystemSoundsDuringRecording(true)
    }
  }
}
