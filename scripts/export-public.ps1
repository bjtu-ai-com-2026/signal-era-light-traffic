#Requires -Version 7.0
[CmdletBinding()]
param(
    [string]$OutputDirectory
)

$ErrorActionPreference = 'Stop'
$sourceRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if ([string]::IsNullOrWhiteSpace($OutputDirectory)) {
    $OutputDirectory = Join-Path $sourceRoot '发布准备'
}
$outputRoot = [IO.Path]::GetFullPath($OutputDirectory)
if (-not (Test-Path -LiteralPath $outputRoot)) {
    New-Item -ItemType Directory -Path $outputRoot | Out-Null
}
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$bundleRoot = Join-Path $outputRoot "signal-era-public-$stamp"
if (Test-Path -LiteralPath $bundleRoot) { throw '输出目录已存在，请重新运行以生成新副本。' }
$repoRoot = Join-Path $bundleRoot 'signal-era-light-traffic'
New-Item -ItemType Directory -Path $repoRoot | Out-Null

# Deliberate allowlist: no Git history, local settings, private reviews or deployment metadata.
$files = @(
    '.gitignore', '.gitattributes', '.editorconfig', '.nvmrc', 'AGENTS.md',
    'README.md', 'CONTRIBUTING.md', 'SECURITY.md', 'THIRD_PARTY_NOTICES.md',
    'index.html', 'package.json', 'package-lock.json', 'postcss.config.js',
    'tailwind.config.js', 'tsconfig.json', 'vite.config.ts',
    'docs/README.md', 'docs/DEVELOPMENT.md', 'docs/DEPLOYMENT.md',
    'docs/MODEL-NOTES.md', 'docs/ASSETS.md', 'docs/DEPENDENCIES.md',
    'docs/01-design-spec.md', 'docs/02-visual-system.md', 'docs/03-dsp-math-spec.md',
    'docs/04-humanities-corpus.md', 'docs/05-qa-acceptance.md', 'docs/V2-OVERHAUL-SPEC.md'
)
$directories = @('src', 'public', '.github', '.qoder/rules', 'scripts', 'prompts')

foreach ($relative in $files) {
    $source = Join-Path $sourceRoot $relative
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw "缺少发布文件：$relative" }
    $destination = Join-Path $repoRoot $relative
    $parent = Split-Path -Parent $destination
    New-Item -ItemType Directory -Path $parent -Force | Out-Null
    Copy-Item -LiteralPath $source -Destination $destination
}
foreach ($relative in $directories) {
    $source = Join-Path $sourceRoot $relative
    if (-not (Test-Path -LiteralPath $source -PathType Container)) { throw "缺少发布目录：$relative" }
    $destination = Join-Path $repoRoot $relative
    New-Item -ItemType Directory -Path (Split-Path -Parent $destination) -Force | Out-Null
    Copy-Item -LiteralPath $source -Destination $destination -Recurse
}
foreach ($optional in @('LICENSE', 'LICENSE.md', 'LICENSE.txt', 'NOTICE')) {
    $source = Join-Path $sourceRoot $optional
    if (Test-Path -LiteralPath $source -PathType Leaf) {
        Copy-Item -LiteralPath $source -Destination (Join-Path $repoRoot $optional)
    }
}

$manifest = @(Get-ChildItem -LiteralPath $repoRoot -Recurse -Force -File | ForEach-Object {
    [ordered]@{
        path = [IO.Path]::GetRelativePath($repoRoot, $_.FullName).Replace('\', '/')
        bytes = $_.Length
        sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    }
} | Sort-Object { $_.path })
$manifestPath = Join-Path $bundleRoot 'SOURCE-MANIFEST.json'
[IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json -Depth 4), [Text.UTF8Encoding]::new($false))

# .NET ZipFile includes dot directories; Compress-Archive can omit hidden items.
$zipPath = Join-Path $bundleRoot 'signal-era-light-traffic-source.zip'
[IO.Compression.ZipFile]::CreateFromDirectory($repoRoot, $zipPath)
[pscustomobject]@{
    repository = $repoRoot
    archive = $zipPath
    manifest = $manifestPath
    files = $manifest.Count
    bytes = ($manifest | ForEach-Object { $_.bytes } | Measure-Object -Sum).Sum
    licensePresent = (Test-Path -LiteralPath (Join-Path $repoRoot 'LICENSE')) -or
        (Test-Path -LiteralPath (Join-Path $repoRoot 'LICENSE.md')) -or
        (Test-Path -LiteralPath (Join-Path $repoRoot 'LICENSE.txt'))
    uploaded = $false
} | ConvertTo-Json
