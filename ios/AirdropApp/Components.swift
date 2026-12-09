import SwiftUI
import UIKit

// MARK: - 项目图标（支持 base64 / 网络图片 / 首字母兜底）
struct ProjectIcon: View {
    let item: Airdrop
    var size: CGFloat = 46
    @State private var image: UIImage?

    private var initials: String {
        let letters = item.title.filter { $0.isASCII && $0.isLetter }
        if letters.count >= 2 { return String(letters.prefix(2)).uppercased() }
        return String(item.title.prefix(2))
    }

    var body: some View {
        ZStack {
            Theme.gradient(for: item.title)
            if let image {
                Image(uiImage: image).resizable().scaledToFill()
            } else {
                Text(initials)
                    .font(.system(size: size * 0.36, weight: .heavy))
                    .foregroundStyle(.white)
            }
        }
        .frame(width: size, height: size)
        .clipShape(RoundedRectangle(cornerRadius: size * 0.28, style: .continuous))
        .task(id: item.icon) { await load() }
    }

    private func load() async {
        let raw = item.icon.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !raw.isEmpty else { image = nil; return }
        if raw.hasPrefix("data:") {
            if let comma = raw.firstIndex(of: ","),
               let data = Data(base64Encoded: String(raw[raw.index(after: comma)...])) {
                image = UIImage(data: data)
            }
            return
        }
        if let url = URL(string: raw),
           let (data, _) = try? await URLSession.shared.data(from: url),
           let img = UIImage(data: data) {
            image = img
        }
    }
}

// MARK: - 标签
struct TagPill: View {
    enum Kind { case green, orange, gray }
    let text: String
    var kind: Kind = .green

    private var bg: Color {
        switch kind {
        case .green: return Theme.greenSoft
        case .orange: return Theme.orangeSoft
        case .gray: return Color(red: 0.945, green: 0.949, blue: 0.965)
        }
    }
    private var fg: Color {
        switch kind {
        case .green: return Theme.green
        case .orange: return Theme.orangeInk
        case .gray: return Theme.ink3
        }
    }

    var body: some View {
        Text(text)
            .font(.system(size: 11.5, weight: .bold))
            .foregroundStyle(fg)
            .padding(.horizontal, 8)
            .padding(.vertical, 3)
            .background(bg)
            .clipShape(Capsule())
    }

    static func forTag(_ tag: String) -> TagPill {
        tag.contains("直接")
            ? TagPill(text: "✓ " + tag, kind: .green)
            : TagPill(text: "⚡ " + tag, kind: .orange)
    }
}

// MARK: - 置顶 / 已领取 小标
struct PinBadge: View {
    var body: some View {
        Text("置顶")
            .font(.system(size: 10, weight: .heavy))
            .foregroundStyle(.white)
            .padding(.horizontal, 5)
            .padding(.vertical, 1.5)
            .background(LinearGradient(colors: [Color(hex: 0xFF7A45), Color(hex: 0xF0431E)],
                                       startPoint: .topLeading, endPoint: .bottomTrailing))
            .clipShape(RoundedRectangle(cornerRadius: 5, style: .continuous))
    }
}

struct ClaimedPill: View {
    var body: some View {
        Text("✓ 已领取")
            .font(.system(size: 11, weight: .bold))
            .foregroundStyle(Theme.green)
            .padding(.horizontal, 7)
            .padding(.vertical, 2)
            .background(Theme.greenSoft)
            .clipShape(Capsule())
    }
}

// MARK: - 首页卡片
struct AirdropCard: View {
    let item: Airdrop

    private var deadlineColor: Color {
        if item.expired { return Theme.ink3 }
        return Fmt.deadlineText(item.deadline).contains("今晚") ? Theme.red : Theme.ink3
    }

