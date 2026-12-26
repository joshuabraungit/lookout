# Lookout

**Know who to reach out to this week, and why.**

Lookout finds companies that might be in the market for what you sell. It looks for signals: a new leader, a merger, a team hiring fast. Something just changed, and it gives you a real reason to reach out. Then it finds the right people and writes the emails. You read each one and tap send.

It's free and open source, for good. No trial and no paid version. You run it in your own accounts, and there's no Lookout server in the middle. Made by [Josh Braun](https://joshbraun.com).

## Add it to Claude (just you, a few minutes)

No keys, no hosting. It runs in your own Claude account.

1. Open [Plugins](https://claude.ai/plugins) in Claude. (If yours says Customize, click that, then Plugins.) Click **Add**, then **Add marketplace**.
2. Paste `joshuabraungit/lookout`. Then open **Lookout** in the list and add it.
3. Start a new chat and say, "Lookout, my website is yourcompany.com."

That's it. Claude makes a private app in your own account. Open it, tap **Find companies**, and you get the company, why now, who to reach and the emails. Nothing goes out until you say so.

**New to this?** The [step-by-step tutorial](https://joshbraun.com/lookout/start/) has a picture for every step.

**Got Apollo, ZoomInfo, Clay or Lusha?** [Connect it](https://joshbraun.com/lookout/start/#data) before you run it. Lookout finds the companies and the people. Your data provider helps it find the right person and adds their work email. It asks before it uses your credits. No data provider? Skip it. Everything else works the same.

The emails work with Gmail, Outlook or anything else, and you don't have to connect anything. The Monday run needs a paid Claude plan, and uses some of it.

**Can't add plugins?** Copy [this file](claude-skill/lookout/SKILL.md) into a Claude chat with web search on, and add your website. You get the accounts and the emails, ready to copy.

## The app

- **It opens on today's emails,** one at a time. Send it, change it or skip it.
- **You start in practice mode.** Every email goes to you until you turn on real sending.
- **You okay every email.** Nothing goes out until you tap send.
- **It checks its facts twice.** The second look runs while you read, and it tells you what it couldn't confirm.
- **It finds their email.** Got Lusha connected? Tap once. With Apollo, ZoomInfo or Clay, say "Find the emails for my app" in the chat. No data provider? Type it in.
- **It looks for a reply first.** If they wrote back, the rest of their emails stop.
- **On a computer,** "Install as app" gives it its own window.

Sending works with Gmail for now. On Outlook or anything else, copy and paste. It uses your own Claude plan. To get the newest version later, say, "Update my Lookout app." Your companies stay.

**Rather do it in the chat?** Say, "Lookout, do it in the chat." You get the same thing in one long reply, ready to copy.

## Send from the chat (optional)

Copy and paste works with any email. If you'd like to skip it, connect yours and okay each email in Claude.

1. In [Plugins](https://claude.ai/plugins), connect **Gmail**, or **Microsoft 365** for Outlook. On a company account, IT may need to turn on sending for Outlook.
2. In the chat with your emails, say, "Send these from my email."
3. Lookout shows you the whole email and asks, "Send it, change it, or skip it?"

- **One yes, one email.** Change it, and it shows you the new one and asks again. There's no setting to skip the yes.
- **It looks for a reply first.** If they wrote back, the rest of their emails stop.
- **Say "what's due?"** to see the next ones. On a paid Claude plan, it can show you each weekday morning.
- **It needs a work email.** Your data provider can find it, or you can type it in. It never guesses.

The [tutorial](https://joshbraun.com/lookout/start/#send) has pictures. The rules it follows are in [sending.md](claude-plugin/skills/lookout/references/sending.md).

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
5. **Writes three or four emails**, each with its own problem, sent to the person who lives with it. They're modeled on a [swipe file of 15 emails](rules/email-rules.md) that works, and a second reader checks each one before you see it.
6. **Learns.** Reply "not a fit" or "stop showing me banks" and it remembers.

It also posts to Slack, HubSpot, Salesforce or any webhook, has a small API, and plugs into Claude so you can ask, "Who should I contact today?"

## What it never does

- Email a prospect on its own. In Claude, you okay each email first. The team version has no way to email a prospect at all. It only writes to people on your own team.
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

- **Stuck, or have an idea?** [Open an issue](https://github.com/joshuabraungit/lookout/issues/new/choose). Leave out your keys.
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
