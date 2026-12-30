# Lookout

**Know who to email this week, and what to say.**

Your website in. One cold email out. Lookout starts with one of your case studies, finds a company in the same spot that customer was in, and writes one short email in that customer's own words. You copy it and send it.

It's free and open source, for good. No trial and no paid version. You run it in your own accounts, and there's no Lookout server in the middle. Made by [Josh Braun](https://joshbraun.com).

## Use it (type, paste, send)

Go to [joshbraun.com/lookout](https://joshbraun.com/lookout/), type in your website and tap **Write my email**. Claude opens. Paste, hit send, and go get a coffee. It can take five minutes or more.

**Using it a lot?** You can [keep it as an app](https://joshbraun.com/lookout/start/) in your own Claude account.

**Rather add it as a plugin?** Open [Plugins](https://claude.ai/plugins), click **Add**, then **Add marketplace**, and paste `joshuabraungit/lookout`. Then say, "Lookout, my website is yourcompany.com."

## What you need

One case study on your website where a customer says two things in their own words: what was hard before, and what's better now. They have to sound like a person talking. "It's user-friendly" doesn't count. "Instead of pinging us for numbers" does.

If it can't find both in the same story, it tells you it can't write the email, and which half is missing. It won't water it down or make anything up. If it missed one, paste the case study right in.

## What it does

1. **Analyzes your case studies.** It lists every customer story on your website and reads them. It picks one where a customer says what was hard and what's better now, then goes back to the page to check the words.
2. **Finds similar companies.** The kind that look like that customer did before they bought.
3. **Finds a why now.** Something that just happened there, with a dated link. They changed how they charge, dropped a vendor, bought a company, or posted a job. If that comes up short, it goes past the headlines: the duties in a job post, a leader on a podcast, what people say in reviews. It skips companies that already use you, already have a tool like yours, or had layoffs.
4. **Writes the email.** One company, one job title, one email, about 80 words.

Above the email, you get notes just for you: why now, why it might be a problem, how it connects to what you sell, and what they might worry about. Under it, **Behind the curtain** goes line by line: where each one came from in the case study, and what it's there to do. Ask for another and it starts from your next case study.

It never sends anything. It uses your own Claude plan. To get the newest version later, say, "Update my Lookout app."

## What the email looks like

> **commission questions**
>
> Hi [first name],
>
> Saw you started charging by usage this month. Somewhere, there's a comp plan called final_v6.
>
> When a rep swears their accelerator didn't kick in, how often is the answer spread all over Google, Slack and Salesforce?
>
> Skyler's in sales ops at Ramp. They found a way for the math to show up before the question, no matter how often the plans change. Now people look it up instead of pinging them for numbers.
>
> Open to hearing how?

It's an example, if you sold for CaptivateIQ. Skyler and the words are real. They're from [their case study](https://www.captivateiq.com/customers/ramp).

- **A joke you can't miss,** right in the first line.
- **Credit for how they do it today,** when there's room, so they don't have to say, "We already have something."
- **One question** they can answer from the gut.
- **The problem in a customer's words.** "It was all over Google, Slack, Salesforce."
- **What's better now, in a customer's words, too.** "Instead of pinging us for numbers." Worked right in, with no quotation marks. The full quotes are in your notes.
- **One insider word.** "Accelerator" sounds like you've been in the room. It comes from a page Lookout read, and your notes say what it means.
- **A mystery.** It never says how they did it. That's why people write back.
- **No cheering.** It says what happened, and that's it.
- **No math.** Facts don't convince people. If there's a number in the case study, it's in your notes.

## Already know who you want to write to?

Do it right in the chat. Say, "Lookout, I sell for yourcompany.com. Write to Harborline." If nothing's going on there, it says so.

No plugin? Copy [this file](claude-skill/lookout-chat/SKILL.md) into a Claude chat with web search on.

## Run it for a team (about an hour)

This is a separate, bigger one. It checks every day, writes a few emails for each account in its own style, sends same-day alerts, works for several reps, and posts to Slack, HubSpot or Salesforce. It helps to have someone technical around.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fjoshuabraungit%2Flookout&project-name=lookout&repository-name=lookout&env=ANTHROPIC_API_KEY,RESEND_API_KEY,FROM_EMAIL,SETUP_PASSWORD,CRON_SECRET&envDescription=Steps%201%20to%203%20of%20the%20setup%20guide%20show%20where%20each%20one%20comes%20from&envLink=https%3A%2F%2Fgithub.com%2Fjoshuabraungit%2Flookout%2Fblob%2Fmain%2Fdocs%2FSETUP.md&stores=%5B%7B%22type%22%3A%22integration%22,%22integrationSlug%22%3A%22supabase%22,%22productSlug%22%3A%22supabase%22,%22protocol%22%3A%22storage%22%7D%5D)

**Start with the [setup guide](docs/SETUP.md).** Get your keys first (steps 1 to 3), then press the button.

<a href="docs/lookout-one-pager.pdf"><img src="docs/images/one-pager.png" width="560" alt="Lookout setup in six steps: collect your keys, press the button, paste your website, fix the guess, add names, read the note"></a>

## What the team version sends every Monday

5 to 7 accounts. For each one:

- **Why now,** with a dated link to every source
- **Who to reach,** with a LinkedIn link, plus contact details if you've plugged in a data provider
- **Three or four emails,** ready to edit, one for each problem you solve

A thin week gets a short note. It never pads the list. If something big happens midweek, you get a same-day alert.

## How the team version works

1. **Reads your website** and works out who you sell to, then writes the 30 to 45 signals worth watching for you.
2. **Checks every day:** job posts, news, SEC filings, earnings calls, company websites, and what companies say about new laws, for new accounts and for the ones you upload.
3. **Ranks what it finds.** Fresh beats old. Signals that stack beat one big one. An account you've seen only comes back if something new happened. The math is in [`lib/score.js`](lib/score.js), in plain sight.
4. **Opens every source again** before an account makes your list. No link, no signal.
5. **Writes three or four emails**, each with its own problem, sent to the person who lives with it. They're modeled on a [swipe file of 17 emails](rules/email-rules.md) that works, and a second reader checks each one before you see it.
6. **Learns.** Reply "not a fit" or "stop showing me banks" and it remembers.

It also posts to Slack, HubSpot, Salesforce or any webhook, has a small API, and plugs into Claude so you can ask, "Who should I contact today?"

## What it never does

- Email a prospect. It has no way to. The team version only writes to people on your own team.
- Scrape LinkedIn. It gives you a link, and you do the looking.
- Make up a trigger, a number or a name.
- Show your accounts to anyone else. There's no shared server.

## Make the team version yours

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