    var body: some View {
        VStack(spacing: 12) {
            HStack(alignment: .top, spacing: 12) {
                ProjectIcon(item: item)

                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 6) {
                        if item.pinned { PinBadge() }
                        Text(item.title)
                            .font(.system(size: 16, weight: .bold))
                            .foregroundStyle(Theme.ink)
                            .lineLimit(1)
                        if item.claimed { ClaimedPill() }
                        Spacer(minLength: 0)
                    }

                    HStack(spacing: 7) {
                        if item.expired {
                            TagPill(text: "已过期", kind: .gray)
                        } else {
                            TagPill.forTag(item.tag)
                        }
                        HStack(spacing: 3) {
                            Text("预估").foregroundStyle(Theme.ink3)
                            Text(item.reward).foregroundStyle(Theme.green).fontWeight(.heavy)
                        }
                        .font(.system(size: 12.5))
                        .lineLimit(1)

                        Text(item.expired ? "已结束" : "⏰ " + Fmt.deadlineText(item.deadline))
                            .font(.system(size: 12.5))
                            .foregroundStyle(deadlineColor)
                            .lineLimit(1)

                        Spacer(minLength: 0)
                    }
                }
            }

            HStack {
                Spacer()
                Text(item.expired ? "查看详情" : "查看教程")
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(item.expired ? Theme.ink3 : Theme.blue)
                Spacer()
            }
            .padding(.vertical, 10)
            .background(item.expired ? Color(red: 0.965, green: 0.969, blue: 0.980) : Theme.blueSoft)
            .overlay(
                RoundedRectangle(cornerRadius: 11, style: .continuous)
                    .stroke(item.expired ? Theme.line : Color(hex: 0xD6E0FF), lineWidth: 1)
            )
            .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
        }
        .cardStyle()
        .opacity(item.expired ? 0.62 : 1)
    }
}

// MARK: - 空状态
struct EmptyHint: View {
    let emoji: String
    let title: String
    var subtitle: String? = nil

    var body: some View {
        VStack(spacing: 10) {
            Text(emoji).font(.system(size: 40))
            Text(title).font(.system(size: 14)).foregroundStyle(Theme.ink3)
            if let subtitle {
                Text(subtitle).font(.system(size: 12.5)).foregroundStyle(Theme.ink3.opacity(0.8))
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 50)
    }
}

// MARK: - 详情页底部安全提示
struct SafetyBar: View {
    var body: some View {
        HStack(alignment: .top, spacing: 8) {
            Image(systemName: "exclamationmark.triangle.fill")
                .font(.system(size: 12))
                .foregroundStyle(Theme.orangeInk)
            (Text("安全提示").bold() + Text("：空投由项目方发放，本 App 仅提供信息，不保管资产，切勿透露助记词。"))
                .font(.system(size: 11.5))
                .foregroundStyle(Color(hex: 0x8A6B18))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 16)
        .padding(.vertical, 10)
        .background(Theme.orangeSoft)
        .overlay(Rectangle().frame(height: 0.5).foregroundStyle(Color(hex: 0xFFE6B8)), alignment: .top)
    }
}

// MARK: - 主按钮
struct PrimaryButtonStyle: ButtonStyle {
    var enabled: Bool = true
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 15.5, weight: .bold))
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 14)
            .background(enabled ? AnyShapeStyle(Theme.blueGradient) : AnyShapeStyle(Theme.ink3))
            .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
            .shadow(color: Theme.blue.opacity(enabled ? 0.28 : 0), radius: 10, y: 5)
            .scaleEffect(configuration.isPressed ? 0.98 : 1)
            .animation(.easeOut(duration: 0.12), value: configuration.isPressed)
    }
}

struct SecondaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 15.5, weight: .bold))
            .foregroundStyle(Theme.blue)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 14)
            .background(Theme.card)
            .overlay(RoundedRectangle(cornerRadius: 13, style: .continuous)
                .stroke(Color(hex: 0xD6E0FF), lineWidth: 1))
            .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
            .scaleEffect(configuration.isPressed ? 0.98 : 1)
            .animation(.easeOut(duration: 0.12), value: configuration.isPressed)
    }
}
