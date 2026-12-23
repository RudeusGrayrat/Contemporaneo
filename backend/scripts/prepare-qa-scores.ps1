param(
  [string]$SourceDirectory = (Join-Path $PSScriptRoot '../assets/qa-musicxml'),
  [string]$OutputDirectory = (Join-Path $PSScriptRoot '../../frontend/public/qa-scores')
)

Add-Type -AssemblyName System.IO.Compression.FileSystem
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
foreach ($file in Get-ChildItem -LiteralPath $SourceDirectory -Filter '*.mxl') {
  $archive = [System.IO.Compression.ZipFile]::OpenRead($file.FullName)
  try {
    $container = $archive.GetEntry('META-INF/container.xml')
    if (!$container) { throw "Missing container: $($file.Name)" }
    $reader = [System.IO.StreamReader]::new($container.Open())
    try { $containerText = $reader.ReadToEnd() } finally { $reader.Dispose() }
    $document = [System.Xml.XmlDocument]::new()
    $document.XmlResolver = $null
    $document.LoadXml($containerText)
    $root = $document.SelectSingleNode("//*[local-name()='rootfile']")
    $entry = $archive.GetEntry($root.GetAttribute('full-path'))
    if (!$entry -or $entry.Length -gt 20000000) { throw "Invalid score: $($file.Name)" }
    $reader = [System.IO.StreamReader]::new($entry.Open())
    try { $score = $reader.ReadToEnd() } finally { $reader.Dispose() }
    if ($score -match '<!ENTITY') { throw "Entity declaration: $($file.Name)" }
    $score = [regex]::Replace($score, '<!DOCTYPE[^>]*>', '', 'IgnoreCase')
    $target = Join-Path $OutputDirectory ($file.BaseName + '.musicxml')
    [System.IO.File]::WriteAllText($target, $score, [System.Text.UTF8Encoding]::new($false))
    Get-Item -LiteralPath $target | Select-Object Name, Length
  } finally { $archive.Dispose() }
}
