import SwiftUI
import UIKit
import PhotosUI

// MARK: - 后台列表
struct AdminView: View {
    @EnvironmentObject private var model: AppModel
    @State private var items: [Airdrop] = []
    @State private var loading = false
    @State private var error: String?
    @State private var editTarget: EditTarget?
    @State private var busyId: String?

    struct EditTarget: Identifiable {
        let id: String
        let item: Airdrop?
    }

    var body: some View {
        List {
            if let error {
                Section {
                    Text(error).font(.system(size: 13)).foregroundStyle(Theme.red)
                    Button("重试") { Task { await load() } }
                }
            }

            Section {
                if loading && items.isEmpty {
                    HStack { Spacer(); ProgressView(); Spacer() }
                } else if items.isEmpty {
                    Text("还没有空投，点右上角 ＋ 发布一条")
                        .font(.system(size: 13))
                        .foregroundStyle(Theme.ink3)
                } else {
                    ForEach(items) { item in
                        row(item)
                            .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                                Button(role: .destructive) {
                                    Task { await delete(item) }
                                } label: { Label("删除", systemImage: "trash") }

                                Button {
                                    editTarget = EditTarget(id: item.id, item: item)
                                } label: { Label("编辑", systemImage: "pencil") }
                                .tint(Theme.blue)

                                Button {
                                    Task { await togglePin(item) }
                                } label: {
                                    Label(item.pinned ? "取消置顶" : "置顶", systemImage: "pin")
                                }
                                .tint(Theme.orangeInk)
                            }
                    }
                }
            } header: {
                Text("已发布 \(items.count) 条")
            } footer: {
                Text("左滑一条可以编辑 / 置顶 / 删除。改动即时同步到所有手机。")
            }
        }
        .navigationTitle("后台管理")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    editTarget = EditTarget(id: "new", item: nil)
                } label: { Image(systemName: "plus.circle.fill") }
            }
        }
        .refreshable { await load() }
        .task { await load() }
        .sheet(item: $editTarget) { target in
            NavigationStack {
                AdminEditView(item: target.item) {
                    Task { await load(); await model.refresh() }
                }
            }
        }
    }

    private func row(_ item: Airdrop) -> some View {
        HStack(spacing: 12) {
            ProjectIcon(item: item, size: 42)
            VStack(alignment: .leading, spacing: 3) {
                HStack(spacing: 6) {
                    Text(item.title)
                        .font(.system(size: 14.5, weight: .semibold))
                        .lineLimit(1)
                    if item.pinned { PinBadge() }
                    if item.hidden {
                        Text("已下架").font(.system(size: 10, weight: .bold))
                            .foregroundStyle(Theme.ink3)
                            .padding(.horizontal, 5).padding(.vertical, 1)
                            .background(Color(hex: 0xF1F2F6))
                            .clipShape(RoundedRectangle(cornerRadius: 5))
                    }
                    if item.expired {
                        Text("已过期").font(.system(size: 10, weight: .bold))
                            .foregroundStyle(Theme.red)
                            .padding(.horizontal, 5).padding(.vertical, 1)
                            .background(Theme.redSoft)
                            .clipShape(RoundedRectangle(cornerRadius: 5))
                    }
                }
                HStack(spacing: 8) {
                    Text(item.reward).foregroundStyle(Theme.green).fontWeight(.bold)
                    Text("截止 " + Fmt.deadlineFull(item.deadline)).foregroundStyle(Theme.ink3)
                }
                .font(.system(size: 11.5))
                .lineLimit(1)
            }
            Spacer(minLength: 0)
            if busyId == item.id { ProgressView().scaleEffect(0.7) }
        }
        .padding(.vertical, 2)
    }

    private func load() async {
        loading = true
        defer { loading = false }
        do {
            items = try await APIClient.shared.adminList().airdrops
            error = nil
        } catch {
            self.error = error.localizedDescription
        }
    }

    private func togglePin(_ item: Airdrop) async {
        busyId = item.id
        do {
            try await APIClient.shared.adminSetPinned(id: item.id, pinned: !item.pinned)
            await load()
            await model.refresh()
        } catch {
            self.error = error.localizedDescription
        }
        busyId = nil
    }

    private func delete(_ item: Airdrop) async {
        busyId = item.id
        do {
            try await APIClient.shared.adminDelete(id: item.id)
            await load()
            await model.refresh()
        } catch {
            self.error = error.localizedDescription
        }
        busyId = nil
    }
}

