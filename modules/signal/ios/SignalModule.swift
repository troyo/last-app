import AVFoundation
import ExpoModulesCore

// The flashlight and a loud tone, switched on and off in time with the SOS flashes. The camera is
// never opened: the flashlight only needs its own switch.
public class SignalModule: Module {
  private let queue = DispatchQueue(label: "lastapp.signal", qos: .userInteractive)
  private var tone: Tone?

  public func definition() -> ModuleDefinition {
    Name("Signal")

    Function("light") { (on: Bool) in
      self.queue.async { self.torch(on) }
    }

    Function("sound") { (on: Bool) in
      self.queue.async {
        if self.tone == nil {
          if !on { return }
          self.tone = Tone()
        }
        self.tone?.set(on)
      }
    }

    Function("end") { () in
      self.queue.async { self.end() }
    }

    OnDestroy {
      self.queue.async { self.end() }
    }
  }

  private func end() {
    torch(false)
    tone?.stop()
    tone = nil
  }

  private func torch(_ on: Bool) {
    guard let lamp = AVCaptureDevice.default(for: .video), lamp.hasTorch, lamp.isTorchAvailable,
      (try? lamp.lockForConfiguration()) != nil
    else { return }
    if on {
      try? lamp.setTorchModeOn(level: AVCaptureDevice.maxAvailableTorchLevel)
    } else {
      lamp.torchMode = .off
    }
    lamp.unlockForConfiguration()
  }
}

/// About 3,000 Hz, where a phone's small speaker is loudest and people hear best.
private final class Tone {
  private let engine = AVAudioEngine()
  private let level = UnsafeMutablePointer<Float>.allocate(capacity: 1)

  init?() {
    level.pointee = 0
    let session = AVAudioSession.sharedInstance()
    do {
      // "playback" is heard with the phone on silent.
      try session.setCategory(.playback, mode: .default)
      try session.setActive(true)
    } catch { return nil }
    let rate = engine.outputNode.outputFormat(forBus: 0).sampleRate
    guard rate > 0, let format = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 1)
    else { return nil }
    let level = self.level
    var phase: Double = 0
    var gain: Float = 0
    let source = AVAudioSourceNode(format: format) { _, _, frames, buffers in
      let list = UnsafeMutableAudioBufferListPointer(buffers)
      for i in 0..<Int(frames) {
        // Eases in and out over a few milliseconds, so there are no clicks.
        gain += (level.pointee - gain) * 0.01
        let wave = Float(sin(phase) + sin(phase * 3) / 3)
        phase += 2 * .pi * 3000 / rate
        if phase > 2 * .pi { phase -= 2 * .pi }
        for b in list { b.mData?.assumingMemoryBound(to: Float.self)[i] = wave * gain }
      }
      return noErr
    }
    engine.attach(source)
    engine.connect(source, to: engine.mainMixerNode, format: format)
    do { try engine.start() } catch { return nil }
  }

  func set(_ on: Bool) { level.pointee = on ? 0.95 : 0 }

  func stop() {
    engine.stop()
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
  }

  deinit {
    engine.stop()
    level.deallocate()
  }
}
