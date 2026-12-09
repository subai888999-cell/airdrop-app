<#
  超级签 · 重签名脚本（Windows）
  ------------------------------------------------------------
  作用：把未签名的 ipa 用你自己的证书 + Ad Hoc 描述文件重新签好。

  参数：
    -Ipa        未签名的 ipa（CI 出的 AirdropApp-unsigned.ipa）
    -P12        导出的开发者证书 iOS Development 的 .p12 文件
    -Provision  描述文件 .mobileprovision（必须包含要安装设备的 UDID）
    -Password   .p12 的密码（导出时自己设的）
    -Out        输出的 ipa 路径，默认在源文件旁边加 -signed

  示例：
    .\resign.ps1 -Ipa ..\build\AirdropApp-unsigned.ipa -P12 .\certs\dev.p12 `
                 -Provision .\certs\adhoc.mobileprovision -Password 123456

  依赖 zsign：
    https://github.com/zhlynn/zsign/releases  下载 Releases 里的 Windows 版，
    解压后把 zsign.exe 放到 sign\bin\ 目录，或加到 PATH，或用 -Zsign 指定路径。
#>
param(
    [Parameter(Mandatory = $true)][string]$Ipa,
    [Parameter(Mandatory = $true)][string]$P12,
    [Parameter(Mandatory = $true)][string]$Provision,
    [string]$Password = "",
    [string]$Out = "",
    [string]$Zsign = ""
)

$ErrorActionPreference = "Stop"

function Fail($msg) { Write-Host "[失败] $msg" -ForegroundColor Red; exit 1 }

# 先把相对路径钉成绝对路径，后面切工作目录也不会丢
foreach ($name in @("Ipa", "P12", "Provision")) {
    $v = Get-Variable -Name $name -ValueOnly
    if ($v) { Set-Variable -Name $name -Value ([System.IO.Path]::GetFullPath($v)) }
}

# ---------- 检查文件 ----------
foreach ($f in @($Ipa, $P12, $Provision)) {
    if (-not (Test-Path $f)) { Fail "文件不存在：$f" }
}

# ---------- 找 zsign ----------
if (-not $Zsign) {
    $candidates = @(
        (Join-Path $PSScriptRoot "bin\zsign.exe"),
        (Join-Path $PSScriptRoot "zsign.exe"),
        "zsign.exe"
    )
    foreach ($c in $candidates) {
        $cmd = Get-Command $c -ErrorAction SilentlyContinue
        if ($cmd) { $Zsign = $cmd.Source; break }
    }
}
if (-not $Zsign -or -not (Test-Path $Zsign)) {
    Write-Host "[失败] 没找到 zsign.exe" -ForegroundColor Red
    Write-Host "  下载 Windows 版：https://github.com/zhlynn/zsign/releases"
    Write-Host "  解压后把 zsign.exe 放进 sign\bin\ 目录，或用 -Zsign 直接指定路径"
    exit 1
}

# ---------- 输出路径 ----------
if (-not $Out) {
    $dir = Split-Path $Ipa -Parent
    $name = [System.IO.Path]::GetFileNameWithoutExtension($Ipa)
    $Out = Join-Path $dir "$name-signed.ipa"
}

# ---------- 描述文件基本信息 ----------
Write-Host ""
Write-Host "重签名开始" -ForegroundColor Cyan
Write-Host "  ipa        : $Ipa"
Write-Host "  证书       : $P12"
Write-Host "  描述文件   : $Provision"
Write-Host "  输出       : $Out"
Write-Host "  zsign      : $Zsign"
Write-Host ""

$prev = Get-Location
try {
    Set-Location (Split-Path $PSScriptRoot -Parent)   # 项目根目录

    & $Zsign -k $P12 -p $Password -m $Provision -o $Out -z 9 $Ipa
    $code = $LASTEXITCODE
}
finally {
    Set-Location $prev
}

if ($code -ne 0) { Fail "zsign 返回 $code，签名失败（常见原因：p12 密码错、描述文件不匹配、ipa 内 Info.plist 损坏）" }
if (-not (Test-Path $Out)) { Fail "没有生成输出文件，检查上面 zsign 的输出" }

$size = [math]::Round((Get-Item $Out).Length / 1MB, 2)
Write-Host ""
Write-Host "[成功] 已签名：$Out ($size MB)" -ForegroundColor Green
Write-Host ""
Write-Host "下一步：把 ipa 上传到 OTA 目录并生成安装页"
Write-Host "  .\mkota.ps1 -Ipa `"$Out`" -BaseUrl https://你的域名 -Title 空投"
