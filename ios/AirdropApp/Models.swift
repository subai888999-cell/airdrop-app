import Foundation

// MARK: - 空投条目
struct Airdrop: Codable, Identifiable, Hashable {
    let id: String
    var title: String
    var icon: String
    var reward: String
    var tag: String
    var deadline: String
    var intro: String
    var cost: String
    var steps: [String]
    var link: String
    var pinned: Bool
    var hidden: Bool
    var expired: Bool
    var claimed: Bool
    var rewardMax: Double
    var createdAt: String?
    var updatedAt: String?
    /// 当前身份在这条空投上的领取申请（详情页返回）
    var myRequest: ClaimRequest?

    /// 教程步骤里用 | 分隔的标题与描述
    var stepParts: [(title: String, desc: String)] {
        steps.map { raw in
            let parts = raw.split(separator: "|", maxSplits: 1).map(String.init)
            let title = parts.first?.trimmingCharacters(in: .whitespaces) ?? ""
            let desc = parts.count > 1 ? parts[1].trimmingCharacters(in: .whitespaces) : ""
            return (title, desc)
        }
    }
}

// MARK: - 收币网络
struct Chain: Codable, Hashable, Identifiable {
    var key: String
    var label: String
    var hint: String
    var id: String { key }
}

struct ChainList: Codable {
    var chains: [Chain]
}

// MARK: - 领取申请
struct ClaimRequest: Codable, Hashable {
    var id: String
    var airdropId: String
    var chain: String
    var chainLabel: String
    var address: String
    var status: String        // pending | paid | rejected
    var createdAt: String
    var note: String?

    var statusText: String {
        switch status {
        case "paid": return "已到账"
        case "rejected": return "已驳回 · 联系客服"
        default: return "处理中 · 预计 24 小时内到账"
        }
    }
}

// MARK: - 统计
struct Stats: Codable {
    var claimable: Int
    var maxReward: Double
    /// 今日可领条目的预估上限累加（$40 + $40 + $25 = $105）
    var totalReward: Double?
    var totalToday: Int

    static let empty = Stats(claimable: 0, maxReward: 0, totalReward: 0, totalToday: 0)

    /// 顶部展示用：优先合计，旧数据没有 totalReward 时退回单条最高
    var total: Double { totalReward ?? maxReward }
}

// MARK: - 领取记录
struct ClaimedRecord: Codable, Hashable {
    var airdropId: String
    var claimedAt: String
}

// MARK: - 首页一次性拉取
struct Bootstrap: Codable {
    var airdrops: [Airdrop]
    var claimed: [ClaimedRecord]
    var stats: Stats
    var user: User?
    var settings: AppSettings?
}

// MARK: - 用户
struct User: Codable, Hashable {
    var id: String
    var username: String
    var createdAt: String
    var lastLoginAt: String?
    var shared: Bool
    var sharedAt: String?
    var pushEarly: Bool
    var shareCode: String
}

// MARK: - 全站设置（我的页面通用链接框）
struct AppSettings: Codable, Hashable {
    var myPageLink: String
    var linkLabel: String

    static let empty = AppSettings(myPageLink: "", linkLabel: "官方下载链接")
}

// MARK: - 登录返回
struct AuthResult: Codable {
    var token: String
    var expiresIn: Int
    var user: User
}

// MARK: - 空投预告
struct DigestItem: Codable, Hashable {
    var id: String
    var title: String
    var reward: String
    var deadline: String
}

struct Digest: Codable {
    var kind: String
    var title: String
    var body: String
    var items: [DigestItem]
    var generatedAt: String
}

struct PushInfo: Codable {
    var digest: Digest
    var nextPushAt: String
    var pushEarly: Bool
    var pushHour: Int
}

// MARK: - 后台列表
struct AdminList: Codable {
    var airdrops: [Airdrop]
    var total: Int
}

// MARK: - 后台提交体
struct AirdropPayload: Codable {
    var title: String
    var icon: String
    var reward: String
    var tag: String
    var deadline: String
    var intro: String
    var cost: String
    var steps: String
    var link: String
    var pinned: Bool
    var hidden: Bool

    init(from item: Airdrop?) {
        title = item?.title ?? ""
        icon = item?.icon ?? ""
        reward = item?.reward ?? ""
        tag = item?.tag ?? "可直接领"
        deadline = item?.deadline ?? ""
        intro = item?.intro ?? ""
        cost = item?.cost ?? ""
        steps = (item?.steps ?? []).joined(separator: "\n")
        link = item?.link ?? ""
        pinned = item?.pinned ?? false
        hidden = item?.hidden ?? false
    }

    init(title: String, icon: String, reward: String, tag: String, deadline: String,
         intro: String, cost: String, steps: String, link: String, pinned: Bool, hidden: Bool) {
        self.title = title; self.icon = icon; self.reward = reward; self.tag = tag
        self.deadline = deadline; self.intro = intro; self.cost = cost; self.steps = steps
        self.link = link; self.pinned = pinned; self.hidden = hidden
    }
}

// MARK: - 日期格式化
enum Fmt {
    static func parse(_ s: String) -> Date? {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd'T'HH:mm"
        return f.date(from: String(s.prefix(16)))
    }

    static func dateLabel(_ d: Date = Date()) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "zh_CN")
        f.dateFormat = "yyyy年M月d日 · EEEE"
        return f.string(from: d)
    }

    /// 首页用：截止今晚 23:59 / 剩余 3 天 / 已过期
    static func deadlineText(_ s: String) -> String {
        guard let t = parse(s) else { return "长期有效" }
        let now = Date()
        if t < now { return "已过期" }
        let cal = Calendar.current
        if cal.isDateInToday(t) {
            let f = DateFormatter(); f.dateFormat = "HH:mm"
            return "截止今晚 " + f.string(from: t)
        }
        let days = cal.dateComponents([.day], from: cal.startOfDay(for: now), to: cal.startOfDay(for: t)).day ?? 0
        if days <= 7 { return "剩余 \(days) 天" }
        let f = DateFormatter(); f.dateFormat = "M月d日截止"
        return f.string(from: t)
    }

    /// 详情三宫格用：12-10 23:59
    static func deadlineShort(_ s: String) -> String {
        guard let t = parse(s) else { return "长期有效" }
        let f = DateFormatter(); f.dateFormat = "MM-dd HH:mm"
        return f.string(from: t)
    }

    /// 后台列表用：2026-12-10 23:59
    static func deadlineFull(_ s: String) -> String {
        guard let t = parse(s) else { return "长期有效" }
        let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd HH:mm"
        return f.string(from: t)
    }

    /// 领取时间：2026-12-10 01:44 领取
    static func claimedTime(_ iso: String) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd'T'HH:mm:ss.SSSZ"
        var d = f.date(from: iso)
        if d == nil { f.dateFormat = "yyyy-MM-dd'T'HH:mm:ssZ"; d = f.date(from: iso) }
        guard let date = d else { return iso }
        let out = DateFormatter()
        out.locale = Locale(identifier: "zh_CN")
        out.dateFormat = "yyyy-MM-dd HH:mm 领取"
        return out.string(from: date)
    }

    /// datetime-local 需要的格式：2026-12-10T23:59
    static func isoLocal(_ d: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd'T'HH:mm"
        return f.string(from: d)
    }
}
