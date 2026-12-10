import Foundation
import SwiftUI

// MARK: - 错误
enum APIError: LocalizedError {
    case badURL
    case badResponse
    case server(String)

    var errorDescription: String? {
        switch self {
        case .badURL: return "服务器地址不对，去设置里改一下"
        case .badResponse: return "服务器没响应，检查一下地址和端口"
        case .server(let m): return m
        }
    }
}

// MARK: - 网络层
final class APIClient {
    static let shared = APIClient()
    private let defaults = UserDefaults.standard

    static let serverKey = "airdrop.serverURL"
    static let adminKeyKey = "airdrop.adminKey"
    static let tokenKey = "airdrop.userToken"

    /// 登录态 token（7 天有效，服务端控制）
    var userToken: String? {
        get { defaults.string(forKey: Self.tokenKey) }
        set {
            if let v = newValue, !v.isEmpty { defaults.set(v, forKey: Self.tokenKey) }
            else { defaults.removeObject(forKey: Self.tokenKey) }
        }
    }

    var isLoggedIn: Bool { !(userToken ?? "").isEmpty }

    /// 服务器地址，默认本机（真机调试请在 App 设置里改成电脑/服务器 IP）
    var baseURLString: String {
        get { defaults.string(forKey: Self.serverKey) ?? "http://172.237.150.161:5178" }
        set { defaults.set(newValue.trimmingCharacters(in: .whitespacesAndNewlines), forKey: Self.serverKey) }
    }

    /// 后台口令
    var adminKey: String {
        get { defaults.string(forKey: Self.adminKeyKey) ?? "admin888" }
        set { defaults.set(newValue, forKey: Self.adminKeyKey) }
    }

    private var base: String {
        var s = baseURLString
        while s.hasSuffix("/") { s.removeLast() }
        return s
    }

    private func send(_ path: String, method: String = "GET", body: Data? = nil, admin: Bool = false) async throws -> Data {
        guard let url = URL(string: base + path) else { throw APIError.badURL }
        var req = URLRequest(url: url, timeoutInterval: 20)
        req.httpMethod = method
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if admin { req.setValue(adminKey, forHTTPHeaderField: "x-admin-key") }
        if let t = userToken, !t.isEmpty { req.setValue(t, forHTTPHeaderField: "x-user-token") }
        req.httpBody = body

        let (data, resp) = try await URLSession.shared.data(for: req)
        guard let http = resp as? HTTPURLResponse else { throw APIError.badResponse }
        guard (200..<300).contains(http.statusCode) else {
            if let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
                if let msgs = obj["messages"] as? [String], !msgs.isEmpty {
                    throw APIError.server(msgs.joined(separator: "；"))
                }
                if let m = obj["message"] as? String { throw APIError.server(m) }
                if http.statusCode == 401 { throw APIError.server("后台口令不对") }
            }
            throw APIError.server("请求失败 \(http.statusCode)")
        }
        return data
    }

    private func decode<T: Decodable>(_ type: T.Type, from data: Data) throws -> T {
        let decoder = JSONDecoder()
        return try decoder.decode(type, from: data)
    }

    private func encode<T: Encodable>(_ value: T) throws -> Data {
        try JSONEncoder().encode(value)
    }

    // MARK: 前台
    func bootstrap() async throws -> Bootstrap {
        try decode(Bootstrap.self, from: await send("/api/bootstrap"))
    }

    func airdrop(id: String) async throws -> Airdrop {
        try decode(Airdrop.self, from: await send("/api/airdrops/\(id)"))
    }

    func claim(id: String) async throws {
        struct Body: Encodable { let id: String }
        _ = try await send("/api/claimed", method: "POST", body: try encode(Body(id: id)))
    }

    func unclaim(id: String) async throws {
        _ = try await send("/api/claimed/\(id)", method: "DELETE")
    }

    /// 登录后把匿名期间的领取记录并入账户
    func mergeClaims() async throws {
        _ = try await send("/api/claimed/merge", method: "POST", body: Data("{}".utf8))
    }

    // MARK: 领取申请（选网络 + 填地址，24 小时内到账）
    func chains() async throws -> [Chain] {
        try decode(ChainList.self, from: await send("/api/chains")).chains
    }

    struct ClaimPayload: Encodable {
        let airdropId: String
        let chain: String
        let address: String
    }

    struct ClaimResult: Codable {
        let ok: Bool
        let request: ClaimRequest?
        let duplicate: Bool?
    }

    @discardableResult
    func submitClaim(airdropId: String, chain: String, address: String) async throws -> ClaimRequest? {
        let body = try encode(ClaimPayload(airdropId: airdropId, chain: chain, address: address))
        let data = try await send("/api/claim-request", method: "POST", body: body)
        return try decode(ClaimResult.self, from: data).request
    }

    // MARK: 注册 / 登录
    struct Credentials: Encodable { let username: String; let password: String }

    func register(username: String, password: String) async throws -> AuthResult {
        let body = try encode(Credentials(username: username, password: password))
        let result = try decode(AuthResult.self, from: await send("/api/auth/register", method: "POST", body: body))
        userToken = result.token
        return result
    }

    func login(username: String, password: String) async throws -> AuthResult {
        let body = try encode(Credentials(username: username, password: password))
        let result = try decode(AuthResult.self, from: await send("/api/auth/login", method: "POST", body: body))
        userToken = result.token
        return result
    }

    func logout() async throws {
        _ = try? await send("/api/auth/logout", method: "POST", body: Data("{}".utf8))
        userToken = nil
    }

    /// 分享一次 → 开通提前 1 小时推送
    func markShared() async throws -> User {
        struct Wrapper: Codable { let user: User }
        let data = try await send("/api/auth/share", method: "POST", body: Data("{}".utf8))
        return try decode(Wrapper.self, from: data).user
    }

    func pushInfo() async throws -> PushInfo {
        try decode(PushInfo.self, from: await send("/api/push/me"))
    }

    // MARK: 首次安装上报（只报一次，字段固定 5 个）
    struct VisitPayload: Encodable {
        let deviceId: String
        let model: String
        let os: String
        let platform: String
    }

    func reportVisit(model: String, os: String, deviceId: String) async throws {
        let payload = try encode(VisitPayload(deviceId: deviceId, model: model, os: os, platform: "ios"))
        _ = try await send("/api/visit", method: "POST", body: payload)
    }

    // MARK: 后台
    func adminList() async throws -> AdminList {
        try decode(AdminList.self, from: await send("/api/admin/airdrops", admin: true))
    }

    func adminCreate(_ payload: AirdropPayload) async throws {
        _ = try await send("/api/admin/airdrops", method: "POST", body: try encode(payload), admin: true)
    }

    func adminUpdate(id: String, payload: AirdropPayload) async throws {
        _ = try await send("/api/admin/airdrops/\(id)", method: "PUT", body: try encode(payload), admin: true)
    }

    func adminSetPinned(id: String, pinned: Bool) async throws {
        struct Body: Encodable { let pinned: Bool }
        _ = try await send("/api/admin/airdrops/\(id)", method: "PATCH",
                           body: try encode(Body(pinned: pinned)), admin: true)
    }

    func adminDelete(id: String) async throws {
        _ = try await send("/api/admin/airdrops/\(id)", method: "DELETE", admin: true)
    }

    func ping() async throws -> Stats {
        try decode(Bootstrap.self, from: await send("/api/bootstrap")).stats
    }
}

