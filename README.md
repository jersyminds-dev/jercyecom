# Pixel Perfect Picture Match

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/58fba6ec-19cf-408c-9f29-58857b7ce274).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Shared catalog storage

The admin catalog (products, categories, and subcategories) is stored in MongoDB so it is shared
between browser profiles. Set `MONGODB_URI` in your local `.env` file before starting the app.
The default database name is `jercyecom`; set `MONGODB_DB` to override it. Keep `.env` private
and never commit database credentials.

On the first admin sign-in in each existing browser profile, its legacy local catalog is merged
into MongoDB. After that, MongoDB is the source of truth for catalog changes.
For production, also configure `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and a random
`ADMIN_SESSION_SECRET` of at least 32 characters. The development-only demo sign-in must not be
used for a production deployment.

Contact form submissions are saved in MongoDB and available in the admin dashboard under
**Contact messages**. Email notifications are sent through Resend when the configuration below is
present; message storage still works if email delivery is temporarily unavailable.

## Contact form email

The Contact page sends submissions through [Resend](https://resend.com/) from the server. Configure
`RESEND_API_KEY` and `RESEND_FROM_EMAIL` in `.env` and in your production hosting environment.
`RESEND_FROM_EMAIL` must be a sender/domain verified with Resend. Messages are delivered to the
contact email configured in the store settings. Keep the API key private and never expose it with a
`NEXT_PUBLIC_` prefix.
