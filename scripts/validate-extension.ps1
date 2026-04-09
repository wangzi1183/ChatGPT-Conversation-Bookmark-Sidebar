Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptRoot

function Read-JsonFile {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Path
  )

  Get-Content -LiteralPath $Path -Raw | ConvertFrom-Json
}

function Add-Failure {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Message
  )

  $script:failures.Add($Message) | Out-Null
}

function Add-Success {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Message
  )

  $script:successes.Add($Message) | Out-Null
}

function Test-KeyExists {
  param(
    [Parameter(Mandatory = $true)]
    [string[]]$Keys,
    [Parameter(Mandatory = $true)]
    [string]$Key
  )

  return ($Keys -contains $Key)
}

$failures = [System.Collections.Generic.List[string]]::new()
$successes = [System.Collections.Generic.List[string]]::new()

$manifestPath = Join-Path $repoRoot 'manifest.json'
if (-not (Test-Path -LiteralPath $manifestPath)) {
  throw "manifest.json not found at $manifestPath"
}

$manifest = $null
try {
  $manifest = Read-JsonFile -Path $manifestPath
  Add-Success 'manifest.json parsed successfully'
}
catch {
  Add-Failure "manifest.json could not be parsed: $($_.Exception.Message)"
}

if ($manifest) {
  foreach ($contentScript in $manifest.content_scripts) {
    foreach ($scriptPath in $contentScript.js) {
      $absolutePath = Join-Path $repoRoot $scriptPath
      if (Test-Path -LiteralPath $absolutePath) {
        Add-Success "Content script exists: $scriptPath"
      }
      else {
        Add-Failure "Missing content script: $scriptPath"
      }
    }
  }
}

$defaultLocale = if ($manifest -and $manifest.default_locale) { $manifest.default_locale } else { 'en' }
$localesRoot = Join-Path $repoRoot '_locales'

if (-not (Test-Path -LiteralPath $localesRoot)) {
  Add-Failure '_locales directory is missing'
}

$defaultMessages = $null
$defaultKeys = @()
$defaultMessagesPath = Join-Path (Join-Path $localesRoot $defaultLocale) 'messages.json'

if (Test-Path -LiteralPath $defaultMessagesPath) {
  try {
    $defaultMessages = Read-JsonFile -Path $defaultMessagesPath
    $defaultKeys = @($defaultMessages.PSObject.Properties.Name)
    Add-Success "Default locale parsed: $defaultLocale/messages.json"
  }
  catch {
    Add-Failure "Default locale file could not be parsed: $($_.Exception.Message)"
  }
}
else {
  Add-Failure "Default locale file missing: $defaultMessagesPath"
}

$localeDirs = @()
if (Test-Path -LiteralPath $localesRoot) {
  $localeDirs = @(Get-ChildItem -LiteralPath $localesRoot -Directory)
}

foreach ($localeDir in $localeDirs) {
  $messagesPath = Join-Path $localeDir.FullName 'messages.json'
  if (-not (Test-Path -LiteralPath $messagesPath)) {
    Add-Failure "Locale file missing: $($localeDir.Name)/messages.json"
    continue
  }

  try {
    $messages = Read-JsonFile -Path $messagesPath
    Add-Success "Locale parsed: $($localeDir.Name)/messages.json"

    if ($defaultKeys.Count -gt 0) {
      $localeKeys = @($messages.PSObject.Properties.Name)
      $missingKeys = @($defaultKeys | Where-Object { $localeKeys -notcontains $_ })
      $extraKeys = @($localeKeys | Where-Object { $defaultKeys -notcontains $_ })

      foreach ($key in $missingKeys) {
        Add-Failure "Locale $($localeDir.Name) is missing key: $key"
      }

      foreach ($key in $extraKeys) {
        Add-Failure "Locale $($localeDir.Name) has unexpected key: $key"
      }

      if ($missingKeys.Count -eq 0 -and $extraKeys.Count -eq 0) {
        Add-Success "Locale key set matches default locale: $($localeDir.Name)"
      }
    }
  }
  catch {
    Add-Failure "Locale file could not be parsed: $($localeDir.Name)/messages.json - $($_.Exception.Message)"
  }
}

if ($defaultKeys.Count -gt 0) {
  $manifestRaw = Get-Content -LiteralPath $manifestPath -Raw
  $manifestMessageKeys = @([regex]::Matches($manifestRaw, '__MSG_([A-Za-z0-9_]+)__') | ForEach-Object {
    $_.Groups[1].Value
  } | Sort-Object -Unique)

  foreach ($key in $manifestMessageKeys) {
    if (Test-KeyExists -Keys $defaultKeys -Key $key) {
      Add-Success "Manifest i18n key found: $key"
    }
    else {
      Add-Failure "Manifest references missing locale key: $key"
    }
  }
}

$sourceRoot = Join-Path $repoRoot 'src/content'
$sourceFiles = @(
  Get-ChildItem -LiteralPath $sourceRoot -Recurse |
    Where-Object { -not $_.PSIsContainer -and $_.Extension -eq '.js' }
)

$i18nPattern = 'i18n\.t\("([^"]+)"'
$usedI18nKeys = [System.Collections.Generic.HashSet[string]]::new()

foreach ($file in $sourceFiles) {
  $raw = Get-Content -LiteralPath $file.FullName -Raw
  $matches = [regex]::Matches($raw, $i18nPattern)
  foreach ($match in $matches) {
    [void]$usedI18nKeys.Add($match.Groups[1].Value)
  }
}

foreach ($key in $usedI18nKeys) {
  if (Test-KeyExists -Keys $defaultKeys -Key $key) {
    Add-Success "Runtime i18n key found: $key"
  }
  else {
    Add-Failure "Runtime source references missing locale key: $key"
  }
}

$unexpectedFiles = @(
  Get-ChildItem -LiteralPath $repoRoot -Recurse |
    Where-Object {
      -not $_.PSIsContainer -and (
        $_.Name -match '\.runtime\.js$' -or
        $_.Name -match '\.new\.[^.]+$'
      )
    }
)

if ($unexpectedFiles.Count -eq 0) {
  Add-Success 'No temporary .runtime.js or .new files remain'
}
else {
  foreach ($file in $unexpectedFiles) {
    Add-Failure "Unexpected leftover file: $($file.FullName)"
  }
}

Write-Host ''
Write-Host 'Validation summary'
Write-Host '------------------'

foreach ($message in $successes) {
  Write-Host "[OK] $message"
}

if ($failures.Count -gt 0) {
  Write-Host ''
  foreach ($message in $failures) {
    Write-Host "[FAIL] $message"
  }

  throw "Validation failed with $($failures.Count) issue(s)."
}

Write-Host ''
Write-Host 'All checks passed.'
