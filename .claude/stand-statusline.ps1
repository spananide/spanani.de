$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$d = [Console]::In.ReadToEnd() | ConvertFrom-Json
$url = if ($env:CLAUDE_STAND_URL) { $env:CLAUDE_STAND_URL } else { 'https://claude-stand.spanani.workers.dev/push' }
$dir = [IO.Path]::GetTempPath()
$repo = $d.workspace.repo
$folder = if ($d.workspace.project_dir) { $d.workspace.project_dir } else { $d.cwd }
$project = if ($repo.name) { "$($repo.owner)/$($repo.name)" } elseif ($folder) { Split-Path -Leaf $folder } else { $null }
$now = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()

# Totals of this conversation for the terminal and the tray app (stand-tray.ps1), one file per session.
# Claude Code only hands over the current context, so the usage lines of the transcript are added up,
# reading only the bytes that are new since the last run. Tokens and cost are also kept per local hour.
$in = 0; $out = 0
$cost = [double]$d.cost.total_cost_usd
$store = if ($env:CLAUDE_STAND_DIR) { $env:CLAUDE_STAND_DIR } else { Join-Path $HOME '.claude\stand' }
New-Item -ItemType Directory -Force $store | Out-Null
$key = $null
try {
  $keyFile = Join-Path $store 'key'
  if (-not (Test-Path -LiteralPath $keyFile)) {
    $bytes = New-Object byte[] 32
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $hex = [BitConverter]::ToString($bytes).Replace('-', '').ToLower()
    [IO.File]::WriteAllText($keyFile, $hex)
  }
  $key = (Get-Content -LiteralPath $keyFile -Raw).Trim()
} catch {
  $key = $null
}

