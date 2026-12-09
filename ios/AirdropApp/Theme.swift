import SwiftUI

/// 全局配色，和网页版一一对应
enum Theme {
    static let blue      = Color(red: 0.184, green: 0.357, blue: 0.918)
    static let blueDeep  = Color(red: 0.125, green: 0.286, blue: 0.847)
    static let bg        = Color(red: 0.969, green: 0.973, blue: 0.988)
    static let card      = Color.white
    static let ink       = Color(red: 0.071, green: 0.090, blue: 0.169)
    static let ink2      = Color(red: 0.290, green: 0.318, blue: 0.412)
    static let ink3      = Color(red: 0.541, green: 0.565, blue: 0.651)
    static let line      = Color(red: 0.910, green: 0.922, blue: 0.949)
    static let green     = Color(red: 0.071, green: 0.631, blue: 0.314)
    static let greenSoft = Color(red: 0.902, green: 0.969, blue: 0.933)
    static let orangeSoft = Color(red: 1.000, green: 0.957, blue: 0.878)
    static let orangeInk  = Color(red: 0.761, green: 0.455, blue: 0.039)
    static let orangeBar  = Color(red: 1.000, green: 0.933, blue: 0.760)
    static let red       = Color(red: 0.898, green: 0.282, blue: 0.302)
    static let redSoft   = Color(red: 0.996, green: 0.925, blue: 0.933)
    static let blueSoft  = Color(red: 0.918, green: 0.941, blue: 1.000)

    static let blueGradient = LinearGradient(
        colors: [Color(red: 0.247, green: 0.427, blue: 1.0), blueDeep],
        startPoint: .topLeading, endPoint: .bottomTrailing)

    /// 图标兜底渐变，按标题哈希取
    static let iconGradients: [LinearGradient] = [
        grad(0x5B7CFF, 0x2F5BEA), grad(0x7B5BFF, 0x5B2FEA),
        grad(0x12C4A0, 0x0A9C7D), grad(0xFF9A3D, 0xF0431E),
        grad(0xFF6B9D, 0xE6346F), grad(0x4BB8FF, 0x1F7BD6),
        grad(0xA35BFF, 0x7A2FEA), grad(0xFFB62E, 0xE08A00),
    ]

    static func grad(_ a: UInt32, _ b: UInt32) -> LinearGradient {
        LinearGradient(colors: [Color(hex: a), Color(hex: b)],
                       startPoint: .topLeading, endPoint: .bottomTrailing)
    }

    static func gradient(for title: String) -> LinearGradient {
        var h: UInt32 = 0
        for u in title.unicodeScalars { h = (h &* 31 &+ u.value) & 0xFFFF_FFFF }
        return iconGradients[Int(h % UInt32(iconGradients.count))]
    }
}

extension Color {
    init(hex: UInt32) {
        self.init(
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255
        )
    }
}

/// 卡片通用阴影
struct CardStyle: ViewModifier {
    var padding: CGFloat = 14
    func body(content: Content) -> some View {
        content
            .padding(padding)
            .background(Theme.card)
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            .shadow(color: .black.opacity(0.05), radius: 10, x: 0, y: 4)
    }
}

extension View {
    func cardStyle(padding: CGFloat = 14) -> some View {
        modifier(CardStyle(padding: padding))
    }
}
