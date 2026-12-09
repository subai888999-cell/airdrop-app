import SwiftUI

struct DetailView: View {
    let initial: Airdrop
    @EnvironmentObject private var model: AppModel
    @Environment(\.openURL) private var openURL
    @Environment(\.dismiss) private var dismiss
    @State private var busy = false

    /// 实时从 model 取，领取后状态立刻更新
    private var item: Airdrop { model.item(id: initial.id) ?? initial }

    private var stepIcons: [String] {
        item.steps.map { raw in
            let t = raw
            if t.range(of: "链接|官网|打开|网址|访问|link|url", options: [.regularExpression, .caseInsensitive]) != nil { return "🔗" }
            if t.range(of: "钱包|连接|授权|connect|wallet|metamask", options: [.regularExpression, .caseInsensitive]) != nil { return "👛" }
            if t.range(of: "领取|claim|确认|提交|登记|mint", options: [.regularExpression, .caseInsensitive]) != nil { return "✅" }
            if t.range(of: "交易|兑换|转账|跨链|swap|bridge", options: [.regularExpression, .caseInsensitive]) != nil { return "🔄" }
            if t.range(of: "关注|转发|推特|twitter|discord|telegram", options: [.regularExpression, .caseInsensitive]) != nil { return "📣" }
            if t.range(of: "验证|认证|kyc|verify|资格", options: [.regularExpression, .caseInsensitive]) != nil { return "🔍" }
            return "👉"
        }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                projectCard
                if !item.intro.isEmpty {
                    Text(item.intro)
                        .font(.system(size: 14))
                        .foregroundStyle(Theme.ink2)
                        .lineSpacing(3)
                        .padding(.top, 14)
                }
                facts.padding(.top, 14)
                stepsSection.padding(.top, 22)
                actionButtons.padding(.top, 24)
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 24)
        }
        .background(Theme.bg.ignoresSafeArea())
        .navigationTitle("空投详情")
        .navigationBarTitleDisplayMode(.inline)
        .safeAreaInset(edge: .bottom, spacing: 0) { SafetyBar() }
    }

    // MARK: 项目卡
    private var projectCard: some View {
        HStack(spacing: 14) {
            ProjectIcon(item: item, size: 56)
            VStack(alignment: .leading, spacing: 6) {
                Text(item.title)
                    .font(.system(size: 18, weight: .heavy))
                    .foregroundStyle(Theme.ink)
                    .lineLimit(2)
                HStack(spacing: 4) {
                    Text("预估奖励").font(.system(size: 12)).foregroundStyle(Theme.ink3)
                    Text(item.reward).font(.system(size: 14.5, weight: .heavy)).foregroundStyle(Theme.green)
                }
            }
            Spacer(minLength: 0)
        }
        .cardStyle(padding: 16)
    }

    // MARK: 三宫格
    private var facts: some View {
        HStack(spacing: 8) {
            factCell(title: "预估奖励", value: item.reward, color: Theme.green)
            factCell(title: "截止时间",
                     value: Fmt.deadlineShort(item.deadline),
                     color: item.expired ? Theme.red : (Fmt.deadlineText(item.deadline).contains("今晚") ? Theme.red : Theme.ink))
            factCell(title: "成本", value: item.cost.isEmpty ? "以官方为准" : item.cost, color: Theme.ink)
        }
    }

    private func factCell(title: String, value: String, color: Color) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            Text(title).font(.system(size: 11.5)).foregroundStyle(Theme.ink3)
            Text(value)
                .font(.system(size: 13.5, weight: .bold))
                .foregroundStyle(color)
                .lineLimit(3)
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(11)
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        .shadow(color: .black.opacity(0.04), radius: 4, y: 2)
    }

    // MARK: 教程步骤
    private var stepsSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 8) {
                Text("领取步骤").font(.system(size: 17, weight: .heavy)).foregroundStyle(Theme.ink)
                if item.expired { TagPill(text: "已过期", kind: .gray) }
                Spacer()
            }

            let parts = item.stepParts
            if parts.isEmpty {
                stepRow(index: 0, title: "暂无步骤，请以官方页面说明为准", desc: "")
            } else {
                ForEach(Array(parts.enumerated()), id: \.offset) { idx, p in
                    stepRow(index: idx, title: p.title, desc: p.desc,
                            icon: idx < stepIcons.count ? stepIcons[idx] : "👉")
                }
            }
        }
    }

    private func stepRow(index: Int, title: String, desc: String, icon: String = "👉") -> some View {
        HStack(spacing: 12) {
            Text("\(index + 1)")
                .font(.system(size: 13, weight: .heavy))
                .foregroundStyle(.white)
                .frame(width: 26, height: 26)
                .background(Theme.blue)
                .clipShape(Circle())

            VStack(alignment: .leading, spacing: 3) {
                Text(title)
                    .font(.system(size: 15, weight: .bold))
                    .foregroundStyle(Theme.ink)
                    .fixedSize(horizontal: false, vertical: true)
                if !desc.isEmpty {
                    Text(desc)
                        .font(.system(size: 13))
                        .foregroundStyle(Theme.ink3)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            Spacer(minLength: 0)

            Text(icon)
                .font(.system(size: 18))
                .frame(width: 38, height: 38)
                .background(Color(hex: 0xF2F5FF))
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 13)
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        .shadow(color: .black.opacity(0.04), radius: 4, y: 2)
    }

    // MARK: 按钮
    private var actionButtons: some View {
        VStack(spacing: 10) {
            Button {
                guard let url = URL(string: item.link), !item.link.isEmpty else { return }
                openURL(url)   // 交给系统，默认跳 Safari
            } label: {
                HStack(spacing: 6) {
                    Text("去官方页面领取")
                    Image(systemName: "arrow.up.right")
                        .font(.system(size: 13, weight: .bold))
                }
            }
            .buttonStyle(PrimaryButtonStyle())

            if item.claimed {
                HStack(spacing: 6) {
                    Image(systemName: "checkmark.circle.fill")
                    Text("我已领取")
                }
                .font(.system(size: 15.5, weight: .bold))
                .foregroundStyle(Theme.green)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 14)
                .background(Theme.greenSoft)
                .overlay(RoundedRectangle(cornerRadius: 13, style: .continuous)
                    .stroke(Color(hex: 0xB7E7CB), lineWidth: 1))
                .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
            } else {
                Button {
                    guard !busy else { return }
                    busy = true
                    Task {
                        await model.claim(item.id)
                        busy = false
                    }
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: "checkmark.square")
                        Text(busy ? "保存中…" : "我已领取")
                    }
                }
                .buttonStyle(SecondaryButtonStyle())
                .disabled(busy)
            }
        }
    }
}