// MARK: - 全局状态
@MainActor
final class AppModel: ObservableObject {
    @Published var airdrops: [Airdrop] = []
    @Published var claimed: [ClaimedRecord] = []
    @Published var stats: Stats = .empty
    @Published var user: User?
    @Published var settings: AppSettings = .empty
    @Published var isLoading = false
    @Published var errorMessage: String?
    @Published var lastRefresh = Date()

    var liveItems: [Airdrop] { airdrops.filter { !$0.expired } }
    var claimedItems: [Airdrop] {
        let map = Dictionary(uniqueKeysWithValues: claimed.map { ($0.airdropId, $0.claimedAt) })
        return airdrops.filter { $0.claimed }
            .sorted { (map[$0.id] ?? "") > (map[$1.id] ?? "") }
    }
    var claimedMap: [String: String] {
        Dictionary(uniqueKeysWithValues: claimed.map { ($0.airdropId, $0.claimedAt) })
    }
    /// 本月已领数量
    var monthClaimedCount: Int {
        let cal = Calendar.current
        let now = Date()
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return claimed.filter { rec in
            var d = f.date(from: rec.claimedAt)
            if d == nil {
                let f2 = ISO8601DateFormatter()
                f2.formatOptions = [.withInternetDateTime]
                d = f2.date(from: rec.claimedAt)
            }
            guard let date = d else { return false }
            return cal.isDate(date, equalTo: now, toGranularity: .month)
        }.count
    }

    func refresh() async {
        isLoading = true
        defer { isLoading = false }
        do {
            let data = try await APIClient.shared.bootstrap()
            airdrops = data.airdrops
            claimed = data.claimed
            stats = data.stats
            user = data.user
            settings = data.settings ?? .empty
            errorMessage = nil
            lastRefresh = Date()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    // MARK: 账号
    @discardableResult
    func register(username: String, password: String) async throws -> User {
        let r = try await APIClient.shared.register(username: username, password: password)
        user = r.user
        try? await APIClient.shared.mergeClaims()
        await refresh()
        return r.user
    }

    @discardableResult
    func login(username: String, password: String) async throws -> User {
        let r = try await APIClient.shared.login(username: username, password: password)
        user = r.user
        try? await APIClient.shared.mergeClaims()
        await refresh()
        return r.user
    }

    func logout() async {
        try? await APIClient.shared.logout()
        user = nil
        await refresh()
    }

    /// 分享后开通提前推送
    func markShared() async throws {
        let u = try await APIClient.shared.markShared()
        user = u
        await NotificationScheduler.schedule(for: u)
    }

    var shareLink: String? {
        guard let u = user else { return nil }
        let base = APIClient.shared.baseURLString
        var s = base
        while s.hasSuffix("/") { s.removeLast() }
        return "\(s)/s/\(u.shareCode)"
    }

    func claim(_ id: String) async {
        do {
            try await APIClient.shared.claim(id: id)
            await refresh()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func unclaim(_ id: String) async {
        do {
            try await APIClient.shared.unclaim(id: id)
            await refresh()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func item(id: String) -> Airdrop? { airdrops.first { $0.id == id } }
}
