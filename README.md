# Lookout

**Your customers already wrote your cold email.**

It's in your case studies. Lookout finds a good before and after on your website, and turns it into one short email you can send to everybody with the same job. You copy it and send it.

It's free and open source, for good. No trial and no paid version. You run it in your own accounts, and there's no Lookout server in the middle. Made by [Josh Braun](https://joshbraun.com).

## Use it (type, paste, send)

Go to [joshbraun.com/lookout](https://joshbraun.com/lookout/), type in your website and tap **Write my email**. Claude opens. Paste, hit send, and give it a couple of minutes.

**Using it a lot?** You can [keep it as an app](https://joshbraun.com/lookout/start/) in your own Claude account.

**Rather add it as a plugin?** Open [Plugins](https://claude.ai/plugins), click **Add**, then **Add marketplace**, and paste `joshuabraungit/lookout`. Then say, "Lookout, my website is yourcompany.com."

## Personal, not personalized

Personalized is about one person. Where they went to school. You have to look it up, and you need a new email for everybody.

Personal is about a problem a lot of people share. You don't have to look that up. A customer with the same job already told you. So you write one email, and send it to everybody with that job at companies like that one. Some of them won't have the problem. That's okay. The email says it's a guess.

## What you need

One case study on your website with a before and an after you can picture. "Improved efficiency" is hard to picture. "The spreadsheet went out to column DZ" isn't.

If it can't find one, it tells you and stops. It won't water it down or make anything up. If it missed one, paste the case study right in.

## What it does

1. **Reads your case studies.** As soon as it finds a good one, it stops looking.
2. **Works out who it's for.** The job title, what else it might be called, and who they might report to, and what kind of company to look for.
3. **Writes one email.** There's a little scene, then a question in your customer's own words. The scene and the joke are made up. Everything about the customer comes from the case study.
4. **Shows its work.** You see the case study and the whole email that came from it, with the matching words highlighted in both. Then **Behind the curtain** tells you what each line does.

It never sends anything. It uses your own Claude plan. To get the newest version later, say, "Update my Lookout app."

## What the email looks like

> **october commissions**
>
> [First name], not sure if this is you.
>
> October commissions, one Excel sheet. A rep leans in. "Quick one. What'd I make?" There's never been a quick one.
>
> How often does that end with you all the way out at column DZ?
>
> Tipalti's comp plans were so complicated, they lived in a sheet like that. Now each rep has one page. No trips to DZ.
>
> Open to seeing how they're doing it?

It's an example, if you sold for CaptivateIQ. The scene is made up, except for column DZ. Tipalti is real, from [their case study](https://www.captivateiq.com/customers/tipalti).

- **It doesn't assume.** "Is this me?"
- **It puts them in the room.** And it gets a smile. About the moment, never about them.
- **A customer wrote the question.** Nobody tells them they have a problem. They get to decide.
- **Somebody like them has been there.** "So complicated" takes care of "our plans are too weird," and nobody has to bring it up.
- **It's easy to say no.** When it's fine to say no, people relax.

## Got news about a company?

Say, "Lookout, I've got news about a company," in a Claude chat. It writes a version for that one company. It opens with "We haven't met" and the news, in place of "not sure if this is you." The rest works the same way.

## Rather do it in a chat?

Copy [this file](claude-skill/lookout-chat/SKILL.md) into a Claude chat with web search on, and tell it your website.

## Run it for a team (about an hour)

This is a separate, bigger one, and it works differently. It looks for news. It checks every day, writes a few emails for each account in its own style, sends same-day alerts, works for several reps, and posts to Slack, HubSpot or Salesforce. It helps to have someone technical around.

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
