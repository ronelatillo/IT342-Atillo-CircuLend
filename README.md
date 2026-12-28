# CircuLend

CircuLend is a system for borrowing and returning shared equipment. It has a Spring Boot REST API, a React web app for borrowers and administrators, and a native Android app for borrowers.

Built for IT342 (System Integration and Architecture) by Ronel C. Atillo.

## Features

**Borrowers**

- Register with email and password (with email verification), or sign in with Google on the web
- Browse the item catalog and view item details
- Borrow an item by entering its asset tag
- Return an item by entering its asset tag, with a condition (Good, Damaged, Missing parts) and an optional proof photo
- View borrowing history
- Manage profile picture and password

**Administrators** (web only)

- Add, edit, and delete inventory items with image uploads
- View all transactions, users, and audit logs
- Send email reminders to users with overdue items

**System**

- JWT authentication with BCrypt password hashing and role-based access (`ADMIN`, `BORROWER`)
- SMTP emails for verification, welcome, borrow receipts, return receipts, and overdue reminders
- Image storage on local disk or Supabase Storage
- Borrowed items are due one day after borrowing

## Tech stack

| Part | Technologies |
| --- | --- |
| Backend | Java 17, Spring Boot 3.5, Spring Security, Spring Data JPA, OAuth2 Client, Maven |
| Database | PostgreSQL (Supabase) |
| Web | React 19, React Router 7, Vite 7 |
| Mobile | Kotlin, XML layouts, Retrofit, Glide, Gradle |

## Project structure

```
.
├── circulend/circulend/    # Spring Boot backend
├── web/my-react-app/       # React web app
├── mobile/circulend/       # Android app
└── docs/                   # System Design Document
```

## Getting started

### Prerequisites

- JDK 17 or newer
- Node.js 20.19 or newer
- A PostgreSQL database (local or Supabase)
- A Gmail account with an app password, for sending email
- A Google OAuth 2.0 client, for Google sign-in
- Android Studio with Android SDK 34, for the mobile app

### 1. Backend

From `circulend/circulend`, create your local config from the template:

```powershell
Copy-Item src/main/resources/application-template.properties src/main/resources/application.properties
```

`application.properties` is git-ignored. The template reads these environment variables. Set them in your terminal or your IDE run configuration (Spring Boot does not load `.env` files by itself).

| Variable | Description | Default |
| --- | --- | --- |
| `DB_URL` | JDBC URL, e.g. `jdbc:postgresql://localhost:5432/circulend` | required |
| `DB_USERNAME` | Database username | required |
| `DB_PASSWORD` | Database password | required |
| `JWT_SECRET` | Signing key, at least 32 characters | required |
| `MAIL_USERNAME` | Gmail address used to send email | required |
| `MAIL_PASSWORD` | Gmail app password | required |
| `MAIL_FROM` | Sender address shown on emails | required |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | required |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | required |
| `APP_ADMIN_EMAIL` | Email of the seeded admin account | `admin@example.com` |
| `APP_ADMIN_PASSWORD` | Password of the seeded admin account | `change-me` |
| `APP_ADMIN_FIRST_NAME` | Admin first name | `System` |
| `APP_ADMIN_LAST_NAME` | Admin last name | `Admin` |
| `APP_STORAGE_PROVIDER` | `local` or `supabase` | `local` |
| `SUPABASE_URL` | Supabase project URL | required for `supabase` storage |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | required for `supabase` storage |
| `SUPABASE_BUCKET` | Storage bucket name | `item-images` |
| `FRONTEND_BASE_URL` | Web app URL, used in verification links and allowed by CORS | `http://localhost:5173` |
| `FRONTEND_OAUTH2_SUCCESS_URL` | Redirect after Google sign-in | `http://localhost:5173/oauth2/success` |
| `GOOGLE_REDIRECT_URI` | Google OAuth callback URL | this server's own `/login/oauth2/code/google` |
| `PORT` | Port the server listens on | `8080` |

For Google sign-in, add `http://localhost:8080/login/oauth2/code/google` as an authorized redirect URI in the Google Cloud Console.

Start the server:

```powershell
.\mvnw.cmd spring-boot:run
```