// MARK: - 编辑 / 新建
struct AdminEditView: View {
    let item: Airdrop?
    var onSaved: () -> Void

    @Environment(\.dismiss) private var dismiss

    @State private var title = ""
    @State private var reward = ""
    @State private var tag = "可直接领"
    @State private var deadline = Date().addingTimeInterval(2 * 86400)
    @State private var intro = ""
    @State private var cost = "约 0.0005 ETH Gas · 3 分钟"
    @State private var steps = ""
    @State private var link = ""
    @State private var pinned = false
    @State private var hidden = false
    @State private var icon = ""
    @State private var iconURL = ""
    @State private var pickerItem: PhotosPickerItem?
    @State private var saving = false
    @State private var error: String?

    private var isNew: Bool { item == nil }

    var body: some View {
        Form {
            Section {
                TextField("项目A 空投（10 字以内最好）", text: $title)
                Text("\(title.count)/20")
                    .font(.system(size: 11))
                    .foregroundStyle(title.count > 20 ? Theme.red : Theme.ink3)
            } header: { Text("标题") }

            Section {
                HStack(spacing: 14) {
                    previewIcon
                    VStack(alignment: .leading, spacing: 8) {
                        PhotosPicker(selection: $pickerItem, matching: .images) {
                            Label("从相册选图", systemImage: "photo")
                                .font(.system(size: 13, weight: .semibold))
                        }
                        if !icon.isEmpty {
                            Button(role: .destructive) {
                                icon = ""; iconURL = ""
                            } label: {
                                Label("清除图标", systemImage: "trash").font(.system(size: 13))
                            }
                        }
                    }
                }
                TextField("或粘贴图片网址 https://…", text: $iconURL)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .font(.system(size: 13))
                    .onChange(of: iconURL) { v in
                        if !v.isEmpty { icon = v }
                    }
            } header: { Text("图标") }

            Section {
                TextField("$20-$40", text: $reward)
            } header: { Text("预估奖励") }

            Section {
                Picker("标签", selection: $tag) {
                    Text("可直接领").tag("可直接领")
                    Text("3分钟任务").tag("3分钟任务")
                }
                .pickerStyle(.segmented)
            } header: { Text("标签") }

            Section {
                DatePicker("截止时间", selection: $deadline,
                           displayedComponents: [.date, .hourAndMinute])
            } header: { Text("截止时间") } footer: {
                Text("到点后 App 自动显示「已过期」，不用手动删")
            }

            Section {
                TextField("这个项目是做什么的，30 字以内", text: $intro, axis: .vertical)
                    .lineLimit(2...4)
            } header: { Text("一句话介绍") }

            Section {
                TextField("约 0.0005 ETH Gas · 3 分钟", text: $cost)
            } header: { Text("成本") }

            Section {
                TextEditor(text: $steps)
                    .frame(minHeight: 90)
                    .font(.system(size: 14))
            } header: { Text("教程步骤") } footer: {
                Text("一行一步，最多 8 行。想加小字说明用 | 分隔：连接钱包|用 MetaMask 连接")
            }

            Section {
                TextField("https://project.xyz/claim", text: $link)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .keyboardType(.URL)
            } header: { Text("官方链接") }

            Section {
                Toggle("置顶到首页最上面", isOn: $pinned)
                Toggle("下架（前台不显示）", isOn: $hidden)
            }

            if let error {
                Section {
                    Text(error).foregroundStyle(Theme.red).font(.system(size: 13))
                }
            }
        }
        .navigationTitle(isNew ? "新增一条空投" : "编辑")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button("取消") { dismiss() }
            }
            ToolbarItem(placement: .topBarTrailing) {
                Button(saving ? "保存中…" : "保存") {
                    Task { await save() }
                }
                .fontWeight(.semibold)
                .disabled(saving)
            }
        }
        .onAppear(perform: fill)
        .onChange(of: pickerItem) { _ in
            Task { await loadPickedImage() }
        }
    }

    private var previewIcon: some View {
        ZStack {
            Theme.gradient(for: title.isEmpty ? "空投" : title)
            if let data = iconData, let img = UIImage(data: data) {
                Image(uiImage: img).resizable().scaledToFill()
            } else {
                Text(title.isEmpty ? "图" : String(title.prefix(2)))
                    .font(.system(size: 18, weight: .heavy))
                    .foregroundStyle(.white)
            }
        }
        .frame(width: 56, height: 56)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    private var iconData: Data? {
        guard icon.hasPrefix("data:"), let comma = icon.firstIndex(of: ",") else { return nil }
        return Data(base64Encoded: String(icon[icon.index(after: comma)...]))
    }

    private func fill() {
        guard let item else {
            deadline = Calendar.current.date(bySettingHour: 23, minute: 59, second: 0,
                                             of: Date().addingTimeInterval(2 * 86400)) ?? Date()
            return
        }
        title = item.title
        reward = item.reward
        tag = item.tag
        deadline = Fmt.parse(item.deadline) ?? Date()
        intro = item.intro
        cost = item.cost
        steps = item.steps.joined(separator: "\n")
        link = item.link
        pinned = item.pinned
        hidden = item.hidden
        icon = item.icon
        if item.icon.hasPrefix("http") { iconURL = item.icon }
    }

    private func loadPickedImage() async {
        guard let pickerItem,
              let data = try? await pickerItem.loadTransferable(type: Data.self),
              let img = UIImage(data: data) else { return }
        if let compressed = img.squareThumbnail(side: 256) {
            icon = "data:image/jpeg;base64," + compressed.base64EncodedString()
            iconURL = ""
        }
    }

    private func save() async {
        let payload = AirdropPayload(
            title: title.trimmingCharacters(in: .whitespaces),
            icon: icon,
            reward: reward.trimmingCharacters(in: .whitespaces),
            tag: tag,
            deadline: Fmt.isoLocal(deadline),
            intro: intro.trimmingCharacters(in: .whitespaces),
            cost: cost.trimmingCharacters(in: .whitespaces),
            steps: steps,
            link: link.trimmingCharacters(in: .whitespaces),
            pinned: pinned,
            hidden: hidden
        )

        // 前端先做一遍提示，服务端还会再校验一次
        var problems: [String] = []
        if payload.title.isEmpty { problems.append("标题不能为空") }
        if payload.title.count > 20 { problems.append("标题请控制在 20 字以内") }
        if payload.reward.isEmpty { problems.append("预估奖励不能为空") }
        if payload.link.isEmpty { problems.append("官方链接不能为空") }
        if payload.steps.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { problems.append("教程至少填 1 步") }
        if !problems.isEmpty { error = problems.joined(separator: "；"); return }

        saving = true
        defer { saving = false }
        do {
            if let item {
                try await APIClient.shared.adminUpdate(id: item.id, payload: payload)
            } else {
                try await APIClient.shared.adminCreate(payload)
            }
            onSaved()
            dismiss()
        } catch {
            self.error = error.localizedDescription
        }
    }
}

// MARK: - 图片压缩成方形缩略图
extension UIImage {
    func squareThumbnail(side: CGFloat) -> Data? {
        let edge = min(size.width, size.height)
        let origin = CGPoint(x: (size.width - edge) / 2, y: (size.height - edge) / 2)
        guard let cg = cgImage?.cropping(to: CGRect(origin: CGPoint(x: origin.x * scale, y: origin.y * scale),
                                                    size: CGSize(width: edge * scale, height: edge * scale))) else {
            return nil
        }
        let renderer = UIGraphicsImageRenderer(size: CGSize(width: side, height: side))
        let out = renderer.image { _ in
            UIImage(cgImage: cg).draw(in: CGRect(x: 0, y: 0, width: side, height: side))
        }
        return out.jpegData(compressionQuality: 0.88)
    }
}
