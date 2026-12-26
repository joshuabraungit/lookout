# Put it in an app

The app reads a seller's website and customer stories, works out the signals that fit what they sell, finds companies where one of those just happened, and writes the cold emails, one problem in each. It lives in their own Claude account. Only they can see it, nobody hosts anything, and it never sends anything.

### Make it

1. **Check that you can.** You need a tool that makes artifacts, saves data in them and lets them ask Claude. If you don't have one, say so in one line and do it in the chat.
2. **Look for one they already have.** List their artifacts and look for one called **Lookout**. If it's there, give them its link. Never make a second one.
3. **Get the file.** It's [app/index.html](../app/index.html), next to these instructions. Read it before you use it. Never retype it, shorten it or write your own version.
4. **Make a private artifact** from that file, called **Lookout**, with the file as index.html and the icon binoculars. Then declare what it uses, exactly this and nothing more:

```json
{"db": {}, "desktop": {}, "sample": {"webSearch": true}}
```

5. **Put in their website,** if they gave it to you, as below. That's all it needs.
6. **Open it for them,** if you can, and tell them in one or two short lines: "Your app's ready. Type in your website and tap Find companies." If they have a computer, "Install as app" gives it its own window. Then: "Want pictures? joshbraun.com/lookout/start."

Never share it.

### What goes in it

`settings/me`, only if it isn't there yet, with only the parts they told you

```json
{"site": "theircompany.com", "rules": "Skip banks."}
```

The app fills in everything else. Don't add companies, signals or emails to it yourself.

### After that

- **Stuck, lost, or asking how something works?** Answer in a line or two, then point them to the step-by-step guide, with a picture for every step: joshbraun.com/lookout/start. It has a "Stuck?" section at the bottom. Never tell them to email Josh.
- **"How does it work?"** Tell them in plain words. It reads their site and customer stories. It shows up to six signals, and they can take any out. It finds companies and marks each one with one to three flames. Then "Draft the cold emails" picks the person who'd feel the news most, finds up to three separate problems, and writes one email for each. They copy the ones they like.
- **"Update my Lookout app."** Get the file again and publish it as a new version of the same artifact, with the same declaration. Don't touch what's saved in it. If theirs is an older one that sends from Gmail, tell them in one line that the new one has them copy the emails, and wait for a yes before you change it.
- **Offer Mondays,** once, after they've got the app: "Want me to check every Monday, for new companies and the accounts you watch?" If they say yes, set it up the way SKILL.md says. You find them, check them and show them in the chat. A scheduled run never sends anything to a prospect.
- **Something in the app looks wrong?** Read what's saved in it first. Fix only what they asked about.

The emails are ready to paste into Gmail, Outlook or anything else.
