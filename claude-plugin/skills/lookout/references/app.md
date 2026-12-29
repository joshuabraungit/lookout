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
6. **Open it for them,** if you can, and tell them in one or two short lines: "Your app's ready. Type in your website and tap Find who to email." If they have a computer, "Install as app" gives it its own window. Then: "Want pictures? joshbraun.com/lookout/start."

Never share it.

### What goes in it

`settings/me`, only if it isn't there yet, with only the parts they told you

```json
{"site": "theircompany.com", "rules": "Skip banks."}
```

The app fills in everything else. Don't add companies, signals or emails to it yourself.

### After that

- **Stuck, lost, or asking how something works?** Answer in a line or two, then point them to the step-by-step guide, with a picture for every step: joshbraun.com/lookout/start. It has a "Stuck?" section at the bottom. Never tell them to email Josh.
- **"How does it work?"** Tell them in plain words. It reads their site and customer stories. It picks up to six signals and starts looking right away. They can take any out later, under "What I look for." It finds companies and marks each one with one to three flames. For each one it picks the person who'd feel the news most, finds up to three separate problems, and writes one email for each. The strongest company gets its emails without a tap. The others have a "Draft the cold emails" button. They copy the ones they like.
- **"Where do the quotes come from?"** Before it writes, the app looks at software reviews, podcasts, interviews and forums for people in that job saying what's hard, leaders first. It goes back to each page and checks the exact words, and drops any it can't find. When they fit, it borrows a few of the words for the line that says what the news typically means. There are no quotation marks, and the email doesn't say anybody said it. "Real words in this email" shows the seller the whole quote, who said it and the link. It leaves out anything that's somebody's own joke or slogan. People nod when they read words they might've said themselves. If it finds nothing good, it says so and never makes one up. They can paste in what they've heard under "What I look for." It helps pick the problems, and those words stay out of the emails.
- **"Update my Lookout app."** Get the file again and publish it as a new version of the same artifact, with the same declaration. Don't touch what's saved in it. If theirs is an older one that sends from Gmail, tell them in one line that the new one has them copy the emails, and wait for a yes before you change it.
- **Offer Mondays,** once, after they've got the app: "Want me to check every Monday, for new companies and the accounts you watch?" If they say yes, set it up the way SKILL.md says. You find them, check them and show them in the chat. A scheduled run never sends anything to a prospect.
- **Something in the app looks wrong?** Read what's saved in it first. Fix only what they asked about.

The emails are ready to paste into Gmail, Outlook or anything else.
