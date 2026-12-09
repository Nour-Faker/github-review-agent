import httpx
import os
from dataclasses import dataclass
from app.logger import get_logger

logger = get_logger("diff_extractor")

@dataclass
class DiffHunk:
    file: str
    lines: str
    content: str
    position: int = 1


class DiffExtractor:

    def __init__(self):
        self.token = os.getenv("GITHUB_TOKEN")

    def is_oversized(self, diff: str) -> bool:
        from app.database import get_setting
        max_lines = int(get_setting("max_diff_lines", "500"))
        return len(diff.split("\n")) > max_lines

    async def fetch_diff(self, repo: str, pr_number: int) -> str:
        url = f"https://api.github.com/repos/{repo}/pulls/{pr_number}"
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Accept": "application/vnd.github.v3.diff",
            "X-GitHub-Api-Version": "2022-11-28"
        }
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=headers, follow_redirects=True)
        logger.info(f"fetch_diff status={response.status_code} len={len(response.text)}")
        response.raise_for_status()
        return response.text

    def parse_hunks(self, diff: str) -> list[DiffHunk]:
        hunks = []
        current_file = ""
        current_lines = ""
        current_content = []
        current_position = 1
        hunk_start_position = 1

        for line in diff.split("\n"):
            if line.startswith("diff --git"):
                if current_file and current_content:
                    hunks.append(DiffHunk(
                        file=current_file,
                        lines=current_lines,
                        content="\n".join(current_content),
                        position=hunk_start_position
                    ))
                current_file = line.split(" b/")[-1]
                current_content = []
                current_lines = ""
            elif line.startswith("@@"):
                current_lines = line
                hunk_start_position = current_position
            else:
                current_content.append(line)
            current_position += 1

        if current_file and current_content:
            hunks.append(DiffHunk(
                file=current_file,
                lines=current_lines,
                content="\n".join(current_content),
                position=hunk_start_position
            ))

        return hunks