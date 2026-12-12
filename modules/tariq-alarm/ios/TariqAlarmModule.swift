import ExpoModulesCore
import Foundation
#if canImport(AlarmKit)
import AlarmKit
import AppIntents
import SwiftUI
#endif

private let launchActionKey = "tariq.alarm.launchAction"
private let idsKey = "tariq.alarm.ids" // our alarm id -> AlarmKit UUID
private let specsKey = "tariq.alarm.specs" // our alarm id -> what the backup alarm needs
private let backupsKey = "tariq.alarm.backups" // how many backup alarms rang for the current wake-up task
/** An unfinished wake-up task rings again this long after the alarm is stopped, at most maxBackups times. */
private let backupDelay: TimeInterval = 120
private let maxBackups = 3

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
  @Field var kind: String = "tahajjud"
  @Field var task: Bool = false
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

    /** The wake-up task is done: call off the backup alarm that would ring again. */
    AsyncFunction("stopRinging") { () async in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) { TahajjudAlarms.cancelBackups() }
      #endif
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

/** The "Start Tahajjud" (or "I'm up" for Fajr) button on the alarm: stops it and opens the app. */
@available(iOS 26.0, *)
struct StartTahajjudIntent: LiveActivityIntent {
  static var title: LocalizedStringResource = "Start Tahajjud"
  static var description = IntentDescription("Opens Tariq and starts tonight's Tahajjud.")
  static var openAppWhenRun = true

  @Parameter(title: "Alarm")
  var alarmID: String

  @Parameter(title: "Action")
  var action: String

  init() {}
  init(alarmID: String, action: String = "start") {
    self.alarmID = alarmID
    self.action = action
  }

  func perform() async throws -> some IntentResult {
    UserDefaults.standard.set(action.isEmpty ? "start" : action, forKey: launchActionKey)
    if let uuid = UUID(uuidString: alarmID) { try? AlarmManager.shared.stop(id: uuid) }
    return .result()
  }
}

/**
 * The alarm's button when it has a wake-up task. iPhone alarms can't keep ringing
 * while an app is open, so this opens Tariq (which plays the alarm sound itself
 * until the task is done) and books a backup alarm in case the person goes back to sleep.
 */
@available(iOS 26.0, *)
struct WakeTaskIntent: LiveActivityIntent {
  static var title: LocalizedStringResource = "Wake-up task"
  static var description = IntentDescription("Opens Tariq for the task that stops the alarm.")
  static var openAppWhenRun = true

  @Parameter(title: "Alarm")
  var alarmID: String

  @Parameter(title: "Tariq alarm")
  var recordID: String

  @Parameter(title: "Kind")
  var kind: String

  init() {}
  init(alarmID: String, recordID: String, kind: String) {
    self.alarmID = alarmID
    self.recordID = recordID
    self.kind = kind
  }

  func perform() async throws -> some IntentResult {
    UserDefaults.standard.set("task:" + (kind.isEmpty ? "tahajjud" : kind), forKey: launchActionKey)
    if let uuid = UUID(uuidString: alarmID) { try? AlarmManager.shared.stop(id: uuid) }
    await TahajjudAlarms.scheduleBackup(recordID)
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
    rememberSpec(key, title: r.title, sound: r.sound, kind: r.kind, task: r.task)
    try await book(key: key, title: r.title, sound: r.sound, kind: r.kind, task: r.task, at: delay.map { Date().addingTimeInterval($0) }, hour: r.hour, minute: r.minute)
  }

