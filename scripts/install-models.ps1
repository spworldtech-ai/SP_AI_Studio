param([string[]]$Models=@('wan21'),[ValidateSet('text','image','both')][string]$Mode='text',[switch]$Download,[switch]$AcceptLicenses)
$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$venv=Join-Path $HOME 'sp-ai-video-venv'
if (!(Test-Path "$venv/Scripts/python.exe")) { python -m venv $venv; if ($LASTEXITCODE) { throw 'venv failed' } }
$python="$venv/Scripts/python.exe"
if ($Download) { & $python -m pip install -r scripts/local-video-requirements.txt; if ($LASTEXITCODE) {throw 'Dependencies failed'} }
$argsList=@('scripts/install-local-models.py','--models')+$Models+@('--mode',$Mode)
if ($Download) {$argsList+='--download'};if ($AcceptLicenses) {$argsList+='--accept-licenses'}
& $python @argsList
if ($LASTEXITCODE) {throw 'Model setup failed'}
Write-Output "LOCAL_VIDEO_PYTHON=$python"
