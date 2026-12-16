# CampusConnect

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

## Features

| Section | Student workflow |
| --- | --- |
| Market | List an item with a photo, sort by price, save a post and mark a sale complete |
| Lost and found | Record a location and date, submit or withdraw a claim and contact the author |
| Resources | Upload a PDF, search by subject or semester and update a rating from 1 to 5 |
| Events | Register, withdraw and view registrations as the organiser |
| Moderation | Report a post for review. Admins can dismiss reports or remove posts |

Search checks titles, descriptions and location or subject tags. Each page shows up to 12 results. Post previews are public. Sign in to see details and contact the author.

## Requirements and configuration

Express 5 renders EJS pages with EJS Mate. Mongoose handles MongoDB documents, Passport handles email and password login, and connect-mongo stores encrypted session data. Joi validates submissions. Multer accepts one file up to 5 MB. [package.json](package.json) lists the dependencies and [package-lock.json](package-lock.json) pins the versions.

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

Use fictional data for demos. Signup does not verify email ownership or campus affiliation. Signed-in accounts can see author emails. Organisers, post owners and admins can see emails associated with relevant registrations or claims. Before inviting real students, add email verification, account recovery, file scanning and a data retention policy.

Sample photographs are from [Unsplash](docs/photos.md).