  /** Books one AlarmKit alarm: daily at hour:minute, or once at a fixed time. */
  private static func book(key: String, title: String, sound: String, kind: String, task: Bool, at date: Date?, hour: Int = 0, minute: Int = 0) async throws {
    let manager = AlarmManager.shared
    var map = ids()
    if let old = map[key], let uuid = UUID(uuidString: old) { try? manager.cancel(id: uuid) }
    let uuid = UUID()
    let fajr = kind == "fajr"

    let alert: AlarmPresentation.Alert
    if task {
      // One button only: it opens the wake-up task. There is no plain Stop.
      alert = AlarmPresentation.Alert(
        title: LocalizedStringResource(stringLiteral: title),
        stopButton: AlarmButton(text: "Wake-up task", textColor: .black, systemImageName: "checklist")
      )
    } else {
      alert = AlarmPresentation.Alert(
        title: LocalizedStringResource(stringLiteral: title),
        stopButton: AlarmButton(text: "Stop", textColor: .white, systemImageName: "xmark"),
        secondaryButton: AlarmButton(text: fajr ? "I'm up" : "Start Tahajjud", textColor: .black, systemImageName: fajr ? "sunrise.fill" : "moon.stars.fill"),
        secondaryButtonBehavior: .custom
      )
    }
    let attributes = AlarmAttributes<TahajjudMetadata>(presentation: AlarmPresentation(alert: alert), tintColor: Color(red: 0.99, green: 0.9, blue: 0.54))

    let schedule: Alarm.Schedule
    if let date {
      schedule = .fixed(date)
    } else {
      let time = Alarm.Schedule.Relative.Time(hour: hour, minute: minute)
      schedule = .relative(.init(time: time, repeats: .weekly([.sunday, .monday, .tuesday, .wednesday, .thursday, .friday, .saturday])))
    }

    let config: AlarmManager.AlarmConfiguration<TahajjudMetadata>
    if task {
      config = AlarmManager.AlarmConfiguration<TahajjudMetadata>(
        schedule: schedule,
        attributes: attributes,
        stopIntent: WakeTaskIntent(alarmID: uuid.uuidString, recordID: key.hasPrefix("backup-") ? String(key.dropFirst(7)) : key, kind: kind),
        sound: .named(soundName(sound))
      )
    } else {
      config = AlarmManager.AlarmConfiguration<TahajjudMetadata>(
        schedule: schedule,
        attributes: attributes,
        secondaryIntent: StartTahajjudIntent(alarmID: uuid.uuidString, action: fajr ? "fajr" : "start"),
        sound: .named(soundName(sound))
      )
    }
    _ = try await manager.schedule(id: uuid, configuration: config)
    map[key] = uuid.uuidString
    saveIds(map)
  }

  private static func rememberSpec(_ key: String, title: String, sound: String, kind: String, task: Bool) {
    var specs = UserDefaults.standard.dictionary(forKey: specsKey) as? [String: [String: String]] ?? [:]
    specs[key] = ["title": title, "sound": sound, "kind": kind, "task": task ? "1" : "0"]
    UserDefaults.standard.set(specs, forKey: specsKey)
  }

  /** Rings again in a couple of minutes unless the app says the wake-up task is done. */
  static func scheduleBackup(_ recordID: String) async {
    let d = UserDefaults.standard
    let count = d.integer(forKey: backupsKey)
    guard count < maxBackups else { return }
    let specs = d.dictionary(forKey: specsKey) as? [String: [String: String]] ?? [:]
    guard let spec = specs[recordID] else { return }
    d.set(count + 1, forKey: backupsKey)
    try? await book(
      key: "backup-" + recordID,
      title: spec["title"] ?? "Time to wake up",
      sound: spec["sound"] ?? "tariq_gentle_chime",
      kind: spec["kind"] ?? "tahajjud",
      task: true,
      at: Date().addingTimeInterval(backupDelay)
    )
  }

  static func cancelBackups() {
    UserDefaults.standard.set(0, forKey: backupsKey)
    var map = ids()
    for (key, value) in map where key.hasPrefix("backup-") {
      if let uuid = UUID(uuidString: value) { try? AlarmManager.shared.cancel(id: uuid) }
      map[key] = nil
    }
    saveIds(map)
  }

  static func cancel(_ id: String) {
    var map = ids()
    for key in [id, "backup-" + id] {
      if let old = map[key], let uuid = UUID(uuidString: old) { try? AlarmManager.shared.cancel(id: uuid) }
      map[key] = nil
    }
    saveIds(map)
  }
}
#endif
