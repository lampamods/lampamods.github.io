$root = Split-Path -Parent $PSScriptRoot
$failed = $false

foreach($name in 'lampa-source', 'lampa') {
    $path = Join-Path $root $name
    $url = "https://github.com/yumata/$name.git"
    Write-Host "[$name]"

    if(!(Test-Path -LiteralPath (Join-Path $path '.git'))) {
        git clone $url $path
    } else {
        $origin = git -C $path remote get-url origin
        $branch = git -C $path branch --show-current
        if($origin -cne $url -and $origin -cne "https://github.com/yumata/$name") {
            Write-Error "Unexpected origin in $path. Skipping."
            $failed = $true
            continue
        }
        if($branch -cne 'main') {
            Write-Error "Expected branch main in $path. Skipping."
            $failed = $true
            continue
        }
        git -C $path pull --ff-only origin main
    }
    if($LASTEXITCODE -ne 0) { $failed = $true }
}

if($failed) { exit 1 }
