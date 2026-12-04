<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Build patient Excel exports in a browser-safe, testable module with SheetJS and its bundled ZIP utility; keep download activation separate from preparation to support mobile browsers and preserve worksheet formatting.
- Fetch export-only patient relations and exams in bounded ID groups with stable paginated reads; this avoids request URL limits and silent truncation without changing the dashboard or import flows.
