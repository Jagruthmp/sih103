# October completion review

Run from the repository root after the standard source acquisition and dataset rebuild.

```powershell
.\.venv\Scripts\python.exe -m scripts.review_october_completion
```

The command acquires the pinned October PDF into the candidate directory and writes completion-review.json next to it. The review checks every physical row against two PDF readers and reconciles serials, project codes and section totals. The April–August history must match the SHA-256 in the V1 manifest.

PDF pages 37–38 contain 24 completion entries with reported actual months. Only three give October 2026 as the actual completion month. The remaining entries report earlier months. The note on PDF page 38 describes cumulative expenditure as the last reported amount and cautions that actual completion cost may differ.

The code match and earlier snapshot months identify projects for scope and dated availability review. Training approval remains false. Preserve projects with unresolved outcomes when measuring follow-up coverage.

Against the rebuilt, hash-matched April–August history, all 24 codes match. Thirteen have at least one report month before the reported completion month. Nineteen also appear in an ongoing table in or after the reported completion month. These categories overlap. None of the 24 records establishes a training-ready decision on its own.
