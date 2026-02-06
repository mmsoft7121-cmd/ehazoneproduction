param(
    [string]$BinaryPath = ".\client-agent.exe",
    [string]$ServiceName = "EHAZoneClientAgent"
)

Write-Host "[*] Installing client-agent on Windows..."

if (-not (Test-Path $BinaryPath)) {
    Write-Error "Binary not found at $BinaryPath. Build it first with: `n  set GOOS=windows; set GOARCH=amd64; go build -o client-agent.exe ./cmd"
    exit 1
}

$targetDir = "$Env:ProgramFiles\EHAZone\ClientAgent"
New-Item -ItemType Directory -Force -Path $targetDir | Out-Null

Copy-Item $BinaryPath -Destination "$targetDir\client-agent.exe" -Force

$svc = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($svc) {
    Write-Host "Service already exists, stopping and removing..."
    Stop-Service -Name $ServiceName -Force
    sc.exe delete $ServiceName | Out-Null
}

sc.exe create $ServiceName binPath= "`"$targetDir\client-agent.exe`" login" start= auto | Out-Null

Start-Service -Name $ServiceName

Write-Host "[*] Installation complete. Service status:"
Get-Service -Name $ServiceName

