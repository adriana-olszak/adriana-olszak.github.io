# Newsletter

Emails are React Email templates in `emails/` (NewPost, Digest, shared `components/`). Colours and fonts come from
`src/styles/brand.json` (light values only) via `emails/theme.ts`. Light only, 600px max width, no tracking pixels.
Fixtures in `emails/fixtures.ts` are placeholder content only.

## Preview
`npm run email:dev` opens the React Email preview server on http://localhost:3030 with the placeholder fixtures.

## Produce an issue (after the post is deployed)
1. Build or deploy so `feed.json` contains the post (drafts are not in the feed): `npm run build` writes `dist/feed.json`.
2. `npm run newsletter -- <post-id> --issue 3 --note "A line or two in your own words"`
   - `--note` is optional plain text that you write; it is never generated. `--feed <path>` overrides `dist/feed.json`.
   - If the post is missing from the feed the command exits non-zero with a message (usually still a draft).
3. It writes `emails/out/<post-id>.html` and `.txt` (git-ignored) and prints the suggested subject (the post title).

## Paste into Buttondown
- HTML mode: switch the email to HTML, paste the whole `.html` file. `{{ unsubscribe_url }}` is Buttondown's variable and is filled in on send.
- Markdown mode: use the `.txt` as the body instead (same content, full URLs), and rely on Buttondown's own footer.
- Buttondown is not set up yet (`newsletter.buttondown` in `src/site.config.ts` is empty); other services need their own unsubscribe variable in place of the placeholder.

## Checklist
- [ ] Subject set (default: post title)
- [ ] Preview text set (the template's hidden preview is the post summary)
- [ ] Read it with images off: title, summary and button still work; image has alt text
- [ ] Personal note is yours, or removed
- [ ] Unsubscribe link and RSS link present
- [ ] Test send to yourself; check on phone and in one webmail client
