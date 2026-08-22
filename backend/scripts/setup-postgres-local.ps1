[CmdletBinding()]
param(
  [string]$PostgresHost = "localhost",
  [int]$Port = 5432,
  [string]$Superuser = "postgres",
  [string]$AppUser = "contemporaneo",
  [string]$AppPassword = "contemporaneo_local",
  [string]$Database = "contemporaneo"
)

$ErrorActionPreference = "Stop"

$postgresBin = "C:\Program Files\PostgreSQL\17\bin"
$psql = Join-Path $postgresBin "psql.exe"
$pgIsReady = Join-Path $postgresBin "pg_isready.exe"

if (-not (Test-Path -LiteralPath $psql)) {
  throw "PostgreSQL 17 no esta instalado en la ruta esperada: $psql"
}

& $pgIsReady --host $PostgresHost --port $Port --username $Superuser | Out-Host
if ($LASTEXITCODE -ne 0) {
  throw "PostgreSQL no esta escuchando en ${PostgresHost}:$Port. Comprueba el servicio postgresql-x64-17."
}

$securePassword = Read-Host "Contrasena local del superusuario postgres" -AsSecureString
$credential = [System.Management.Automation.PSCredential]::new($Superuser, $securePassword)
$plainPassword = $credential.GetNetworkCredential().Password

$sql = @'
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', :'app_user', :'app_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'app_user')
\gexec

SELECT format('ALTER ROLE %I WITH LOGIN PASSWORD %L', :'app_user', :'app_password')
\gexec

SELECT format('CREATE DATABASE %I OWNER %I', :'app_database', :'app_user')
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = :'app_database')
\gexec
'@

try {
  $env:PGPASSWORD = $plainPassword
  $sql | & $psql `
    --host $PostgresHost `
    --port $Port `
    --username $Superuser `
    --dbname postgres `
    --set ON_ERROR_STOP=1 `
    --set "app_user=$AppUser" `
    --set "app_password=$AppPassword" `
    --set "app_database=$Database"

  if ($LASTEXITCODE -ne 0) {
    throw "No se pudo crear la base local. Verifica la contrasena de postgres e intentalo otra vez."
  }
}
finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  $plainPassword = $null
  $credential = $null
  $securePassword = $null
}

Write-Host "Base local preparada: postgresql://${AppUser}@${PostgresHost}:$Port/$Database"
