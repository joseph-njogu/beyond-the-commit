# Publish Beyond the Commit

## Verification

- Source version: 3.0.0; 10 canonical engineering milestones.
- Local Node build: passed.
- Automated tests: 22 passed, 0 failed (mocked external providers).
- Public-content review: no obvious private organization names, internal hostnames, account IDs, private emails, credentials, or raw operational logs in the portable source. Review the curated descriptions against your employer/client publication policies before pushing.
- No live Gemini or Snowflake connection or finalized Solana anchor has been verified.
- No public GitHub repository or Pages deployment has been verified yet.

## Public GitHub release

From the extracted `beyond-the-commit` directory, using GitHub CLI:

```sh
gh auth login
git init -b main
git add .
git commit -m "Release Beyond the Commit 2026 archive"
gh repo create joseph-njogu/beyond-the-commit --public --source=. --remote=origin --push
```

If that repository already exists, do not overwrite it. Review the existing history and merge or choose a new repository name instead. Set your Git author identity locally if Git requests it. Decide separately whether to grant an open-source license; public visibility alone is not a license.

In the new repository, choose **Settings → Pages → Build and deployment → Source → GitHub Actions**. Under Actions, select **Deploy GitHub Pages**, then run the workflow for main if the initial push run occurred before Pages was enabled. Wait for a successful deployment. Open the actual Pages URL in a signed-out browser. The expected URL for the proposed repository is https://joseph-njogu.github.io/beyond-the-commit/; do not use it in the submission until verified.

Official instructions: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Demo checklist

1. Test overview, timeline category filter, project detail, and failure archive.
2. Show archive analytics in local mode; distinguish archive entry counts from GitHub contributions.
3. Ask the assistant a question, and note the local fallback accurately.
4. Export a capsule using fictional test text, and download the canonical snapshot and proof.
5. Verify the GitHub analytics unavailable/limited state is honest.
6. Verify the mobile layout on a phone or narrow browser.
7. Capture screenshots of the actual running site or use the verified public Pages URL.

## Submission

Use the draft in DEV_SUBMISSION.md; replace both placeholders with verified public URLs. Submit for the overall challenge. Only claim optional provider functionality after activating and verifying it and checking challenge eligibility. For Google AI and Snowflake, keep credentials server-side and the backend protected. The static public demo does not call those protected server endpoints. Never disclose private infrastructure or proprietary source.
