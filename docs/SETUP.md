# Set up Lookout

You don't need to code. You'll make a few accounts, copy a few keys, and paste them in one place. Set aside about an hour.

**How it goes:** collect your keys (steps 1 to 3), press one button (step 4), tell it who you are (step 5). Steps 6 to 8 make it better, and you can do them later.

**A place for your keys.** Open a new note in your password manager. You'll collect five things in it. Keys are like passwords, so don't email them or put them in Slack.

| # | Name | From |
| --- | --- | --- |
| 1 | `ANTHROPIC_API_KEY` | Step 1 |
| 2 | `RESEND_API_KEY` | Step 2 |
| 3 | `FROM_EMAIL` | Step 2 |
| 4 | `SETUP_PASSWORD` | Step 3, you make it up |
| 5 | `CRON_SECRET` | Step 3, you make it up |

---

## Step 1. Get your AI key

This does the reading and the writing.

1. Go to [platform.claude.com](https://platform.claude.com) and sign up. This is separate from a regular Claude subscription.
2. Add a payment method and some credit.
3. **Set a monthly spend limit** while you're there. It's your safety net.
4. Open **API keys**, make one called `lookout`, and copy it. You only see it once. That's `ANTHROPIC_API_KEY`.

## Step 2. Set up email

This sends you the Monday note.

1. Go to [resend.com](https://resend.com) and sign up with your work email.
2. Open **Domains**, press **Add domain**, and type your company's domain. A subdomain like `updates.yourcompany.com` keeps it apart from your regular email.
3. Resend shows a few records to add. Add them wherever your domain lives. If that's someone else's job, send them the page.
4. When it says **Verified**, open **API keys** and make one with **Full access**. That's `RESEND_API_KEY`.
5. `FROM_EMAIL` is the name and address your notes come from, like `Lookout <lookout@updates.yourcompany.com>`.

> **Just trying it out?** Skip the domain and use `Lookout <onboarding@resend.dev>`. It only delivers to the email you signed up to Resend with, so it works for one person.

## Step 3. Make up two passwords

Use your password manager's generator for both.

- `SETUP_PASSWORD` opens your setup page. At least 12 characters.
- `CRON_SECRET` keeps strangers from starting your daily run. At least 24 characters, letters and numbers only.

## Step 4. Press the button

1. Go to [github.com](https://github.com) and sign up if you need to. Your copy of Lookout goes there.
2. Go to [vercel.com](https://vercel.com) and sign up with **Continue with GitHub**.
3. Press this:

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fjoshuabraungit%2Flookout&project-name=lookout&repository-name=lookout&env=ANTHROPIC_API_KEY,RESEND_API_KEY,FROM_EMAIL,SETUP_PASSWORD,CRON_SECRET&envDescription=Steps%201%20to%203%20of%20the%20setup%20guide%20show%20where%20each%20one%20comes%20from&envLink=https%3A%2F%2Fgithub.com%2Fjoshuabraungit%2Flookout%2Fblob%2Fmain%2Fdocs%2FSETUP.md&stores=%5B%7B%22type%22%3A%22integration%22,%22integrationSlug%22%3A%22supabase%22,%22productSlug%22%3A%22supabase%22,%22protocol%22%3A%22storage%22%7D%5D)

4. Leave the repository **private**.
5. Vercel offers to add **Supabase**. That's the database where your accounts live, and only you can see it. Say yes, pick the region closest to you, and choose a plan. The free one is enough to start.
6. Paste your five things into the boxes and press **Deploy**.
7. When it's done, press **Continue to Dashboard**, then **Visit**. That's your setup page. Bookmark it.

The first time you sign in, Lookout builds its own tables. That takes a few seconds.

> **Didn't get the Supabase step?** Open your project in Vercel, go to **Storage**, add Supabase there and connect it to this project. Then open **Deployments**, press the three dots on the top one, and press **Redeploy**.
>
> **Already have a Supabase project you'd like to use?** See [Set up the database by hand](#set-up-the-database-by-hand).

> **Which Vercel plan?** Lookout runs within the free plan's limits. Vercel's rules say the free plan is for personal, non-commercial use, so for work you'll want their paid plan.

## Step 5. Tell it who you are

<img src="images/setup-page.png" width="300" alt="The Lookout setup page, with sections for pasting your website and fixing the guess">

Sign in with your `SETUP_PASSWORD`, then go down the page:

1. **Paste your website.** Give it a few minutes to read.
2. **Fix the guess.** Open "Who it thinks you sell to." If something's off, tell it in plain words: "We don't sell to companies under 50 people." There's also a list of starter playbooks further down.
3. **Upload accounts,** if you have some you'd like watched. A CSV with a `company` column and a `domain` column. In most CRMs that's one export.
4. **Add who gets the Monday note.** Press **Send a test** and check that it shows up.

**You're set.** Lookout checks every day, and your first note shows up next Monday at 7 a.m. your time.

Want to see it now? Press **Look for signs now**, give it up to an hour, then press **Send me what you've got**.

---

## Step 6. Turn on replies

So you can answer the Monday note with "not a fit" or "stop showing me banks."

1. In Resend, open **Emails**, then the **Receiving** tab. Press the three dots and pick **Receiving address**. You'll see something like `anything@cool-hedgehog.resend.app`. The part after the @ is `REPLY_DOMAIN`.
2. Open **Webhooks** and press **Add webhook**. For the address, use the one on your setup page under **Plug it into other things**. It ends in `/api/inbound`.
3. Pick two events: `email.received` and `email.delivered`. Save it.
4. Copy its **signing secret** (it starts with `whsec_`). That's `RESEND_WEBHOOK_SECRET`.
5. Add both to Vercel ([how](#adding-a-key-later)).

Lookout only listens to people on your list, and it always writes back to say what it saved.

## Step 7. Plug in your people data

So the note comes with names and contact details. Without this, you get the role to reach and what to look for on their profile. Pick one.

**Apollo**

1. In Apollo, open **Settings**, then **Integrations**, then **API**, and make a key. Give it access to **people search** and **people enrichment**, or make it a master key.
2. Add it to Vercel as `APOLLO_API_KEY`.

It looks up at most two people per account, using your Apollo credits. You'll get an email when Apollo has one. The phone number is usually the company's main line, because Apollo delivers mobile numbers a different way.

**Any other provider with an MCP connector**

Add three things to Vercel:

- `PEOPLE_MCP_URL`: the connector's address
- `PEOPLE_MCP_TOKEN`: its token, if it needs one
- `PEOPLE_MCP_TOOLS`: the names of its *lookup* tools, separated by commas

That last one matters. Some connectors can also send emails or change records. Lookout can only touch the tools you name, so only name ones that look things up.

## Step 8. Send it where you already work

All optional. Add any of these to Vercel.

| For | Add | Where it comes from |
| --- | --- | --- |
| Slack | `SLACK_WEBHOOK_URL` | Make a Slack app with an incoming webhook for one channel |
| HubSpot | `HUBSPOT_TOKEN` | A private app with read and write access to companies, and to notes |
| Salesforce | `SALESFORCE_URL`, `SALESFORCE_CLIENT_ID`, `SALESFORCE_CLIENT_SECRET` | Ask your admin for an app that uses the "client credentials" flow |
| Anything else | `WEBHOOK_URL` | Where you'd like the picks posted |

HubSpot gets a note on the company, and Salesforce gets a task on the account. If your CRM doesn't have that company, Lookout leaves it alone. To have it add them, set `CRM_CREATE_COMPANIES` to `true`.

**Ask it from Claude.** In Claude's settings, add a custom connector and paste the private address from your setup page. Then ask, "Who should I contact today?" Anyone with that address can see your picks, so treat it like a password.

---

## Adding a key later

1. In Vercel, open your project, then **Settings**, then **Environment Variables**.
2. Add the name and the value. Press **Save**.
3. Open **Deployments**, press the three dots on the top one, and press **Redeploy**. New keys only count after a redeploy.

Your setup page shows a green dot next to everything that's plugged in.

## Getting updates

Your copy is yours, so it doesn't change on its own. When there's a new version, a note shows up at the top of your setup page.

1. Open your `lookout` repository on GitHub. It's the one in your account.
2. Open the **Actions** tab and pick **Get the newest Lookout** on the left.
3. Press **Run workflow**, then the green **Run workflow** button.

It takes a couple of minutes, and Vercel puts the new version live. Anything you've changed, like your email rules or a playbook, stays the way you left it. Your accounts, rules and past notes aren't touched.

> **Don't see "Get the newest Lookout"?** In your repository, press **Add file**, then **Create new file**. Name it `.github/workflows/update.yml`, paste in [this file](../.github/workflows/update.yml), and press **Commit changes**. If GitHub asks you to turn Actions on first, say yes.

## Set up the database by hand

Only for people who'd rather use a Supabase project they already have.

1. In Supabase, open **SQL Editor**. Paste in all of [this file](../supabase/schema.sql) and press **Run**. It's safe to run twice.
2. Open **Project Settings**, then **API Keys**. Copy the **secret key** (it starts with `sb_secret_`). The *publishable* one won't work.
3. Press **Connect** at the top and copy your **Project URL**.
4. In Vercel, add them as `SUPABASE_SECRET_KEY` and `SUPABASE_URL` ([how](#adding-a-key-later)).

After an update, run that file again. Or add your database's session connection string as `POSTGRES_URL_NON_POOLING`, and Lookout does it for you.

## What it costs

Lookout is free. You pay for what it runs on: the AI, hosting, and your data provider if you use one.

The AI is the part that moves. It depends on how many accounts you watch. These keep it in check:

- The **monthly spend limit** you set in step 1.
- `MAX_SEARCHES_PER_DAY`, which starts at 200. Web searches are $10 per 1,000 as of December 2026, so that's about $2 a day at the very most, plus what the AI charges to read and write.
- `ACCOUNTS_PER_DAY`, which starts at 40.

Watch the first week in your Claude account, then set the dials.

## The dials

Add any of these in Vercel to change them.

| Name | Starts at | What it does |
| --- | --- | --- |
| `ACCOUNTS_PER_DAY` | 40 | How many accounts get checked each day, longest wait first. With 200 accounts, each one gets a look about every five days. Raise it to look more often |
| `ACCOUNT_CAP` | 300 | Most accounts each rep can upload |
| `MAX_SEARCHES_PER_DAY` | 200 | Stops for the day when it gets here |
| `ALERT_SCORE` | 9 | The bar for a same-day alert. It always takes two different kinds of signal. Higher means fewer |
| `SEND_HOUR` | 7 | When the Monday note arrives, in each rep's own time zone |
| `MODEL` | `claude-sonnet-5-6` | Which Claude model does the work |

## If something's off

| What you see | Try this |
| --- | --- |
| The setup page says something's missing | Check the spelling of that name in Vercel, then redeploy |
| "Claude didn't accept the key" | Copy the key again, with no spaces, then redeploy. Check that there's credit in the account |
| "Database:" and then an error | In Vercel, check that Supabase is connected to this project under **Storage**, then redeploy. If you set it up by hand, check that you used the *secret* key |
| The test email never shows up | Look in spam. Check that your domain says Verified in Resend and matches `FROM_EMAIL` |
| Replies don't do anything | Reply from the same address you're signed up with. Check that the Resend key has Full access |
| The note says "No signs this week" | Nothing fresh cleared the bar. If it happens a lot, turn up a few signals on the setup page or upload some accounts |
| The site can't read itself, or nothing ever runs | In Vercel, open **Settings**, then **Deployment Protection**, and check that your main address isn't behind a login |

Still stuck? [Open an issue](https://github.com/joshuabraungit/lookout/issues/new/choose) and say which step you're on. Leave out your keys.
