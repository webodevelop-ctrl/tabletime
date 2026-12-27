# TableTime

The website of Chez Lina, a fictional Paris bistro, with online booking. A guest books a table from a phone, the booking shows up on the team's dashboard without a reload, and a full time slot says "Full".

This is the final project of the course **Claude Code for Developers: The Complete 2027 Course**. It was built with Claude Code from an empty folder, and every lesson, from the setup to the deployment, ends with a Git tag. Start from any of them, or compare them with your own version.

The product is described in [`SPEC.md`](SPEC.md). The rules Claude follows are in [`CLAUDE.md`](CLAUDE.md).

## Start from any lesson

| Tag                  | The project after the lesson                             |
| -------------------- | -------------------------------------------------------- |
| `step-setup`         | Setup: your toolkit and two public add-ons (no code yet) |
| `step-backend`       | Backend: accounts, time slots, bookings                  |
| `step-design`        | The design: the site and the dashboard                   |
| `step-capacity-rule` | The hard rule: a check that Claude runs by itself        |
| `step-live-booking`  | The booking, live                                        |
| `step-e2e-tests`     | Explore, then lock it in with tests                      |
| `step-bug-fix`       | A real bug                                               |
| `step-review`        | Review and harden                                        |
| `step-staging`       | Shipping: image, CI, staging                             |
| `step-online`        | Live on AWS                                              |

The `main` branch goes further: it also has the changes made in the last sections of the course.

To begin a lesson, start from the tag of the lesson before it:

```bash
git clone https://github.com/webodevelop-ctrl/tabletime.git
cd tabletime
git switch -c my-work step-backend
```

Replace `step-backend` with the tag you need. To replay the bug of the lesson "A real bug", use `step-e2e-tests`: the bug is still there.

## Run it on your machine

You need Git, Docker, and Node.js 22.18 or later. The steps below work from `step-backend` on.

**1. Start the database.** The demo user, password and database are all called `tabletime`.

```bash
docker run -d --name tabletime-db -e POSTGRES_USER=tabletime -e POSTGRES_PASSWORD=tabletime -e POSTGRES_DB=tabletime --mount source=tabletime-pgdata,target=/var/lib/postgresql -p 5432:5432 postgres:18
```

**2. Start the test inbox** (from `step-live-booking` on). Every email the site sends shows up at <http://localhost:8025>, and nothing leaves your machine.

```bash
docker run -d --name tabletime-mail -p 8025:8025 -p 1025:1025 axllent/mailpit
```

**3. Write the `.env` file by hand**, at the root of the project. Git ignores it, and Claude isn't allowed to read it.

```ini
DATABASE_URL=postgresql://tabletime:tabletime@localhost:5432/tabletime
SESSION_SECRET=local-demo-secret-change-me-at-least-32-characters
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_FROM=Chez Lina <reservations@example.com>
SITE_URL=http://localhost:3000
```

| Variable                     | What it is                                                       |
| ---------------------------- | ---------------------------------------------------------------- |
| `DATABASE_URL`               | The address of the database                                      |
| `SESSION_SECRET`             | A long random string that signs the team's session cookie        |
| `SMTP_HOST`, `SMTP_PORT`     | Where emails are sent: here, the test inbox                      |
| `SMTP_USER`, `SMTP_PASSWORD` | Only for a real email service: leave them out here               |
| `SMTP_FROM`                  | The sender. Without it, no email leaves: it's written to the log |
| `SITE_URL`                   | The address used in the links of the emails                      |

**4. Install, prepare the database, and start the site.**

```bash
npm ci
npm run migrate
npm run seed
npm run dev
```

The site is at <http://localhost:3000>, and the dashboard at <http://localhost:3000/dashboard>. The demo account is `demo@example.com`, with the password `demo1234`.

`npm run seed` deletes every booking and puts the demo data back. Never run it on real data.

## The commands

| Command                             | What it does                                                                                                                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                       | Starts the site on port 3000                                                                                                                                                                   |
| `npm run test`                      | Runs the unit tests, without a database                                                                                                                                                        |
| `npm run test:e2e`                  | Runs the end-to-end tests, from `step-e2e-tests` on for the guest's journey. They need the database, the test inbox and the demo data. Before the first run: `npx playwright install chromium` |
| `npm run lint`, `npm run typecheck` | Checks the code and the types                                                                                                                                                                  |
| `npm run build`, `npm start`        | Builds the site, then serves it                                                                                                                                                                |
| `npm run migrate`                   | Applies the migrations                                                                                                                                                                         |
| `npm run seed`                      | Resets the demo data                                                                                                                                                                           |

## Work on it with Claude Code

Open the folder, start `claude`, and trust the folder. Some things come with the repository, and others are yours to add.

**The toolkit.** The project uses the `my-toolkit` plugin and the TypeScript language server. If you don't have a toolkit of your own, install the course's public one:

```bash
claude plugin marketplace add webodevelop-ctrl/my-toolkit
claude plugin install my-toolkit@my-plugins --scope project

npm install -g typescript-language-server typescript@6
claude plugin install typescript-lsp@claude-plugins-official --scope project
```

A plugin runs code on your machine, so read it first: [the toolkit's repository](https://github.com/webodevelop-ctrl/my-toolkit).

**The MCP servers.** They stay in local scope, on your machine: a token or a password never goes into the repository. Add the ones you need, from the project folder:

```bash
# GitHub, with your own fine-grained token
claude mcp add --transport http github https://api.githubcopilot.com/mcp/ --header "Authorization: Bearer github_pat_YOUR_TOKEN"

# A browser for Claude (already shared in .mcp.json on main: approve it when Claude Code asks)
claude mcp add --transport stdio playwright -- npx -y @playwright/mcp@latest
```

The database server uses a second account that can only read. Create the account once, then add the server:

```bash
docker exec tabletime-db psql -U tabletime -c "CREATE ROLE reader LOGIN PASSWORD 'reader' IN ROLE pg_read_all_data"
claude mcp add --transport stdio postgres -- npx -y @bytebase/dbhub@latest --transport stdio --dsn "postgresql://reader:reader@localhost:5432/tabletime?sslmode=disable"
```

**What isn't here.** The design skill, Impeccable, is in the repository, but its hook isn't: the installer writes it to your local settings. To get the hook, run `npx impeccable install` in the project.

## Staging and AWS

- **Staging** runs on your machine, in a container, at <http://localhost:3001>. Its target is in `deploy.staging.json`. Its secrets go in a file that you write by hand, `.env.staging`, with `host.docker.internal` as the database host.
- **AWS** is optional, and **it costs money** for as long as it runs. Two GitHub Actions workflows, started by hand, do the work: **Deploy** and **Destroy**. They need an AWS account and your own keys in the repository secrets. Run **Destroy** when you're done, then check your bill.

## Good to know

- This is a demo. Chez Lina, its address, its phone number and its guests are made up, and the demo password is public: change it before you put the site online for real.
- The photos come from Unsplash. Each author and license is listed in [`public/photos/sources.md`](public/photos/sources.md).
- This is an independent course, not affiliated with Anthropic.
