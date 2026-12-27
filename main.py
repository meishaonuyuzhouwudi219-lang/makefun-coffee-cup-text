from pathlib import Path

ENTRY_TEXT = (
    "It's 3 PM, I've been empty since noon, and I'm just a cold paperweight "
    "with abandonment issues. Refill me or I tell Slack you're not actually 'busy.'"
)


def main() -> None:
    assert len(ENTRY_TEXT) <= 160, f"Entry exceeds 160 characters: {len(ENTRY_TEXT)}"
    output_dir = Path("/output")
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / "entry.txt").write_text(ENTRY_TEXT, encoding="utf-8")


if __name__ == "__main__":
    main()
