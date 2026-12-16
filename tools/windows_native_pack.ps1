<#
[INPUT]: 依赖Windows目标版本配置、当前生成的native manifest/三pack、安装根及主脚本断言
[OUTPUT]: 校验清单根、标量类型、Windows目标版本、production profile和三语集合，逐字节绑定安装资源与生成输入
[POS]: tools 的Windows native pack校验器；由NSIS安装冒烟调用，不持有全局状态
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
#>
function Assert-InstalledNativeResources {
    param(
        [Parameter(Mandatory = $true)]
        [string]$SourceRoot,
        [Parameter(Mandatory = $true)]
        [string]$InstallRoot
    )

    $windowsTarget = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'cavalry_native_windows_target.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $nativePackLocales = @('zh-Hans', 'zh-Hant', 'ja_JP')
    $installedNativePackRoot = Join-Path $InstallRoot 'target\native-language-packs'
    $sourceManifestPath = Join-Path $SourceRoot 'manifest.json'
    $installedManifestPath = Join-Path $installedNativePackRoot 'manifest.json'
    foreach ($path in @($sourceManifestPath, $installedManifestPath)) {
        Assert-Condition -Condition (Test-Path -LiteralPath $path -PathType Leaf) `
            -Message "Native resource manifest is missing: $path"
    }

    $sourceManifestLength = (Get-Item -LiteralPath $sourceManifestPath -Force).Length
    $installedManifestLength = (Get-Item -LiteralPath $installedManifestPath -Force).Length
    $sourceManifestHash = (Get-FileHash -LiteralPath $sourceManifestPath -Algorithm SHA256).Hash.ToLowerInvariant()
    $installedManifestHash = (Get-FileHash -LiteralPath $installedManifestPath -Algorithm SHA256).Hash.ToLowerInvariant()
    Assert-Condition `
        -Condition ($sourceManifestLength -eq $installedManifestLength -and $sourceManifestHash -ceq $installedManifestHash) `
        -Message 'Installed native resource manifest differs byte-for-byte from the current generated input.'

    # ConvertFrom-Json can enumerate a single-element root array. Comparisons on
    # arrays return matching items, and PowerShell also coerces strings to numbers.
    $json = Get-Content -LiteralPath $sourceManifestPath -Raw -Encoding UTF8
    Assert-Condition -Condition ($json -match '^\s*\{') -Message 'Expected a native resource manifest object.'
    $manifest = $json | ConvertFrom-Json
    Assert-Condition `
        -Condition (
            ($manifest.schemaVersion -is [int] -or $manifest.schemaVersion -is [long]) -and
            $manifest.schemaVersion -eq 1 -and
            $manifest.kind -is [string] -and
            $manifest.kind -ceq 'production-2.8' -and
            $manifest.cavalryVersion -is [string] -and
            $manifest.cavalryVersion -ceq $windowsTarget.cavalryVersion -and
            $manifest.complete -is [bool] -and
            $manifest.complete -eq $true
        ) `
        -Message 'Current native resource manifest is not a complete production-2.8 bundle.'

    $actualLocales = @(
        $manifest.packs.PSObject.Properties |
            Select-Object -ExpandProperty Name |
            Sort-Object
    )
    $expectedLocales = @($nativePackLocales | Sort-Object)
    $localeDifferences = @(
        Compare-Object -ReferenceObject $expectedLocales -DifferenceObject $actualLocales -CaseSensitive
    )
    Assert-Condition -Condition ($localeDifferences.Count -eq 0) `
        -Message 'Native resource manifest must contain exactly zh-Hans, zh-Hant, and ja_JP.'

    foreach ($locale in $nativePackLocales) {
        $info = $manifest.packs.PSObject.Properties[$locale].Value
        Assert-Condition `
            -Condition (
                $info.file -is [string] -and
                $info.file -ceq "$locale.json" -and
                ($info.bytes -is [int] -or $info.bytes -is [long]) -and
                $info.bytes -gt 0 -and
                $info.sha256 -is [string] -and
                $info.sha256 -cmatch '^[0-9a-f]{64}$'
            ) `
            -Message "Native resource manifest metadata is invalid for $locale."

        $sourcePackPath = Join-Path $SourceRoot $info.file
        $installedPackPath = Join-Path $installedNativePackRoot $info.file
        foreach ($path in @($sourcePackPath, $installedPackPath)) {
            Assert-Condition -Condition (Test-Path -LiteralPath $path -PathType Leaf) `
                -Message "Native resource pack is missing: $path"
        }

        $sourcePackLength = (Get-Item -LiteralPath $sourcePackPath -Force).Length
        $installedPackLength = (Get-Item -LiteralPath $installedPackPath -Force).Length
        $sourcePackHash = (Get-FileHash -LiteralPath $sourcePackPath -Algorithm SHA256).Hash.ToLowerInvariant()
        $installedPackHash = (Get-FileHash -LiteralPath $installedPackPath -Algorithm SHA256).Hash.ToLowerInvariant()
        Assert-Condition `
            -Condition (
                $sourcePackLength -eq $info.bytes -and
                $sourcePackHash -ceq $info.sha256 -and
                $installedPackLength -eq $sourcePackLength -and
                $installedPackHash -ceq $sourcePackHash
            ) `
            -Message "Installed native resource pack differs from its manifest/source: $locale."
    }
}
