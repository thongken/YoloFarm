param(
    [string]$Action = "upgrade",
    [string]$Target = "head"
)

uv run alembic $Action $Target
