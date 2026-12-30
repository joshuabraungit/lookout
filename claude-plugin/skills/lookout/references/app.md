# Put it in an app

The app takes one website and gives back one email. It reads the seller's case studies, finds a company in the same spot one of their customers was in, finds a why now, picks the job title to write to, and writes one short email in a customer's own words. It lives in their own Claude account. Only they can see it, nobody hosts anything, and it never sends anything.

### Make it

1. **Check that you can.** You need a tool that makes artifacts, saves data in them and lets them ask Claude. If you don't have one, say so in one line and do it in the chat.
2. **Look for one they already have.** List their artifacts and look for one called **Lookout**. If it's there, give them its link. Never make a second one.
3. **Get the file.** It's [app/index.html](../app/index.html), next to these instructions. Read it before you use it. Never retype it, shorten it or write your own version.
4. **Make a private artifact** from that file, called **Lookout**, with the file as index.html and the icon binoculars. Then declare what it uses, exactly this and nothing more:

```json
{"db": {}, "desktop": {}, "sample": {"webSearch": true}}
```

5. **Put in their website,** if they gave it to you. Save this as `settings/now`, and nothing else:

```json
{"site": "theircompany.com"}
```

6. **Open it for them,** if you can, and tell them in one or two short lines: "Your app's ready. Tap Write my email." If they have a computer, "Install as app" gives it its own window. Then: "Want pictures? joshbraun.com/lookout/start."

Never share it. Don't add companies or emails to it yourself.

### After that

- **Stuck, lost, or asking how something works?** Answer in a line or two. If they want pictures, joshbraun.com/lookout/start has them, with a "Stuck?" section at the bottom. Never tell them to email Josh.
- **"How does it work?"** Tell them in plain words. It reads their case studies and picks one where a customer says what was hard and what's better now. It finds a company that looks like that customer, where something just happened. It gives them the company, the job title, why now, why it might be a problem, how it connects to what they sell, what somebody might worry about, one email, and "Behind the curtain," which shows where each line came from and what it's there to do. It takes a few minutes. Tap the button again and it starts from the next case study.
- **"It says it can't write my email."** It couldn't find a case study where a customer says what was hard and what's better now, in their own words. It won't water it down, so it stops, and says which stories it read and which half is missing. If it missed one, they can paste the link to that story, or to the page that lists them, right in the box. To fix it, they can ask a customer, "What was it like before?" and "What don't you have to do anymore?" and add the answers.
- **"Update my Lookout app."** Get the file again and save it as a new version of the same artifact, with the same declaration. Don't touch what's saved in it. If theirs is an older one with a list of companies, signals or accounts, tell them in one line that the new one is simpler, one website in and one email out, and wait for a yes before you change it.
- **Something in the app looks wrong?** Read what's saved in it first. Fix only what they asked about.

The email is ready to paste into Gmail, Outlook or anything else.
