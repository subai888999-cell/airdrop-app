import SwiftUI

struct RootView: View {
    @EnvironmentObject private var model: AppModel
    @State private var tab = 0

    var body: some View {
        TabView(selection: $tab) {
            HomeView()
                .tabItem { Label("首页", systemImage: "gift.fill") }
                .tag(0)

            ClaimedView()
                .tabItem { Label("已领取", systemImage: "checkmark.circle.fill") }
                .tag(1)

            MyView(tab: $tab)
                .tabItem { Label("我的", systemImage: "person.crop.circle.fill") }
                .tag(2)
        }
        .tint(Theme.blue)
        .task {
            await model.refresh()
            await NotificationScheduler.schedule(for: model.user)
        }
    }
}

// MARK: - 首页
struct HomeView: View {
    @EnvironmentObject private var model: AppModel

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    banner

                    Text("今日空投")
                        .font(.system(size: 32, weight: .heavy))
                        .foregroundStyle(Theme.ink)
                        .padding(.top, 16)

                    Text(Fmt.dateLabel())
                        .font(.system(size: 13.5))
                        .foregroundStyle(Theme.ink3)
                        .padding(.top, 2)

                    content
                }
                .padding(.horizontal, 18)
                .padding(.top, 8)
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

    private var banner: some View {
        HStack(spacing: 7) {
            Text("🎁").font(.system(size: 15))
            Text(bannerText)
                .font(.system(size: 13, weight: .bold))
                .foregroundStyle(Theme.orangeInk)
                .lineLimit(1)
                .minimumScaleFactor(0.85)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 10)
        .background(Theme.orangeBar)
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .stroke(Color(hex: 0xFFE4A3), lineWidth: 1)
        )
    }

    private var bannerText: String {
        if model.stats.maxReward > 0 {
            return "今日 \(model.stats.claimable) 个可领，最高 $\(Int(model.stats.maxReward))"
        }
        return "今日 \(model.stats.claimable) 个可领"
    }

    @ViewBuilder
    private var content: some View {
        if model.isLoading && model.airdrops.isEmpty {
            ProgressView("加载中…")
                .frame(maxWidth: .infinity)
                .padding(.vertical, 60)
        } else if let err = model.errorMessage, model.airdrops.isEmpty {
            VStack(spacing: 12) {
                EmptyHint(emoji: "⚠️", title: "加载失败", subtitle: err)
                Button("重试") { Task { await model.refresh() } }
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(Theme.blue)
            }
            .frame(maxWidth: .infinity)
        } else if model.airdrops.isEmpty {
            EmptyHint(emoji: "🌤", title: "今天还没有可领的空投", subtitle: "晚点再来看看，我们每天更新")
        } else {
            LazyVStack(spacing: 12) {
                ForEach(model.airdrops) { item in
                    NavigationLink(value: item.id) {
                        AirdropCard(item: item)
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.top, 16)
        }
    }
}
