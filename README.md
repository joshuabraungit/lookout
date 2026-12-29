# Lookout

**Know who to reach out to this week, and why.**

Type in your website. Lookout reads it, and your customer stories, and works out the signals that fit what **you** sell. Then it finds companies where one of those just happened, and writes the cold emails, one problem in each. You copy the ones you like.

It's free and open source, for good. No trial and no paid version. You run it in your own accounts, and there's no Lookout server in the middle. Made by [Josh Braun](https://joshbraun.com).

## Add it to Claude (just you, a few minutes)

No keys, no hosting. It runs in your own Claude account.

1. Open [Plugins](https://claude.ai/plugins) in Claude. (If yours says Customize, click that, then Plugins.) Click **Add**, then **Add marketplace**.
2. Paste `joshuabraungit/lookout`. Then open **Lookout** in the list and add it.
3. Start a new chat and say, "Lookout, my website is yourcompany.com."

That's it. Claude makes a private app in your own account. Open it, type in your website and tap **Find who to email**.

**New to this?** The [step-by-step tutorial](https://joshbraun.com/lookout/start/) has a picture for every step.

You don't have to connect anything. The emails paste into Gmail, Outlook or whatever you use. New companies every Monday need a paid Claude plan, and use some of it.

**Can't add plugins?** Copy [this file](claude-skill/lookout/SKILL.md) into a Claude chat with web search on, and add your website. You get the accounts and the emails, ready to copy.

## Just ask, in the chat

Want an email right now? You don't need the app. Say what you sell, then do one of these:

- **Name a company.** "I sell for yourcompany.com. Write to Harborline."
- **Paste a list.** It checks up to 25, tells you which ones have something going on, and writes the email for the best one.
- **Say "surprise me."** It finds three you haven't thought of, and writes the email for the best one.

You get one email at a time, with links to the news and the real words it borrowed. Talk back to it: "shorter," "different joke," "do the next one." If nothing's going on at a company, it says so.

No plugin? Copy [this file](claude-skill/lookout-chat/SKILL.md) into a Claude chat with web search on.

## The app

- **Signals made for what you sell.** It reads your site and customer stories first, then picks up to six things to look for, strongest first. Take out any that don't fit, any time.
- **One to three flames.** Three means start here. It goes by how strong the signal is, how fresh it is, and how well the company fits.
- **One tap, finished emails.** The strongest company comes back with its emails already written. The others are a tap away.
- **Every company says what changed,** in plain words, with a dated link, and who to write to. It checks the news a second time.
- **Real people's words.** Before it writes, it looks for people with the same job saying what's hard about it, and borrows a few of their words. [Here's how](#where-the-words-come-from).
- **One problem per email.** It picks the person who'd feel the news most, finds up to three separate problems on their desk, and writes one email for each. Each one uses a different template from the [swipe file](rules/email-rules.md), and they run about 80 words.
- **Watch your own accounts.** Paste a list or upload a spreadsheet, and see which ones have something going on.
- **On a computer,** "Install as app" gives it its own window.

It never sends anything. It uses your own Claude plan. To get the newest version later, say, "Update my Lookout app."

**Rather do it in the chat?** Say, "Lookout, do it in the chat." You get the companies, the people and the emails in one long reply.

## Where the words come from

This is how the app does it.

**Where it looks.** Software reviews, podcasts and interviews, and forums. It searches the way a frustrated person talks. It skips ads, and companies talking about themselves. People who run the team go first, since they see it happen to everybody.

**How it checks.** It copies the words letter for letter, then goes back to the page and looks for them again. If they're not there, they're out. If none of them fit, it looks once more for that exact problem. If it still can't find good ones, it tells you and writes a plainer email. It never makes one up.

**Why it matters.** Sell something long enough and you start talking like the brochure. People nod when they read words they might've said themselves. It reads like you've been in the room.

**How they're used.** They help it pick the problems, so they shape the signals and the emails. Then a few of the words go right into the line that says what the news typically means. Somebody says, "The odd ones eat up my team's whole week." The email says, "That typically means a lot more invoices, and the odd ones eating up the team's whole week." There are no quotation marks, because nobody writes a friend, "A controller said." You see the whole quote, who said it and the link under "Real words in this email." If a line is somebody's own joke, Lookout leaves it alone. It's theirs. Emails two and three borrow words, too, when it finds some for their problem.

**What the email looks like.** What changed, and what that typically means, in words people with that job use. A picture from everyday life that explains the problem, like getting friends to pay you back for dinner. A customer who's been there. Then one easy question.

**Got your own?** Paste in what you've heard under "What I look for." It helps pick the problems. Those words stay out of the emails, since Lookout can't check who said them.

## Send from the chat (optional)

Copy and paste works with any email. If you'd like to skip it, connect yours and okay each email in Claude.

1. In [Plugins](https://claude.ai/plugins), connect **Gmail**, or **Microsoft 365** for Outlook. On a company account, IT may need to turn on sending for Outlook.
2. In the chat with your emails, say, "Send these from my email."
3. Lookout shows you the whole email and asks, "Send it, change it, or skip it?"

- **One yes, one email.** Change it, and it shows you the new one and asks again. There's no setting to skip the yes.
- **It looks for a reply first.** If they wrote back, the rest of their emails stop.
- **Say "what's due?"** to see the next ones. On a paid Claude plan, it can show you each weekday morning.
- **It needs a work email.** Your data provider can find it, or you can type it in. It never guesses.

The rules it follows are in [sending.md](claude-plugin/skills/lookout/references/sending.md).

## Run it for a team (about an hour)

The team version checks every day, sends same-day alerts, works for several reps, and posts to Slack, HubSpot or Salesforce. It helps to have someone technical around.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fjoshuabraungit%2Flookout&project-name=lookout&repository-name=lookout&env=ANTHROPIC_API_KEY,RESEND_API_KEY,FROM_EMAIL,SETUP_PASSWORD,CRON_SECRET&envDescription=Steps%201%20to%203%20of%20the%20setup%20guide%20show%20where%20each%20one%20comes%20from&envLink=https%3A%2F%2Fgithub.com%2Fjoshuabraungit%2Flookout%2Fblob%2Fmain%2Fdocs%2FSETUP.md&stores=%5B%7B%22type%22%3A%22integration%22,%22integrationSlug%22%3A%22supabase%22,%22productSlug%22%3A%22supabase%22,%22protocol%22%3A%22storage%22%7D%5D)

**Start with the [setup guide](docs/SETUP.md).** Get your keys first (steps 1 to 3), then press the button.

<a href="docs/lookout-one-pager.pdf"><img src="docs/images/one-pager.png" width="560" alt="Lookout setup in six steps: collect your keys, press the button, paste your website, fix the guess, add names, read the note"></a>

## What the team version sends every Monday

5 to 7 accounts. For each one:

- **Why now,** with a dated link to every source
- **Who to reach,** with a LinkedIn link, plus contact details if you've plugged in a data provider
- **Three or four emails,** ready to edit, one for each problem you solve

A thin week gets a short note. It never pads the list. If something big happens midweek, you get a same-day alert.

## What it does

1. **Reads your website** and works out who you sell to, then writes the 30 to 45 signals worth watching for you.
2. **Checks every day:** job posts, news, SEC filings, earnings calls, company websites, and what companies say about new laws, for new accounts and for the ones you upload.
3. **Ranks what it finds.** Fresh beats old. Signals that stack beat one big one. An account you've seen only comes back if something new happened. The math is in [`lib/score.js`](lib/score.js), in plain sight.
4. **Opens every source again** before an account makes your list. No link, no signal.
5. **Writes three or four emails**, each with its own problem, sent to the person who lives with it. They're modeled on a [swipe file of 17 emails](rules/email-rules.md) that works, and a second reader checks each one before you see it.
6. **Learns.** Reply "not a fit" or "stop showing me banks" and it remembers.

It also posts to Slack, HubSpot, Salesforce or any webhook, has a small API, and plugs into Claude so you can ask, "Who should I contact today?"

## What it never does

- Email a prospect on its own. The app has no way to send. In the chat, you okay each email first. The team version has no way to email a prospect at all. It only writes to people on your own team.
- Scrape LinkedIn. It gives you a link, and you do the looking.
- Make up a trigger, a number or a name.
- Show your accounts to anyone else. There's no shared server.

## Make it yours

| To change | Edit |
| --- | --- |
| Who it looks for and which signals matter | Tell it, on your setup page or by reply |
| How the emails sound | [`rules/email-rules.md`](rules/email-rules.md) |
| Starting rules for a kind of business | [`playbooks/`](playbooks), and send good ones back |
| The dials (accounts a day, alert bar, send time) | [The dials](docs/SETUP.md#the-dials) |

## Help and updates

- **Stuck?** The [step-by-step guide](https://joshbraun.com/lookout/start/) has a picture for every step, and a "Stuck?" section at the bottom.
- **New version?** Your setup page tells you when there is one. [How to get it](docs/SETUP.md#getting-updates).
- **Want to pitch in?** [Here's how](CONTRIBUTING.md).

This is a new project. If something in the setup doesn't match what you see, please say so.

## For developers

Plain JavaScript on Vercel Functions, Supabase for the database, Resend for email, the Claude API for reading and writing. No build step.

```bash
npm install
npm test
cp .env.example .env    # fill it in
node --env-file=.env scripts/dev.js
```

`api/` is what the outside world can call. `lib/jobs.js` is the to-do list everything runs through. `supabase/schema.sql` is the database.

## License

[MIT](LICENSE)
