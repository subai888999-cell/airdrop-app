import SwiftUI

struct SettingsView: View {
    @EnvironmentObject private var model: AppModel
    @Environment(\.dismiss) private var dismiss

    @State private var serverURL = APIClient.shared.baseURLString
    @State private var testResult: String?
    @State private var testing = false

    var body: some View {
        Form {
            Section {
                TextField("http://192.168.1.10:5178", text: $serverURL)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .keyboardType(.URL)
            } header: {
                Text("服务器")
            } footer: {
                Text("真机调试时填电脑的局域网 IP。打包上线的正式版填服务器域名。")
            }

            Section {
                Button {
                    testing = true
                    testResult = nil
                    APIClient.shared.baseURLString = serverURL
                    Task {
                        do {
                            let s = try await APIClient.shared.ping()
                            testResult = "连接成功 · 今日可领 \(s.claimable) 条 · 最高 $\(Int(s.maxReward))"
                        } catch {
                            testResult = "失败：" + error.localizedDescription
                        }
                        testing = false
                    }
                } label: {
                    HStack {
                        Text(testing ? "测试中…" : "测试连接")
                        Spacer()
                        if let r = testResult {
                            Text(r)
                                .font(.system(size: 12))
                                .foregroundStyle(r.hasPrefix("连接成功") ? Theme.green : Theme.red)
                                .lineLimit(1)
                        }
                    }
                }
                .disabled(testing)
            }

            Section {
                HStack {
                    Text("版本")
                    Spacer()
                    Text(Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0")
                        .foregroundStyle(Theme.ink3)
                }
                HStack {
                    Text("服务器")
                    Spacer()
                    Text(APIClient.shared.baseURLString)
                        .foregroundStyle(Theme.ink3)
                        .lineLimit(1)
                }
            }
        }
        .navigationTitle("设置")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("完成") {
                    APIClient.shared.baseURLString = serverURL
                    Task { await model.refresh() }
                    dismiss()
                }
                .fontWeight(.semibold)
            }
        }
    }
}
