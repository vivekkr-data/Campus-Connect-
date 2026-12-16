# CampusConnect

**[Open CampusConnect ↗](https://campus-connect-fyrd.onrender.com/)**

A campus noticeboard for NIT Silchar students. List a bicycle for sale, claim a lost backpack, share class notes or register for an event from one searchable feed. This is an independent student project.

![CampusConnect board showing marketplace listings and campus events](docs/campus-board.jpg)

## Run locally

Install **Node.js 24 LTS** with npm and Git. The local demo starts MongoDB automatically. The first run needs internet access to download the database binary.

```bash
git clone https://github.com/vivekkr-data/Campus-Connect-.git
cd Campus-Connect-
npm ci
npm start
```

Open [localhost:8080/posts](http://localhost:8080/posts). The local database persists in `.db/`. Stop the server with Ctrl+C.

**Try a two-account demo.** Sign in as `demo@example.com` with password `campus123` to manage the sample posts. In a private window, create a student account and register for the open mic. Return to the organiser's window and refresh the event to see the registration. These credentials exist only in the seeded local demo.

## Verify a student account

Use an address ending in `@nits.ac.in` by default. For a local-only demo, use a fictional address such as `student123@nits.ac.in`. With no external database or mail service configured, read the six-digit code from the **server terminal**. Enter it in the same browser session within ten minutes. This simulates delivery for development. The account is created only after confirmation.

For live email, configure `MAIL_FROM` and one of `BREVO_API_KEY`, `RESEND_API_KEY` or `SMTP_URL`. See the [sender setup](docs/deployment.md). The terminal fallback is disabled with Atlas and in production. Verify the actual college email suffix before launch. Set `COLLEGE_DOMAINS` to a comma-separated list of approved domains. Subdomains must be listed separately.

Forgot password uses a fresh code. A successful reset invalidates earlier sessions. Users upgrading from a build without verification should use Forgot password with an allowed college address. The local sample admin uses the demo credentials above.

## Features

| Section | Student workflow |
| --- | --- |
| Market | List an item with a photo, sort by price, add a post to the wishlist and mark a sale complete |
| Lost and found | Filter reports by location and exact date, submit or withdraw a claim and contact the author |
| Resources | Upload a PDF, filter notes and previous papers by branch or semester and update a rating from 1 to 5 |
| Events and clubs | Publish announcements, filter upcoming events by club and register until the end of the deadline date in India |
| Profiles | Edit the display name, branch, year and bio. Browse a student's posts |
| Messages | Open a post and message the author. The latest 100 messages appear in each conversation |
| Notifications | Get live updates on messages, claims, registrations, reports and closed or reopened posts |
| Appearance | Switch between light and dark themes on desktop and mobile |
| Moderation | Report a post for review. Admins can dismiss reports or remove posts |

Open the **Admin** tab with the local admin account to inspect flagged posts, dismiss reports or remove content. Search checks titles, descriptions and location or subject tags. Each page shows up to 12 results. Post previews are public. Sign in to see details and contact the author.

## Requirements and configuration

Bootstrap utilities, Bootstrap Icons and Plus Jakarta Sans are served locally from npm. Socket.IO delivers update signals to authenticated clients, while Express retrieves conversation data for the signed-in account. Express 5 renders EJS pages with EJS Mate. Mongoose handles MongoDB documents, Passport handles email and password login, and connect-mongo stores encrypted session data. Joi validates submissions. Multer accepts one file up to 5 MB. [package.json](package.json) lists the dependencies and [package-lock.json](package-lock.json) pins the versions.

For external services, copy `.env.example` to `.env` and fill in the settings you need.

| Setting | Purpose |
| --- | --- |
| ATLASDB_URL | MongoDB connection URI including a database name. When set, the app skips demo data |
| SECRET | Random session secret. Required in production. Changing it invalidates sessions |
| PORT | Defaults to 8080 locally. Render assigns its own port |
| TRUST_PROXY | Use 1 behind one trusted reverse proxy that sets forwarding headers |
| CLOUD_NAME, CLOUD_API_KEY, CLOUD_API_SECRET | Supply all three to enable Cloudinary for photos. PDFs stay in MongoDB |

If the local MongoDB download fails, set `MONGOMS_SYSTEM_BINARY` to the absolute path of an installed `mongod` executable, or point `ATLASDB_URL` to a running MongoDB database. Keep credentials out of Git.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Restart the server when JavaScript files change |
| `npm test` | Run integration tests with Supertest and a separate temporary MongoDB database |
| `npm start` | Start the application |

A request to edit a post passes through [routes/post.js](routes/post.js), [middleware.js](middleware.js) and [controllers/savePost.js](controllers/savePost.js). The server checks ownership, validates the input against [schema.js](schema.js), updates the [Post model](models/post.js) and redirects to [the detail view](views/post/show.ejs). Authentication has separate [signup](controllers/signup.js) and [login](controllers/login.js) controllers.

| Endpoint | Result |
| --- | --- |
| `GET /health` | Database connection status, with HTTP 200 or 503 |
| `GET /api/posts?tab=Market&q=bike&sort=Price&page=1` | JSON summaries without file bytes or contact details |
| `GET /posts` | Campus board |
| `POST /posts` | Create a post |
| `PUT /posts/:id` | Update an owned post |
| `DELETE /posts/:id` | Delete as owner or admin |
| `POST /posts/:id/ratings` | Add or replace a resource rating |

HTML forms use `_method` for PUT and DELETE. Mutating requests require a same-origin browser session.

## Deployment and privacy

Follow the [Render and MongoDB Atlas guide](docs/deployment.md). The [Render Blueprint](render.yaml) configures one web service.

Use fictional data for demos. College email verification confirms inbox access. It does not independently prove enrolment. Club names are self-reported. Signed-in accounts can see author emails. Organisers, post owners and admins can see emails associated with relevant registrations or claims. Before inviting real students, review campus policies, add file scanning and set a data retention policy.

Sample photographs are from [Unsplash](docs/photos.md).


## Code walkthrough

| Start here | Follow the request |
| --- | --- |
| Signup and reset | `routes/user.js` → `controllers/signup.js` and `controllers/verification.js` → `models/user.js` |
| Posts | `routes/post.js` → `middleware.js` and `schema.js` → `controllers/savePost.js` |
| Search | `views/post/index.ejs` → `controllers/feed.js` → `models/post.js` |
| Chat and notifications | `routes/community.js` → `controllers/community.js` → `extrainfo/live.js` → `public/live.js` |
| Ratings | `routes/rating.js` → `controllers/rateResource.js` |

The marketplace connects students directly. Users arrange payment and handover themselves. Messages are stored in MongoDB and are not end-to-end encrypted. Notifications are in-app only. Run a single web instance unless you add a shared Socket.IO adapter.
