import SwiftUI
import UIKit

struct DetailView: View {
    let initial: Airdrop
    @EnvironmentObject private var model: AppModel
    @Environment(\.openURL) private var openURL

    @State private var myRequest: ClaimRequest?
    @State private var showClaim = false

    private var item: Airdrop { model.item(id: initial.id) ?? initial }
    private var request: ClaimRequest? { myRequest ?? item.myRequest }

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

                if let r = request {
                    requestCard(r).padding(.top, 16)
                } else {
                    howto.padding(.top, 16)
                }

                actionButtons.padding(.top, 20)

                if !item.link.isEmpty {
                    Button {
                        if let url = URL(string: item.link) { openURL(url) }
                    } label: {
                        HStack(spacing: 4) {
                            Text("去项目官网查看")
                            Image(systemName: "arrow.up.right").font(.system(size: 11, weight: .bold))
                        }
                        .font(.system(size: 13))
                        .foregroundStyle(Theme.ink3)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 24)
        }
        .background(Theme.bg.ignoresSafeArea())
        .navigationTitle("空投详情")
        .navigationBarTitleDisplayMode(.inline)
        .safeAreaInset(edge: .bottom, spacing: 0) { SafetyBar() }
        .sheet(isPresented: $showClaim) {
            ClaimSheet(airdrop: item) { req in
                myRequest = req
                Task { await model.refresh() }
            }
            .presentationDetents([.large])
            .presentationDragIndicator(.visible)
        }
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
            factCell(title: "成本", value: item.cost.isEmpty ? "0 Gas" : item.cost, color: Theme.ink)
        }
    }

    private func factCell(title: String, value: String, color: Color) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            Text(title).font(.system(size: 11.5)).foregroundStyle(Theme.ink3)
            Text(value)
                .font(.system(size: 13, weight: .bold))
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

    // MARK: 领取说明（未提交时显示）
    private var howto: some View {
        VStack(alignment: .leading, spacing: 9) {
            Text("领取说明").font(.system(size: 13.5, weight: .heavy))
            howtoRow(1, "选择收款网络，填写对应的钱包地址")
            howtoRow(2, "提交后由项目方统一发放，预计 24 小时内到账")
            howtoRow(3, "网络和地址必须匹配，填错无法退回")
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(Theme.line, lineWidth: 1))
    }

    private func howtoRow(_ i: Int, _ text: String) -> some View {
        HStack(alignment: .top, spacing: 9) {
            Text("\(i)")
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(Theme.ink2)
                .frame(width: 18, height: 18)
                .background(Color(hex: 0xEEF1F8))
                .clipShape(Circle())
            Text(text)
                .font(.system(size: 12.5))
                .foregroundStyle(Theme.ink3)
                .lineSpacing(2)
            Spacer(minLength: 0)
        }
    }

    // MARK: 已提交状态卡
    private func requestCard(_ r: ClaimRequest) -> some View {
        let paid = r.status == "paid"
        let rejected = r.status == "rejected"
        let bg = paid ? Theme.greenSoft : (rejected ? Theme.redSoft : Theme.orangeSoft)
        let fg = paid ? Theme.green : (rejected ? Theme.red : Theme.orangeInk)

        return VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 7) {
                Text(paid ? "✅" : rejected ? "⚠️" : "⏳").font(.system(size: 14))
                Text(r.statusText)
                    .font(.system(size: 14, weight: .heavy))
                    .foregroundStyle(fg)
            }
            row("收款网络", r.chainLabel)
            row("收款地址", r.address, mono: true)
            row("提交时间", String(r.createdAt.prefix(16)).replacingOccurrences(of: "T", with: " "))
            if let note = r.note, !note.isEmpty {
                Text(note).font(.system(size: 12)).foregroundStyle(Theme.ink3)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(bg)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
    }

    private func row(_ k: String, _ v: String, mono: Bool = false) -> some View {
        HStack(alignment: .top) {
            Text(k).font(.system(size: 12.5)).foregroundStyle(Theme.ink3)
            Spacer(minLength: 12)
            Text(v)
                .font(.system(size: mono ? 11.5 : 12.5, weight: .semibold, design: mono ? .monospaced : .default))
                .foregroundStyle(Theme.ink2)
                .multilineTextAlignment(.trailing)
        }
    }

    // MARK: 按钮
    @ViewBuilder
    private var actionButtons: some View {
        if item.expired {
            Text("已过截止时间")
                .font(.system(size: 15.5, weight: .bold))
                .foregroundStyle(Theme.ink3)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 14)
                .background(Color(hex: 0xF1F2F6))
                .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
        } else if request != nil {
            HStack(spacing: 6) {
                Image(systemName: "checkmark.circle.fill")
                Text("已提交领取")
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
                showClaim = true
            } label: {
                HStack(spacing: 6) {
                    Text("立即领取")
                    Image(systemName: "arrow.right").font(.system(size: 13, weight: .bold))
                }
            }
            .buttonStyle(PrimaryButtonStyle())
        }
    }
}

// MARK: - 领取弹层：选网络 → 填地址 → 确认
struct ClaimSheet: View {
    let airdrop: Airdrop
    var onSubmitted: (ClaimRequest) -> Void

