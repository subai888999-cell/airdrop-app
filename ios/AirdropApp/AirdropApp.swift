import SwiftUI

@main
struct AirdropApp: App {
    @StateObject private var model = AppModel()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(model)
                .preferredColorScheme(.light)
                .tint(Theme.blue)
                .task {
                    await reportFirstLaunchIfNeeded()
                    await model.refresh()
                    await NotificationScheduler.schedule(for: model.user)
                }
        }
    }

    /// 首次安装打开时上报一次：只报机型 / 系统 / 平台三个字段，
    /// IP、地区、时间由服务端根据请求填。只报一次，之后不再上报。
    private func reportFirstLaunchIfNeeded() async {
        let key = "airdrop.visitedAt"
        guard UserDefaults.standard.string(forKey: key) == nil else { return }
        do {
            try await APIClient.shared.reportVisit(
                model: DeviceInfo.modelName,
                os: DeviceInfo.osName,
                deviceId: UIDevice.current.identifierForVendor?.uuidString ?? ""
            )
            UserDefaults.standard.set(ISO8601DateFormatter().string(from: Date()), forKey: key)
        } catch {
            // 网络不通就下次再报
        }
    }
}