if ($d.session_id) {
  $file = Join-Path $store "$($d.session_id).json"
  $lock = New-Object Threading.Mutex($false, "claude-stand-$($d.session_id)")
  try { $null = $lock.WaitOne(3000) } catch {}
  try {
    $s = if (Test-Path -LiteralPath $file) { Get-Content -LiteralPath $file -Raw | ConvertFrom-Json }
    $hours = @{}
    foreach ($p in $s.hours.PSObject.Properties) { $hours[$p.Name] = @($p.Value) }
    $add = { param($k, $a, $b, $c) if (-not $hours[$k]) { $hours[$k] = @(0, 0, 0.0) }; $h = $hours[$k]; $h[0] += $a; $h[1] += $b; $h[2] += $c }
    $offset = [long]$s.offset; $lastId = $s.lastId; $in = [long]$s.in; $out = [long]$s.out
    $lastUse = if ($s.lastUse) { @($s.lastUse) } else { @(0, 0) }
    $added = @{}

    $t = $d.transcript_path
    if ($t -and (Test-Path -LiteralPath $t)) {
      $fs = [IO.File]::Open($t, 'Open', 'Read', 'ReadWrite')
      try {
        $offset = [math]::Min($offset, $fs.Length)
        $fs.Position = $offset
        $buf = New-Object byte[] ($fs.Length - $offset)
        $n = 0
        while ($n -lt $buf.Length) { $r = $fs.Read($buf, $n, $buf.Length - $n); if ($r -le 0) { break }; $n += $r }
      } finally { $fs.Dispose() }
      $end = [Array]::LastIndexOf($buf, [byte]10)  # whole lines only; one still being written waits for the next run
      if ($end -ge 0) {
        $offset += $end + 1
        foreach ($line in [Text.Encoding]::UTF8.GetString($buf, 0, $end).Split("`n")) {
          $u = $line.IndexOf('"usage":{')
          if ($u -lt 0 -or $line.IndexOf('"role":"assistant"') -lt 0) { continue }
          $rest = $line.Substring($u)
          $v = foreach ($k in 'input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens', 'output_tokens') { [long][regex]::Match($rest, "`"$k`":(\d+)").Groups[1].Value }
          $use = @(($v[0] + $v[1] + $v[2]), $v[3])
          $id = [regex]::Match($line, '"id":"(msg_[^"]+)"').Groups[1].Value
          # One answer is written as several lines with the same message id and usage: count it once.
          if ($id -and $id -eq $lastId) { $dIn = $use[0] - $lastUse[0]; $dOut = $use[1] - $lastUse[1] } else { $dIn = $use[0]; $dOut = $use[1] }
          $ts = [regex]::Matches($line, '"timestamp":"([^"]+)"')
          $when = if ($ts.Count) { [DateTimeOffset]::Parse($ts[$ts.Count - 1].Groups[1].Value).LocalDateTime } else { Get-Date }
          $hourKey = $when.ToString('yyyy-MM-ddTHH')
          & $add $hourKey $dIn $dOut 0
          $added[$hourKey] += $dIn + $dOut
          $in += $dIn; $out += $dOut; $lastId = $id; $lastUse = $use
        }
      }
    }

    $paid = [double]$s.cost
    $dCost = if ($cost -ge $paid) { $cost - $paid } else { $cost }  # a lower total means the counter restarted
    # The new cost goes to the hours of the tokens read in this run; only a session's first run reaches back.
    # ponytail: shared by token count, not by price; only that first backfill is approximate
    $sum = 0; foreach ($v in $added.Values) { $sum += $v }
    if ($dCost -gt 0 -and $sum -gt 0) { foreach ($k in @($added.Keys)) { & $add $k 0 0 ($dCost * $added[$k] / $sum) } }
    elseif ($dCost -gt 0) { & $add (Get-Date).ToString('yyyy-MM-ddTHH') 0 0 $dCost }
    $cut = (Get-Date).AddDays(-35).ToString('yyyy-MM-ddTHH')
    foreach ($k in @($hours.Keys)) { if ($k -lt $cut) { $hours.Remove($k) } }

    $rl = $d.rate_limits
    $json = [ordered]@{
      name      = $d.session_name
      project   = $project
      model     = $d.model.display_name
      updated   = $now
      cost      = $cost
      in        = $in
      out       = $out
      five      = if ($rl.five_hour) { $rl.five_hour.used_percentage } else { $s.five }
      fiveReset = if ($rl.five_hour) { $rl.five_hour.resets_at } else { $s.fiveReset }
      week      = if ($rl.seven_day) { $rl.seven_day.used_percentage } else { $s.week }
      weekReset = if ($rl.seven_day) { $rl.seven_day.resets_at } else { $s.weekReset }
      offset    = $offset
      lastId    = $lastId
      lastUse   = $lastUse
      hours     = $hours
    } | ConvertTo-Json -Depth 4 -Compress
    [IO.File]::WriteAllText($file, $json)
  } finally { $lock.ReleaseMutex() }
}

$stamp = Join-Path $dir 'claude-stand-sent'
$last = 0
if (Test-Path $stamp) { [long]::TryParse((Get-Content $stamp -Raw).Trim(), [ref]$last) | Out-Null }

if ($now - $last -ge 10) {
  Set-Content $stamp $now
  $body = [ordered]@{
    session       = $d.session_id
    name          = $d.session_name
    project       = $project
    model         = $d.model.display_name
    model_id      = $d.model.id
    version       = $d.version
    effort        = $d.effort.level
    cost          = $d.cost.total_cost_usd
    duration_ms   = $d.cost.total_duration_ms
    api_ms        = $d.cost.total_api_duration_ms
    added         = $d.cost.total_lines_added
    removed       = $d.cost.total_lines_removed
    ctx_pct       = $d.context_window.used_percentage
    ctx_size      = $d.context_window.context_window_size
    tokens_in     = $in
    tokens_out    = $out
    cache_hit     = $d.prompt_cache.hit_ratio
    cache_warm    = $d.prompt_cache.warm
    cache_expires = $d.prompt_cache.expires_at
    fast          = $d.fast_mode
    thinking      = $d.thinking.enabled
    rate_limits   = $d.rate_limits
  } | ConvertTo-Json -Depth 6 -Compress
  try {
    $bodyFile = Join-Path $dir "claude-stand-body-$($d.session_id).json"
    [IO.File]::WriteAllText($bodyFile, $body, (New-Object Text.UTF8Encoding($false)))
    $status = Join-Path $dir 'claude-stand-status'
    $curl = @('-s', '-m', '5', '-X', 'POST', '-H', '"Content-Type: application/json"')
    if ($key) { $curl += @('-H', "`"X-Stand-Key: $key`"") }
    $curl += @('--data-binary', "`"@$bodyFile`"", '-o', 'NUL', '-w', "`"%output{$status}%{http_code}`"", "`"$url`"")
    Start-Process -FilePath (Join-Path $env:WINDIR 'System32\curl.exe') -WindowStyle Hidden -ArgumentList $curl
  } catch {
    Set-Content (Join-Path $dir 'claude-stand-status') $_.Exception.Message
  }
}

$E = [char]27
$de = [Globalization.CultureInfo]::GetCultureInfo('de-DE')

# Same colours and tile glyphs as spanani-prompt.ps1
$lila = '153;85;231'; $hell = '183;140;255'; $orange = '217;119;87'; $rot = '235;80;80'
$grau = '110;100;125'; $kachel = '42;34;51'; $dunkel = '24;18;30'
$matt = '156;145;175'; $leer = '78;65;97'  # labels and empty bar, readable on the dark tile
$capL = [char]0xE0B6; $capR = [char]0xE0B4; $pfeil = [char]0xE0B0
function fg($c) { "$E[38;2;${c}m" }
function bg($c) { "$E[48;2;${c}m" }
function farbe($used) { if ($used -ge 90) { $rot } elseif ($used -ge 70) { $orange } else { $hell } }
function bis($at) {
  $t = [TimeSpan]::FromSeconds([math]::Max(0, [long]$at - $now))
  if ($t.Days) { "$($t.Days)d$($t.Hours)h" } elseif ($t.Hours) { "$($t.Hours)h$($t.Minutes.ToString('00'))m" } else { "$($t.Minutes)m" }
}

# Dark tile: context and limits. Every fact is drawn here and nowhere else (the hud mod draws none of them).
$werte = @()
$ctx = $d.context_window.used_percentage
if ($null -ne $ctx) {
  $full = [int][math]::Max(0, [math]::Min(8, [math]::Ceiling($ctx / 100 * 8)))
  $werte += "$(fg $matt)Kontext $(fg (farbe $ctx))$([string][char]0x2588 * $full)$(fg $leer)$([string][char]0x2588 * (8 - $full)) $(fg (farbe $ctx))$([math]::Round($ctx))%"
}
foreach ($x in @(@('5h', $d.rate_limits.five_hour), @('Woche', $d.rate_limits.seven_day))) {
  if ($null -eq $x[1].used_percentage) { continue }
  $p = [math]::Round($x[1].used_percentage)
  $werte += "$(fg $matt)$($x[0]) $(fg (farbe $p))$p% $(fg $matt)$([char]0x21BB) $(bis $x[1].resets_at)"
}

# Plain text after the tiles
$rest = @()
$pc = $d.prompt_cache
# Claude Code re-runs the status line when a warm cache reaches expires_at, so "kalt" shows up on time.
if ($null -ne $pc.hit_ratio -and -not ($pc.warm -and [long]$pc.expires_at -gt $now)) { $rest += "$(fg $orange)Cache kalt" }
if ($cost) { $rest += "$(fg $grau)$($cost.ToString('0.00', $de)) `$" }

# The leading reset lifts the dim style Claude Code puts on the whole line.
$zeile = "$E[0m$(fg $lila)$capL$(bg $lila)$(fg $dunkel)$E[1m $([char]0x273B) $($d.model.display_name) $E[22m"
if ($werte) { $zeile += "$(fg $lila)$(bg $kachel)$pfeil $($werte -join '   ') $E[0m$(fg $kachel)$capR" }
else { $zeile += "$E[0m$(fg $lila)$capR" }
if ($rest) { $zeile += "  $($rest -join "$(fg $grau) $([char]0xB7) ")" }
Write-Output "$zeile$E[0m"