    @Environment(\.dismiss) private var dismiss

    @State private var chains: [Chain] = []
    @State private var picked: String?
    @State private var address = ""
    @State private var error: String?
    @State private var busy = false

    private let rules: [String: String] = [
        "ETH": "^0x[a-fA-F0-9]{40}$",
        "BSC": "^0x[a-fA-F0-9]{40}$",
        "TRC20": "^T[1-9A-HJ-NP-Za-km-z]{33}$",
        "SOL": "^[1-9A-HJ-NP-Za-km-z]{32,44}$",
        "BTC": "^(1|3|bc1)[a-zA-HJ-NP-Za-km-z]{25,62}$",
    ]

    private var currentChain: Chain? { chains.first { $0.key == picked } }

    private var valid: Bool {
        guard let c = currentChain else { return false }
        guard let re = rules[c.key] else { return false }
        return address.range(of: re, options: .regularExpression) != nil
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    Text("选择收款网络")
                        .font(.system(size: 13, weight: .bold))
                        .foregroundStyle(Theme.ink2)
                        .padding(.bottom, 9)

                    LazyVGrid(columns: [GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8)],
                              spacing: 8) {
                        ForEach(chains) { c in
                            Button {
                                picked = c.key
                                error = nil
                            } label: {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(c.label)
                                        .font(.system(size: 13.5, weight: .bold))
                                        .foregroundStyle(picked == c.key ? Theme.blue : Theme.ink)
                                    Text(c.key)
                                        .font(.system(size: 11, weight: .semibold))
                                        .foregroundStyle(Theme.ink3)
                                }
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(.horizontal, 12)
                                .padding(.vertical, 11)
                                .background(picked == c.key ? Theme.blueSoft : Color(hex: 0xFBFCFE))
                                .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous)
                                    .stroke(picked == c.key ? Theme.blue : Theme.line, lineWidth: 1.5))
                                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            }
                            .buttonStyle(.plain)
                        }
                    }

                    Text("填写收款地址")
                        .font(.system(size: 13, weight: .bold))
                        .foregroundStyle(Theme.ink2)
                        .padding(.top, 18)
                        .padding(.bottom, 9)

                    HStack(spacing: 8) {
                        TextField("粘贴或输入你的钱包地址", text: $address)
                            .font(.system(size: 13, design: .monospaced))
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                        Button {
                            if let s = UIPasteboard.general.string { address = s.trimmingCharacters(in: .whitespacesAndNewlines) }
                        } label: {
                            Text("粘贴")
                                .font(.system(size: 12.5, weight: .bold))
                                .foregroundStyle(Theme.ink2)
                                .padding(.horizontal, 12)
                                .padding(.vertical, 7)
                                .background(Color(hex: 0xEEF1F8))
                                .clipShape(RoundedRectangle(cornerRadius: 9, style: .continuous))
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(.horizontal, 14)
                    .padding(.vertical, 4)
                    .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .stroke(Theme.line, lineWidth: 1.5))
                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))

                    Text(hintText)
                        .font(.system(size: 12))
                        .foregroundStyle(hintColor)
                        .padding(.top, 7)

                    if let error {
                        Text(error)
                            .font(.system(size: 12.5))
                            .foregroundStyle(Theme.red)
                            .padding(.top, 10)
                    }

                    Button {
                        Task { await submit() }
                    } label: {
                        Text(busy ? "提交中…" : "确认领取")
                    }
                    .buttonStyle(PrimaryButtonStyle(enabled: valid && !busy))
                    .disabled(!valid || busy)
                    .padding(.top, 18)

                    Text("提交后预计 24 小时内到账，可在「已领取」查看进度")
                        .font(.system(size: 12))
                        .foregroundStyle(Theme.ink3)
                        .frame(maxWidth: .infinity)
                        .padding(.top, 12)
                }
                .padding(.horizontal, 18)
                .padding(.vertical, 12)
            }
            .background(Theme.bg.ignoresSafeArea())
            .navigationTitle("领取 \(airdrop.title)")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("关闭") { dismiss() }
                }
            }
            .task { await loadChains() }
        }
    }

    private var hintText: String {
        if picked == nil { return "先选一个网络" }
        if address.isEmpty { return currentChain?.hint ?? "" }
        return valid ? "地址格式正确" : "格式不对，\(currentChain?.hint ?? "")"
    }

    private var hintColor: Color {
        if picked == nil || address.isEmpty { return Theme.ink3 }
        return valid ? Theme.green : Theme.red
    }

    private func loadChains() async {
        do {
            chains = try await APIClient.shared.chains()
        } catch {
            self.error = error.localizedDescription
        }
    }

    private func submit() async {
        guard let c = picked, valid else { return }
        busy = true
        error = nil
        defer { busy = false }
        do {
            if let req = try await APIClient.shared.submitClaim(
                airdropId: airdrop.id, chain: c, address: address.trimmingCharacters(in: .whitespaces)) {
                onSubmitted(req)
                dismiss()
            } else {
                self.error = "提交失败，请重试"
            }
        } catch {
            self.error = error.localizedDescription
        }
    }
}