On macOS or Linux, use `./mvnw spring-boot:run`. The API runs at `http://localhost:8080`. On startup, the admin account is created if it does not exist.

### 2. Add item categories (first run only)

The backend creates the tables but not the categories, and adding an item needs one. After the first startup, run this once on an empty `categories` table:

```sql
INSERT INTO categories (name) VALUES
  ('Electronics'),
  ('Sports'),
  ('Technology'),
  ('Exercise'),
  ('Instruments');
```

Keep this order. The web item form expects these to have IDs 1 to 5.

### 3. Web app

From `web/my-react-app`:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`.

The app calls `http://localhost:8080` by default. To use another API address, create `.env.local` in `web/my-react-app`:

```
VITE_API_BASE_URL=http://your-server:8080
```

### 4. Android app

1. Open `mobile/circulend` in Android Studio.
2. Set `BASE_URL` in `app/src/main/java/com/atillo/circulend/data/remote/RetrofitClient.kt` to your backend address. Keep the trailing slash.
   - Emulator: `http://10.0.2.2:8080/`
   - Physical device: `http://<your-computer-LAN-IP>:8080/` (same network as the computer)
3. Sync Gradle and run the app. It supports Android 7.0 (API 24) and newer, and targets API 34.

## API overview

Endpoints outside `/api/auth` need an `Authorization: Bearer <token>` header. Endpoints under `/api/admin` also need the `ADMIN` role.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Register a borrower |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/verify-email` | Verify an email address |
| POST | `/api/auth/resend-verification` | Resend the verification email |
| GET | `/api/items` | List items |
| GET | `/api/items/{id}` | Get one item |
| POST | `/api/transactions/borrow` | Borrow an item |
| POST | `/api/transactions/return/{id}` | Return an item (JSON or multipart) |
| GET | `/api/transactions/user` | Your borrowing history |
| GET | `/api/user/me` | Your profile |
| PATCH | `/api/user/me/avatar` | Upload a profile picture |
| DELETE | `/api/user/me/avatar` | Remove your profile picture |
| PATCH | `/api/user/me/password` | Change your password |
| POST | `/api/admin/items` | Add an item (multipart) |
| PUT | `/api/admin/items/{id}` | Update an item (multipart) |
| DELETE | `/api/admin/items/{id}` | Delete an item |
| GET | `/api/admin/transactions` | All transactions |
| GET | `/api/admin/users` | All users |
| POST | `/api/admin/users/{userId}/reminder` | Email an overdue reminder |
| GET | `/api/admin/logs` | Audit logs |

## Deploying the backend on Render

The backend ships with a `Dockerfile`, so Render builds it as a Docker web service.

1. Push the code to GitHub.
2. In Render, create a **Web Service** from the repository and set:
   - **Root Directory:** `circulend/circulend`
   - **Language:** Docker
   - **Instance type:** a paid type if you want Gmail SMTP. Free instances block outbound SMTP ports, so verification and receipt emails will not send.
3. Add the environment variables from the backend table above. For Supabase, use the **Session pooler** connection string from the Supabase **Connect** dialog:
   - `DB_URL=jdbc:postgresql://<pooler-host>:5432/postgres?sslmode=require`
   - `DB_USERNAME=postgres.<project-ref>`
   - `APP_STORAGE_PROVIDER=supabase`
   - `FRONTEND_BASE_URL` and `FRONTEND_OAUTH2_SUCCESS_URL` set to the deployed web app URL, with no trailing slash
4. Deploy, then copy the service URL (for example `https://circulend-api.onrender.com`).
5. In Google Cloud Console, add `https://<your-render-url>/login/oauth2/code/google` as an authorized redirect URI.
6. After the first successful start, run the category SQL from the setup section above on the database.

The web app must be built with `VITE_API_BASE_URL` set to the Render URL.

## Testing

From `circulend/circulend`:

```powershell
.\mvnw.cmd test
```

The JaCoCo coverage report is written to `target/site/jacoco/index.html`.

## Documentation

See the [System Design Document](docs/SDD_CircuLend_Atillo.pdf) for requirements, architecture, and wireframes.
