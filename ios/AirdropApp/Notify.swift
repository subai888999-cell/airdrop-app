import Foundation
import UserNotifications

/// 本地通知：不做 APNs（那要证书），用系统本地通知在每天固定时间提醒。
/// 已分享 → 08:00「明日空投预告」；未分享 → 09:00「今日空投」
enum NotificationScheduler {

    static func requestPermission() async {
        let center = UNUserNotificationCenter.current()
        _ = try? await center.requestAuthorization(options: [.alert, .sound, .badge])
    }

    static func cancelAll() {
        UNUserNotificationCenter.current()
            .removePendingNotificationRequests(withIdentifiers: ["daily_airdrop"])
    }

    static func schedule(for user: User?) async {
        await requestPermission()
        cancelAll()

        let hour = (user?.pushEarly ?? false) ? 8 : 9
        let title = (user?.pushEarly ?? false) ? "明日空投预告" : "今日空投"

        var comps = DateComponents()
        comps.hour = hour
        comps.minute = 0

        let content = UNMutableNotificationContent()
        content.title = title
        content.body = (user?.pushEarly ?? false)
            ? "提前 1 小时看明天的空投，别错过截止"
            : "今天的空投可以领了，去看看"
        content.sound = .default

        let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: true)
        let request = UNNotificationRequest(identifier: "daily_airdrop", content: content, trigger: trigger)
        try? await UNUserNotificationCenter.current().add(request)
    }
}
