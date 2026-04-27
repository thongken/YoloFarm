param(
    [switch]$NoReload
)

$reloadFlag = if ($NoReload) { "" } else { "--reload" }
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000 $reloadFlag
