# Privacy: Fennex AI Warning

## Stage 1 (labels only, the default)

- The check runs entirely in the visitor's browser. It reads the start and end of each picture or video (at most
  2 MB from each end) **from the website that hosts it**, looks for AI labels, and shows or covers the file.
- **Nothing is sent to us or to anyone else.** No cookies, no tracking, no analytics, no account.
- Under the GDPR there is no personal data processing by this script beyond what the browser already does to display
  the page.

## Stage 2 (detector server, beta, only when the site owner turns it on)

- For each video that carries no label, the visitor's browser sends **the file's web address (URL)** to the
  detector server named by the site owner. Pictures are never sent.
- The server **downloads that file** from its website, analyses it and **deletes it** right after. The result is kept
  in memory, by the file's address for up to one hour and by a fingerprint of the file, so the same file is not
  analysed twice; memory is cleared when the server restarts.
- The visitor's **IP address** reaches the server, as with any web request. It is used only to limit how many checks
  one address can ask for per minute, is held in memory for at most one minute, and is **not written to the log**.
  The log records only time, request type and result code.
- Because the browser sends media addresses to another server, **the site owner must say so in their privacy policy**.
  The WordPress plugin adds suggested text under Settings > Privacy, and it uses the server only after the owner ticks
  a consent box.
- Whoever runs the server is responsible for it. If you use a server run by someone else, their terms apply.

Questions: https://github.com/ptr6kmk4cf-ui/fennex/issues
