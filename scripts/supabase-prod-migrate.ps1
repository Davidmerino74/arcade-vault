<#
  Migra Supabase dev -> producción. Lo ejecuta el USUARIO en su terminal (Claude no tiene acceso a prod).

  Requisitos: PostgreSQL 17 client tools (psql, pg_dump) en PATH; Node (npx supabase).
  Variables de entorno (cadenas Session pooler, puerto 5432):
    $env:DEV_DB_URL  = 'postgresql://postgres.<ref-dev>:<pwd>@aws-0-<region>.pooler.supabase.com:5432/postgres'
    $env:PROD_DB_URL = 'postgresql://postgres.<ref-prod>:<pwd>@aws-0-<region>.pooler.supabase.com:5432/postgres'

  Uso:  pwsh scripts/supabase-prod-migrate.ps1 [-Step all|precheck|schema|dump|restore|verify]
  Runbook: supabase/PRODUCTION.md
#>
param(
  [ValidateSet('all', 'precheck', 'schema', 'dump', 'restore', 'verify')]
  [string]$Step = 'all'
)

$ErrorActionPreference = 'Stop'
$DevUrl = $env:DEV_DB_URL
$ProdUrl = $env:PROD_DB_URL
$DumpDir = Join-Path ([IO.Path]::GetTempPath()) 'arcade-vault-migration'
$DumpFile = Join-Path $DumpDir 'data.sql'
$Tables = 'auth.users', 'auth.identities', 'public.games', 'public.profiles', 'public.scores'

function Fail($msg) { Write-Host "ERROR: $msg" -ForegroundColor Red; exit 1 }
function Info($msg) { Write-Host "==> $msg" -ForegroundColor Cyan }
function Scalar($url, $sql) {
  $out = psql --dbname $url --no-psqlrc --tuples-only --no-align --command $sql
  if ($LASTEXITCODE -ne 0) { Fail "psql falló: $sql" }
  return ($out | Out-String).Trim()
}

# --- Comprobaciones previas de entorno ---
if (-not $DevUrl -or -not $ProdUrl) { Fail 'Define DEV_DB_URL y PROD_DB_URL.' }
if ($DevUrl -eq $ProdUrl) { Fail 'DEV_DB_URL y PROD_DB_URL son iguales.' }
foreach ($tool in 'psql', 'pg_dump', 'npx') {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { Fail "Falta '$tool' en PATH." }
}
$pgMajor = [int](((pg_dump --version) -replace '.*?(\d+)\.\d+.*', '$1'))
if ($pgMajor -lt 17) { Fail "pg_dump $pgMajor < 17 (las bases son PG17)." }

function Confirm-Prod($what) {
  $ref = ([regex]::Match($ProdUrl, 'postgres\.([a-z0-9]+)')).Groups[1].Value
  Write-Host "`nVa a: $what" -ForegroundColor Yellow
  Write-Host "Destino (proyecto prod): $ref" -ForegroundColor Yellow
  $a = Read-Host "Escribe el ref de producción ($ref) para continuar"
  if ($a -ne $ref) { Fail 'Cancelado.' }
}

function Invoke-Precheck {
  Info 'precheck: prod debe estar sin usuarios ni tablas del juego'
  $users = Scalar $ProdUrl 'select count(*) from auth.users'
  if ($users -ne '0') { Fail "prod ya tiene $users usuarios en auth.users. Abortado." }
  $has = Scalar $ProdUrl "select to_regclass('public.scores') is not null"
  if ($has -eq 't') { Write-Host 'Aviso: public.scores ya existe en prod (esquema aplicado). Se vaciará en el restore.' -ForegroundColor Yellow }
  Info 'precheck OK'
}

function Invoke-Schema {
  Confirm-Prod 'aplicar las migraciones de supabase/migrations/ (db push)'
  npx supabase db push --db-url $ProdUrl
  if ($LASTEXITCODE -ne 0) { Fail 'db push falló.' }
}

function Invoke-Dump {
  Info "dump: datos de dev -> $DumpFile"
  New-Item -ItemType Directory -Force $DumpDir | Out-Null
  $dumpArgs = @('--dbname', $DevUrl, '--data-only', '--no-owner', '--no-privileges', '--file', $DumpFile)
  foreach ($t in $Tables) { $dumpArgs += @('--table', $t) }
  pg_dump @args
  if ($LASTEXITCODE -ne 0) { Fail 'pg_dump falló.' }
}

function Invoke-Restore {
  if (-not (Test-Path $DumpFile)) { Fail "No existe $DumpFile (ejecuta -Step dump)." }
  Confirm-Prod 'VACIAR games/scores/profiles y cargar datos (incluye auth.users)'
  # replica: no disparan triggers (perfil) ni se validan FKs durante la carga.
  $pre = Join-Path $DumpDir 'pre.sql'
  Set-Content -Path $pre -Encoding utf8 -Value @'
set session_replication_role = replica;
truncate public.scores, public.profiles, public.games;
'@
  psql --dbname $ProdUrl --no-psqlrc --single-transaction --variable ON_ERROR_STOP=1 --file $pre --file $DumpFile
  if ($LASTEXITCODE -ne 0) { Fail 'restore falló (transacción revertida).' }
  Info 'restore OK'
}

function Invoke-Verify {
  Info 'verify: conteos dev vs prod'
  $sql = "select 'users', count(*) from auth.users union all select 'identities', count(*) from auth.identities union all select 'games', count(*) from public.games union all select 'profiles', count(*) from public.profiles union all select 'scores', count(*) from public.scores order by 1"
  $d = Scalar $DevUrl $sql
  $p = Scalar $ProdUrl $sql
  Write-Host "--- dev ---`n$d`n--- prod ---`n$p"
  if ($d -ne $p) { Fail 'Los conteos NO coinciden.' }
  $trg = Scalar $ProdUrl "select string_agg(tgname, ',' order by tgname) from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal"
  Write-Host "Triggers en auth.users (prod): $trg"
  if ($trg -notmatch 'on_auth_user_created' -or $trg -notmatch 'on_auth_user_confirmed') { Fail 'Faltan triggers de perfil en prod.' }
  Info 'verify OK'
}

function Invoke-Cleanup {
  if (Test-Path $DumpDir) {
    Remove-Item -Recurse -Force $DumpDir
    Info 'dump borrado (contenía emails y hashes de contraseña)'
  }
}

switch ($Step) {
  'precheck' { Invoke-Precheck }
  'schema' { Invoke-Schema }
  'dump' { Invoke-Dump }
  'restore' { Invoke-Restore }
  'verify' { Invoke-Verify }
  'all' {
    Invoke-Precheck; Invoke-Schema; Invoke-Dump; Invoke-Restore; Invoke-Verify; Invoke-Cleanup
    Info 'Hecho. Sigue con el checklist de dashboard en supabase/PRODUCTION.md'
  }
}
