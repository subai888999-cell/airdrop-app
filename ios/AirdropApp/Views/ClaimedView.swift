import SwiftUI

struct ClaimedView: View {
    @EnvironmentObject private var model: AppModel
    @State private var undoId: String?

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    Text("已领取")
                        .font(.system(size: 32, weight: .heavy))
                        .foregroundStyle(Theme.ink)
                        .padding(.top, 6)

                    Text("你点过「我已领取」的空投都在这儿")
                        .font(.system(size: 13.5))
                        .foregroundStyle(Theme.ink3)
                        .padding(.top, 2)

                    summaryCard
                        .padding(.top, 16)

                    list
                }
                .padding(.horizontal, 18)
                .padding(.bottom, 28)
            }
            .background(Theme.bg.ignoresSafeArea())
            .refreshable { await model.refresh() }
            .navigationBarTitleDisplayMode(.inline)
            .navigationDestination(for: String.self) { id in
                if let item = model.item(id: id) {
                    DetailView(initial: item)
                } else {
                    EmptyHint(emoji: "🤔", title: "这条空投已下架")
                }
            }
        }
    }

    private var summaryCard: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("本月已领")
                .font(.system(size: 13))
                .foregroundStyle(.white.opacity(0.85))

            HStack(alignment: .firstTextBaseline, spacing: 6) {
                Text("\(model.monthClaimedCount)")
                    .font(.system(size: 38, weight: .heavy))
                    .foregroundStyle(.white)
                Text("个")
                    .font(.system(size: 16, weight: .semibold))
                    .foregroundStyle(.white.opacity(0.9))
                    .padding(.bottom, 4)
            }

            Text(model.monthClaimedCount == 0
                 ? "这个月还没有记录，去今日空投看看吧"
                 : "本月共记录 \(model.monthClaimedCount) 条，累计 \(model.claimed.count) 条")
                .font(.system(size: 12.5))
                .foregroundStyle(.white.opacity(0.8))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(18)
        .background(Theme.blueGradient)
        .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
        .shadow(color: Theme.blue.opacity(0.25), radius: 14, y: 8)
    }

    @ViewBuilder
    private var list: some View {
        let items = model.claimedItems
        if items.isEmpty {
            EmptyHint(emoji: "🗂", title: "还没有领取记录")
                .padding(.top, 20)
        } else {
            LazyVStack(spacing: 12) {
                ForEach(items) { item in
                    claimedRow(item)
                }
            }
            .padding(.top, 16)
        }
    }

    private func claimedRow(_ item: Airdrop) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            // 上半部分点击进详情
            NavigationLink(value: item.id) {
                HStack(alignment: .top, spacing: 12) {
                    ProjectIcon(item: item)
                    VStack(alignment: .leading, spacing: 5) {
                        HStack(spacing: 6) {
                            Text(item.title)
                                .font(.system(size: 15.5, weight: .bold))
                                .foregroundStyle(Theme.ink)
                                .lineLimit(1)
                            ClaimedPill()
                            Spacer(minLength: 0)
                        }
                        HStack(spacing: 3) {
                            Text("预估").foregroundStyle(Theme.ink3)
                            Text(item.reward).foregroundStyle(Theme.green).fontWeight(.heavy)
                            Text(item.expired ? "已结束" : Fmt.deadlineText(item.deadline))
                                .foregroundStyle(Theme.ink3)
                            Spacer(minLength: 0)
                        }
                        .font(.system(size: 12.5))
                        .lineLimit(1)
                    }
                }
            }
            .buttonStyle(.plain)

            HStack {
                Text(Fmt.claimedTime(model.claimedMap[item.id] ?? ""))
                    .font(.system(size: 12))
                    .foregroundStyle(Theme.ink3)
                Spacer()
                Button {
                    undoId = item.id
                    Task {
                        await model.unclaim(item.id)
                        undoId = nil
                    }
                } label: {
                    Text(undoId == item.id ? "撤销中…" : "撤销")
                        .font(.system(size: 11.5, weight: .semibold))
                        .foregroundStyle(Theme.ink2)
                        .padding(.horizontal, 9)
                        .padding(.vertical, 4)
                        .overlay(Capsule().stroke(Theme.line, lineWidth: 1))
                }
                .buttonStyle(.plain)
            }
        }
        .cardStyle()
    }
}
