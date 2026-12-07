import ExpoModulesCore
import Foundation
#if canImport(AlarmKit)
import AlarmKit
import AppIntents
import SwiftUI
#endif

private let launchActionKey = "tariq.alarm.launchAction"
private let idsKey = "tariq.alarm.ids" // our alarm id -> AlarmKit UUID

/** Library/Sounds, where iOS reads custom alarm and notification sounds from. */
private func alarmSoundsDirectory() throws -> URL {
  let lib = try FileManager.default.url(for: .libraryDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
  let dir = lib.appendingPathComponent("Sounds", isDirectory: true)
  try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
  return dir
}

struct AlarmRecord: Record {
  @Field var id: String = ""
  @Field var hour: Int = 3
  @Field var minute: Int = 30
  @Field var title: String = "Time for Tahajjud"
  @Field var body: String = ""
  @Field var sound: String = "tariq_gentle_chime"
  @Field var fadeSeconds: Int = 30
  @Field var snoozeMinutes: Int = 5
  @Field var vibrate: Bool = true
}

public class TariqAlarmModule: Module {
  public func definition() -> ModuleDefinition {
    Name("TariqAlarm")

    Function("isAvailable") { () -> Bool in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) { return true }
      #endif
      return false
    }

    AsyncFunction("getStatus") { () async -> [String: Bool] in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        let authorized = AlarmManager.shared.authorizationState == .authorized
        return ["authorized": authorized, "exactAlarms": true, "fullScreen": true]
      }
      #endif
      return ["authorized": false, "exactAlarms": false, "fullScreen": false]
    }

    AsyncFunction("requestAuthorization") { () async throws -> Bool in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        let state = try await AlarmManager.shared.requestAuthorization()
        return state == .authorized
      }
      #endif
      return false
    }

    Function("openSettings") { (_: String) in
      DispatchQueue.main.async {
        if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url) }
      }
    }

    AsyncFunction("schedule") { (r: AlarmRecord) async throws -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        try await TahajjudAlarms.schedule(r)
        return r.id
      }
      #endif
      throw Exception(name: "Unavailable", description: "Alarms need iOS 26 or newer")
    }

    AsyncFunction("cancel") { (id: String) in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) { TahajjudAlarms.cancel(id) }
      #endif
    }

    /** Copies a sound the person picked into Library/Sounds, where alarm sounds are read from. */
    AsyncFunction("importSound") { (uri: String, name: String) throws -> String in
      guard let src = URL(string: uri) else { throw Exception(name: "BadFile", description: "Could not read the sound file") }
      let dir = try alarmSoundsDirectory()
      let safe = name.replacingOccurrences(of: "[^A-Za-z0-9._-]", with: "_", options: .regularExpression)
      let dest = dir.appendingPathComponent(safe)
      try? FileManager.default.removeItem(at: dest)
      try FileManager.default.copyItem(at: src, to: dest)
      return "file://" + dest.path
    }

    Function("consumeLaunchAction") { () -> String? in
      let d = UserDefaults.standard
      let action = d.string(forKey: launchActionKey)
      if action != nil { d.removeObject(forKey: launchActionKey) }
      return action
    }

    /** Rings once after a short delay, to try the alarm. */
    AsyncFunction("test") { (r: AlarmRecord, seconds: Int) async throws in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        try await TahajjudAlarms.schedule(r, after: TimeInterval(max(seconds, 1)))
        return
      }
      #endif
      throw Exception(name: "Unavailable", description: "Alarms need iOS 26 or newer")
    }
  }
}

#if canImport(AlarmKit)
@available(iOS 26.0, *)
struct TahajjudMetadata: AlarmMetadata {}

/** The "Start Tahajjud" button on the alarm: stops it and opens the app to start the session. */
@available(iOS 26.0, *)
struct StartTahajjudIntent: LiveActivityIntent {
  static var title: LocalizedStringResource = "Start Tahajjud"
  static var description = IntentDescription("Opens Tariq and starts tonight's Tahajjud.")
  static var openAppWhenRun = true

  @Parameter(title: "Alarm")
  var alarmID: String

  init() {}
  init(alarmID: String) { self.alarmID = alarmID }

  func perform() async throws -> some IntentResult {
    UserDefaults.standard.set("start", forKey: launchActionKey)
    if let uuid = UUID(uuidString: alarmID) { try? AlarmManager.shared.stop(id: uuid) }
    return .result()
  }
}

@available(iOS 26.0, *)
enum TahajjudAlarms {
  private static func ids() -> [String: String] { UserDefaults.standard.dictionary(forKey: idsKey) as? [String: String] ?? [:] }
  private static func saveIds(_ v: [String: String]) { UserDefaults.standard.set(v, forKey: idsKey) }

  /** A bundled sound by name, or the file name of one the person imported into Library/Sounds. */
  private static func soundName(_ sound: String) -> String {
    if sound.hasPrefix("file://") { return URL(string: sound)?.lastPathComponent ?? "tariq_gentle_chime.wav" }
    return sound.hasSuffix(".wav") ? sound : sound + ".wav"
  }

  static func schedule(_ r: AlarmRecord, after delay: TimeInterval? = nil) async throws {
    let manager = AlarmManager.shared
    if manager.authorizationState != .authorized {
      guard try await manager.requestAuthorization() == .authorized else {
        throw Exception(name: "NotAllowed", description: "Alarms are not allowed for Tariq")
      }
    }
    let key = delay == nil ? r.id : "test-" + r.id
    var map = ids()
    if let old = map[key], let uuid = UUID(uuidString: old) { try? manager.cancel(id: uuid) }
    let uuid = UUID()

    let alert = AlarmPresentation.Alert(
      title: LocalizedStringResource(stringLiteral: r.title),
      stopButton: AlarmButton(text: "Stop", textColor: .white, systemImageName: "xmark"),
      secondaryButton: AlarmButton(text: "Start Tahajjud", textColor: .black, systemImageName: "moon.stars.fill"),
      secondaryButtonBehavior: .custom
    )
    let attributes = AlarmAttributes<TahajjudMetadata>(presentation: AlarmPresentation(alert: alert), tintColor: Color(red: 0.99, green: 0.9, blue: 0.54))

    let schedule: Alarm.Schedule
    if let delay {
      schedule = .fixed(Date().addingTimeInterval(delay))
    } else {
      let time = Alarm.Schedule.Relative.Time(hour: r.hour, minute: r.minute)
      schedule = .relative(.init(time: time, repeats: .weekly([.sunday, .monday, .tuesday, .wednesday, .thursday, .friday, .saturday])))
    }

    let config = AlarmManager.AlarmConfiguration<TahajjudMetadata>(
      schedule: schedule,
      attributes: attributes,
      secondaryIntent: StartTahajjudIntent(alarmID: uuid.uuidString),
      sound: .named(soundName(r.sound))
    )
    _ = try await manager.schedule(id: uuid, configuration: config)
    map[key] = uuid.uuidString
    saveIds(map)
  }

  static func cancel(_ id: String) {
    var map = ids()
    if let old = map[id], let uuid = UUID(uuidString: old) { try? AlarmManager.shared.cancel(id: uuid) }
    map[id] = nil
    saveIds(map)
  }
}
#endif
