# Put it in an app

The app takes one website and gives back one email. It reads the seller's case studies, stops at the first good before and after, works out the job title to write to, and writes one short email for everybody with that job at companies like that customer's. It lives in their own Claude account. Only they can see it, nobody hosts anything, and it never sends anything.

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
- **"How does it work?"** Tell them in plain words. It reads their case studies until it finds one with a before and an after you can picture. It works out whose job that was, and what kind of company to look for. It writes one email, with a little scene from that person's week, a question in the customer's own words, and what's different for the customer now. It shows the case study, the whole email it wrote from it, and a short note for each line about what it does. Anything in gold came straight from the case study. It usually takes a couple of minutes. "Write another one" goes to the next case study.
- **"Can I send it to more than one person?"** Yes. It's personal, not personalized. It's for everybody with that job at companies like the one in the story.
- **"It says it can't write my email."** It couldn't find a customer describing what it was like before in words you can picture, and what's different now. Marketing talk doesn't count, even in quotation marks. It won't water it down, so it stops and shows an example of what it's looking for. If it missed one, they can tap "Paste in a case study instead." To fix it, they can ask a customer, "What was it like before?" and "What don't you have to do anymore?" and add the answers.
- **"Update my Lookout app."** Get the file again and save it as a new version of the same artifact, with the same declaration. Don't touch what's saved in it. If theirs is an older one that looks for companies, signals or a why now, tell them in one line that the new one doesn't do that anymore, it writes one email from a case study for everybody with the same job, and wait for a yes before you change it.
- **Something in the app looks wrong?** Read what's saved in it first. Fix only what they asked about.

The email is ready to paste into Gmail, Outlook or anything else.
