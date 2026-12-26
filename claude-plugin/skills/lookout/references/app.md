# Put it in an app

This is optional. The app has their companies, the emails and a send button, in their own Claude account. Only they can see it, and nobody hosts anything.

**When to offer it:** once, right after the first list, in one line: "Want these in an app? You read each email, tap send, and get ten seconds to change your mind." Don't also offer to send from the chat. If they said no, don't bring it up again. If they ask for it, go ahead.

### Make it

1. **Check that you can.** You need a tool that makes artifacts, saves data in them and lets them use connected apps. If you don't have one, say so in one line and offer the emails to copy.
2. **Look for one they already have.** List their artifacts and look for one called **Lookout** with saved accounts and emails in it. If it's there, add to it. Never make a second one.
3. **Get the file.** It's [app/index.html](../app/index.html), next to these instructions. Read it before you use it. Never retype it, shorten it or write your own version.
4. **Make a private artifact** from that file, called **Lookout**, with the file as index.html and the icon binoculars. Then declare what it uses, exactly this and nothing more:

```json
{"db": {}, "desktop": {}, "sample": {"webSearch": true}, "mcp": {"servers": [{"server": "Gmail", "tools": ["search_threads", "get_thread", "send_message"]}]}}
```

5. **Put their companies in,** as below.
6. **Tell them,** in a few short lines: it's ready, it starts in practice mode so emails only go to them, and it asks to use their Gmail the first time they send. On a computer, "Install as app" gives it its own window.

Never share it, and never turn on real sending for them. That's their switch, in the app.

### Put companies in

Write each company's emails first and the company last, so nothing shows up half done. The id is the company's name in lowercase with dashes. If that id is already there, leave it alone.

`accounts/harborline`

```json
{"order": 1, "name": "Harborline", "size": "About 3,000 people. Builds ferries.", "person": "Dana Whitlock", "title": "Benefits Manager", "linkedin": "https://www.linkedin.com/search/results/people/?keywords=Dana%20Whitlock%20Harborline", "whyThem": "She answers the benefits questions.", "personUrl": "https://harborline.example/team", "matters": "One or two sentences on why it might matter to them.", "why": [{"text": "What happened, in one line.", "more": "The story behind it, in two or three short sentences.", "url": "https://harborline.example/news", "date": "2027-01-04", "when": "Press release, January 4"}], "facts": [{"text": "Another fact an email uses.", "url": "https://harborline.example/about"}]}
```

`emails/harborline-1`

```json
{"account": "harborline", "day": 1, "due": "2027-01-05", "subject": "two benefits plans", "body": "Hi Dana,\n\nThe whole email, sign-off and all.\n\nSam", "status": "waiting"}
```

`settings/me`, only if it isn't there yet

```json
{"site": "theircompany.com", "name": "Sam", "rules": "Skip banks.", "live": false}
```

- Days are 1, 4, 10 and 17, counted from today. Move a weekend to Monday.
- Each company gets one person. If you wrote to two people there, put in the first person's emails and say so.
- Every fact in an email needs its link in "why" or "facts."
- Add "email" to the account only if they gave you the address or their contact tool did. Never guess one.
- Order starts after the highest one already there.

### After that

- **The app does the sending.** Their tap on "Send it" is the yes to that email. Don't send an email from the chat that's also in the app, or somebody gets it twice.
- **"Add these to my app."** Put the new companies in the same way.
- **"Update my Lookout app."** Get the file again and publish it as a new version of the same artifact, with the same declaration. Don't touch what's saved in it. Their companies, emails and settings stay.
- **On Mondays,** if they have the app, add the new companies to it and show them in the chat like always. Put the app's link in the Monday task. A scheduled run never sends, and never changes an email that's already there.
- **Something in the app looks wrong?** Read what's saved in it first. Fix only what they asked about.

The app works with Gmail for now. If they use Outlook, they can still read and copy everything there.
