<#
.SYNOPSIS
  Chạy toàn bộ 9 lượt kiểm thử tự động HW04 (3 feature × 3 trình duyệt),
  xuất 9 thư mục HTML report riêng có chứa "Run by: 23120073" và ISO timestamp.
#>
param(
  [string]$StudentId = "23120073"
)

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root

$specs = @(
  @{ Key = "fr02"; File = "tests/fr02-login.spec.ts" },
  @{ Key = "fr08"; File = "tests/fr08-checkout.spec.ts" },
  @{ Key = "fr14"; File = "tests/fr14-category.spec.ts" }
)
$browsers = @("chrome", "msedge", "firefox")

if (Test-Path "reports") { Remove-Item -Recurse -Force "reports" }
New-Item -ItemType Directory -Force "reports" | Out-Null
New-Item -ItemType Directory -Force "results" | Out-Null

$summary = @()

foreach ($spec in $specs) {
  foreach ($browser in $browsers) {
    $isoTs = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK")
    $folderTs = (Get-Date).ToString("yyyyMMdd_HHmmss")
    $reportDir = "reports/$($spec.Key)_${browser}_${folderTs}"
    $jsonOut = "results/$($spec.Key)_${browser}.json"

    Write-Host "`n============================================================" -ForegroundColor Cyan
    Write-Host "Running $($spec.Key) on $browser | Run by: $StudentId | $isoTs" -ForegroundColor Cyan
    Write-Host "Report: $reportDir" -ForegroundColor DarkGray
    Write-Host "============================================================" -ForegroundColor Cyan

    $env:STUDENT_ID = $StudentId
    $env:RUN_TS = $isoTs
    $env:REPORT_DIR = $reportDir
    $env:JSON_REPORT_FILE = $jsonOut

    npx playwright test $spec.File --project=$browser
    $code = $LASTEXITCODE

    $passed = 0; $failed = 0; $total = 0
    if (Test-Path $jsonOut) {
      $j = Get-Content $jsonOut -Raw | ConvertFrom-Json
      $passed = $j.stats.expected
      $failed = $j.stats.unexpected
      $total = $passed + $failed + $j.stats.skipped + $j.stats.flaky
    }

    $summary += [PSCustomObject]@{
      Feature   = $spec.Key.ToUpper()
      Browser   = $browser
      Timestamp = $isoTs
      Total     = $total
      Passed    = $passed
      Failed    = $failed
      ReportDir = $reportDir
      ExitCode  = $code
    }
  }
}

Write-Host "`n================ TỔNG HỢP 9 LƯỢT CHẠY ================" -ForegroundColor Green
$summary | Format-Table -AutoSize
$summary | ConvertTo-Json -Depth 3 | Set-Content -Encoding UTF8 "results/run_summary.json"

Pop-Location
