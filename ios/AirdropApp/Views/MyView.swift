import SwiftUI
import UIKit

// MARK: - 注册 / 登录
struct AuthView: View {
    enum Mode { case register, login }

    @EnvironmentObject private var model: AppModel
    @Environment(\.dismiss) private var dismiss

    @State private var mode: Mode = .register
    @State private var username = ""
    @State private var password = ""
    @State private var error: String?
    @State private var busy = false

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Picker("", selection: $mode) {
                        Text("注册").tag(Mode.register)
                        Text("登录").tag(Mode.login)
                    }
                    .pickerStyle(.segmented)
                    .listRowInsets(EdgeInsets(top: 8, leading: 0, bottom: 8, trailing: 0))
                }
                .listRowBackground(Color.clear)

                Section {
                    TextField("用户名", text: $username)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    SecureField("密码", text: $password)
                } header: {
                    Text("账号")
                } footer: {
                    Text(mode == .register
                         ? "用户名 4-20 位，只能字母和数字，不能重复；密码至少 8 位，字母 + 数字。"
                         : "用注册时的用户名和密码登录，登录状态保留 7 天。")
                }

                if let error {
                    Section {
                        Text(error).font(.system(size: 13)).foregroundStyle(Theme.red)
                    }
                }

                Section {
                    Button {
                        Task { await submit() }
                    } label: {
                        HStack {
                            Spacer()
                            if busy { ProgressView().padding(.trailing, 6) }
                            Text(busy ? "请稍候…" : (mode == .register ? "注册" : "登录"))
                                .font(.system(size: 15.5, weight: .bold))
                            Spacer()
                        }
                    }
                    .disabled(busy || username.isEmpty || password.isEmpty)
                }
            }
            .navigationTitle(mode == .register ? "注册" : "登录")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("取消") { dismiss() }
                }
            }
        }
    }

    private func submit() async {
        error = nil
        busy = true
        defer { busy = false }
        do {
            if mode == .register {
                try await model.register(username: username.trimmingCharacters(in: .whitespaces),
                                         password: password)
            } else {
                try await model.login(username: username.trimmingCharacters(in: .whitespaces),
                                      password: password)
            }
            await NotificationScheduler.schedule(for: model.user)
            dismiss()
        } catch {
            self.error = error.localizedDescription
        }
    }
}

// MARK: - 我的
struct MyView: View {
    @Binding var tab: Int
    @EnvironmentObject private var model: AppModel
    @State private var showAuth = false
    @State private var showSettings = false
    @State private var copied: String?

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    Text("我的")
                        .font(.system(size: 32, weight: .heavy))
                        .foregroundStyle(Theme.ink)
                        .padding(.top, 4)

                    if let u = model.user {
                        userCard(u)
                        claimedRow
                        shareBlock(u)
                    } else {
                        guestCard
                    }

                    linkBoxBlock

                    pushNote

