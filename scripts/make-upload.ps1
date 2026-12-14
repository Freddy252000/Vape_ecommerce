# Usage: npm run package:godaddy  (runs the build first, then writes cherry-retail-upload.zip)
param([string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path, [string]$Zip = "")
if (-not $Zip) { $Zip = Join-Path $Root "cherry-retail-upload.zip" }
# Builds the GoDaddy upload ZIP with standard forward-slash paths (Compress-Archive on Windows PowerShell uses backslashes).
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$files = @('package.json','package-lock.json','index.html','vite.config.ts','vitest.config.ts','tsconfig.json','tsconfig.test.json','postcss.config.js','tailwind.config.js')
$dirs = @('src','server','public','dist')
# Never upload: local database, tests, editor/build caches.
$skip = '(^|/)__tests__(/|$)|^server/data(/|$)|\.tsbuildinfo$'
if (Test-Path $Zip) { Remove-Item $Zip -Force -Confirm:$false }
$arc = [IO.Compression.ZipFile]::Open($Zip, [IO.Compression.ZipArchiveMode]::Create)
$n = 0
try {
  $all = @(); foreach ($f in $files) { $all += Get-Item (Join-Path $Root $f) }
  foreach ($d in $dirs) { $all += Get-ChildItem (Join-Path $Root $d) -Recurse -File }
  foreach ($item in $all) {
    $rel = $item.FullName.Substring($Root.Length).TrimStart('\','/').Replace('\','/')
    if ($rel -match $skip -and -not $rel.StartsWith('dist/')) { continue }
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($arc, $item.FullName, $rel, [IO.Compression.CompressionLevel]::Optimal) | Out-Null
    $n++
  }
} finally { $arc.Dispose() }
$z = [IO.Compression.ZipFile]::OpenRead($Zip)
$bad = @($z.Entries | Where-Object { $_.FullName -match '\\' }).Count
$tests = @($z.Entries | Where-Object { $_.FullName -match '__tests__|^server/data/' }).Count
$srcData = @($z.Entries | Where-Object { $_.FullName -like 'src/data/*' } | ForEach-Object { $_.Name }) -join ', '
"src/data included: $srcData"
$z.Dispose()
"{0} files, {1:N1} MB, backslash paths: {2}, test/db files: {3}" -f $n, ((Get-Item $Zip).Length/1MB), $bad, $tests
