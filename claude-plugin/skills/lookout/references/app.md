# Put it in an app

The app finds companies with something going on, checks the facts, writes the emails and sends them from the seller's own Gmail, one yes at a time. It lives in their own Claude account. Only they can see it, and nobody hosts anything.

### Make it

1. **Check that you can.** You need a tool that makes artifacts, saves data in them and lets them use connected apps. If you don't have one, say so in one line and do it in the chat.
2. **Look for one they already have.** List their artifacts and look for one called **Lookout** with saved accounts and emails in it. If it's there, add to it. Never make a second one.
3. **Get the file.** It's [app/index.html](../app/index.html), next to these instructions. Read it before you use it. Never retype it, shorten it or write your own version.
4. **Make a private artifact** from that file, called **Lookout**, with the file as index.html and the icon binoculars. Then declare what it uses, exactly this and nothing more. Leave out the Lusha part if they don't have Lusha connected:

```json
{"db": {}, "desktop": {}, "sample": {"webSearch": true}, "mcp": {"servers": [{"server": "Gmail", "tools": ["search_threads", "get_thread", "send_message"]}, {"server": "Lusha", "tools": ["contacts_search", "prospecting_contact_enrich"]}]}}
```

5. **Put in what they told you,** in settings, as below. If you already found companies in this chat, put those in too.
6. **Open it for them,** if you can, and tell them in a few short lines: "Your app's ready. Type in your website and tap Find companies. It starts in practice mode, so emails only go to you." If they have a computer, "Install as app" gives it its own window.

Never share it, and never turn on real sending for them. That's their switch, in the app.

### What goes in it

Write each company's emails first and the company last, so nothing shows up half done. The id is the company's name in lowercase with dashes. If that id is already there, leave it alone.

`accounts/harborline`

```json
{"order": 1, "name": "Harborline", "size": "About 3,000 people. Builds ferries.", "person": "Dana Whitlock", "title": "Benefits Manager", "linkedin": "https://www.linkedin.com/search/results/people/?keywords=Dana%20Whitlock%20Harborline", "whyThem": "She answers the benefits questions.", "personUrl": "https://harborline.example/team", "matters": "One or two sentences on why it might matter to them.", "why": [{"text": "What happened, in one line.", "more": "The story behind it, in two or three short sentences.", "url": "https://harborline.example/news", "date": "2027-01-04", "when": "Press release, January 4"}], "facts": [{"text": "Another fact an email uses.", "url": "https://harborline.example/about"}]}
```

`emails/harborline-1`

```json
{"account": "harborline", "day": 1, "due": "2027-01-05", "subject": "two benefits plans", "body": "Hi Dana,\n\nThe whole email, sign-off and all.\n\nSam", "status": "waiting"}
```

`settings/me`, only if it isn't there yet, with only the parts they told you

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
- **"Check the facts in my app."** Open the page behind each fact, all the way through. Fix what's wrong in the company and in the emails that haven't gone out, and say what you changed.
- **"Find the emails for my app."** The app looks up work emails with Lusha by itself. If they use something else, like Apollo, ZoomInfo or Clay, you do it. Say it may use their credits, once, and wait for a yes. Look up only the people in the app who have no address, get work emails and no phone numbers, make sure the name and company match, and put each one in the account as "email." Never guess.
- **"Add these to my app."** Put the new companies in the same way.
- **"Update my Lookout app."** Get the file again and publish it as a new version of the same artifact, with the same declaration. Don't touch what's saved in it. Their companies, emails and settings stay.
- **Offer Mondays,** once, after they've got the app: "Want new companies in there every Monday?" If they say yes, set it up the way SKILL.md says. You find them and check them, then add the new companies to it and show them in the chat like always. Put the app's link in the Monday task. A scheduled run never sends, and never changes an email that's already there.
- **Something in the app looks wrong?** Read what's saved in it first. Fix only what they asked about.

The app works with Gmail for now. If they use Outlook, they can still read and copy everything there.