                    settingsEntry
                }
                .padding(.horizontal, 18)
                .padding(.bottom, 28)
            }
            .background(Theme.bg.ignoresSafeArea())
            .navigationBarTitleDisplayMode(.inline)
            .sheet(isPresented: $showAuth) {
                AuthView().environmentObject(model)
            }
            .sheet(isPresented: $showSettings) {
                NavigationStack { SettingsView() }.environmentObject(model)
            }
            .refreshable { await model.refresh() }
        }
    }

    /// 设置入口只放在「我的」底部，首页不出现
    private var settingsEntry: some View {
        Button {
            showSettings = true
        } label: {
            HStack(spacing: 6) {
                Image(systemName: "gearshape")
                    .font(.system(size: 12))
                Text("设置")
                    .font(.system(size: 12.5))
            }
            .foregroundStyle(Theme.ink3)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 10)
        }
        .buttonStyle(.plain)
        .padding(.top, 2)
    }

    // MARK: 未登录
    private var guestCard: some View {
        VStack(spacing: 12) {
            Text("👤")
                .font(.system(size: 30))
                .frame(width: 64, height: 64)
                .background(Color(hex: 0xEAF0FF))
                .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))

            Text("还没有账号")
                .font(.system(size: 18, weight: .heavy))
                .foregroundStyle(Theme.ink)

            Text("注册后可以分享链接，提前收到空投信息")
                .font(.system(size: 13))
                .foregroundStyle(Theme.ink3)
                .multilineTextAlignment(.center)

            VStack(spacing: 9) {
                Button("注册") { showAuth = true }
                    .buttonStyle(PrimaryButtonStyle())
                Button("登录") { showAuth = true }
                    .buttonStyle(SecondaryButtonStyle())
            }
            .padding(.top, 4)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 24)
        .padding(.horizontal, 18)
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
        .shadow(color: .black.opacity(0.05), radius: 10, y: 4)
    }

    // MARK: 已登录
    private func userCard(_ u: User) -> some View {
        HStack(spacing: 12) {
            Text(String(u.username.prefix(2)).uppercased())
                .font(.system(size: 16, weight: .heavy))
                .foregroundStyle(.white)
                .frame(width: 48, height: 48)
                .background(Theme.blueGradient)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))

            VStack(alignment: .leading, spacing: 2) {
                Text(u.username).font(.system(size: 16.5, weight: .heavy))
                Text("注册于 " + String(u.createdAt.prefix(10)))
                    .font(.system(size: 12)).foregroundStyle(Theme.ink3)
            }
            Spacer(minLength: 0)

            Text(u.pushEarly ? "提前推送已开通" : "未开通提前推送")
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(u.pushEarly ? Theme.green : Theme.ink3)
                .padding(.horizontal, 9).padding(.vertical, 4)
                .background(u.pushEarly ? Theme.greenSoft : Color(hex: 0xF1F2F6))
                .clipShape(Capsule())
        }
        .cardStyle(padding: 16)
    }

    private var claimedRow: some View {
        Button {
            tab = 1   // 切到「已领取」Tab，不套两层导航
        } label: {
            HStack(spacing: 10) {
                Text("☑︎").foregroundStyle(Theme.blue)
                Text("我的已领取").font(.system(size: 14.5, weight: .semibold)).foregroundStyle(Theme.ink)
                Spacer()
                Text("\(model.claimed.count) 条")
                    .font(.system(size: 13)).foregroundStyle(Theme.ink3)
                Image(systemName: "chevron.right")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(Color(hex: 0xC7CCDB))
            }
            .padding(14)
            .background(Theme.card)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            .shadow(color: .black.opacity(0.04), radius: 3, y: 1)
        }
        .buttonStyle(.plain)
    }

    private func shareBlock(_ u: User) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("我的专属分享链接").font(.system(size: 13.5, weight: .bold))
                Spacer()
                Text(u.shared ? "已分享 · 8:00 推送" : "分享后 8:00 推送")
                    .font(.system(size: 10.5, weight: .bold))
                    .foregroundStyle(u.shared ? Theme.green : Theme.orangeInk)
                    .padding(.horizontal, 8).padding(.vertical, 3)
                    .background(u.shared ? Theme.greenSoft : Theme.orangeSoft)
                    .clipShape(Capsule())
            }

            linkRow(text: model.shareLink ?? "", id: "share")

            Text(u.shared
                 ? "你已开通提前 1 小时推送，每天 08:00 收到明日空投预告。"
                 : "把这条链接分享出去，就能开通「提前 1 小时」权限，每天 08:00 收到明日预告。")
                .font(.system(size: 12))
                .foregroundStyle(Theme.ink3)
                .lineSpacing(2)

            if !u.shared {
                Button {
                    Task {
                        if let link = model.shareLink, let url = URL(string: link) {
                            ShareSheet.present(url: url, title: "今日空投")
                        }
                        try? await model.markShared()
                    }
                } label: {
                    Text("分享并开通提前推送").font(.system(size: 14, weight: .bold))
                }
                .buttonStyle(PrimaryButtonStyle())
            }
        }
        .padding(14)
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .shadow(color: .black.opacity(0.04), radius: 4, y: 2)
    }

    // MARK: 通用链接框（所有人可见，由管理端统一设置）
    private var linkBoxBlock: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(model.settings.linkLabel.isEmpty ? "官方下载链接" : model.settings.linkLabel)
                .font(.system(size: 12.5, weight: .bold))
                .foregroundStyle(Theme.ink2)

            if model.settings.myPageLink.isEmpty {
                HStack {
                    Text("链接暂未设置")
                        .font(.system(size: 13)).foregroundStyle(Theme.ink3)
                    Spacer()
                }
                .padding(12)
                .background(Theme.card)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .stroke(Theme.line, lineWidth: 1))
            } else {
                linkRow(text: model.settings.myPageLink, id: "generic")
            }
        }
    }

    private func linkRow(text: String, id: String) -> some View {
        HStack(spacing: 10) {
            Text(text)
                .font(.system(size: 12.5, design: .monospaced))
                .foregroundStyle(Theme.ink2)
                .lineLimit(1)
                .truncationMode(.middle)
            Spacer(minLength: 0)
            Button {
                UIPasteboard.general.string = text
                copied = id
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.6) {
                    if copied == id { copied = nil }
                }
            } label: {
                Text(copied == id ? "已复制" : "一键复制")
                    .font(.system(size: 12.5, weight: .bold))
                    .foregroundStyle(Theme.blue)
                    .padding(.horizontal, 12).padding(.vertical, 7)
                    .background(Theme.blueSoft)
                    .clipShape(RoundedRectangle(cornerRadius: 9, style: .continuous))
            }
            .buttonStyle(.plain)
        }
        .padding(12)
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous)
            .stroke(Theme.line, lineWidth: 1))
    }

    private var pushNote: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("关于推送").font(.system(size: 12, weight: .bold)).foregroundStyle(Theme.ink2)
            Text("注册并分享一次后，每天 08:00 收到「明日空投预告」；没分享的注册用户，每天 09:00 收到「今日空投」。")
                .font(.system(size: 12))
                .foregroundStyle(Theme.ink3)
                .lineSpacing(2)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(13)
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(Theme.line, lineWidth: 1))
        .padding(.top, 4)
    }
}

// MARK: - 系统分享
enum ShareSheet {
    static func present(url: URL, title: String) {
        let av = UIActivityViewController(activityItems: [title, url], applicationActivities: nil)
        guard let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
              let root = scene.windows.first(where: { $0.isKeyWindow })?.rootViewController else { return }
        var top = root
        while let p = top.presentedViewController { top = p }
        top.present(av, animated: true)
    }
}
