# Airly Studio backend

Express API with PostgreSQL and [Prisma 7](https://www.prisma.io/docs). Needs Node 22.18 or newer.

## Setup

1. Install packages (this also generates the Prisma client): `pnpm install`
2. Copy `.env.example` to `.env` and fill it in.
3. Create the tables: `pnpm db:deploy`
4. Add a super admin and demo content: `pnpm db:seed`
5. Start the server: `pnpm dev`

## Changing the database

1. Edit `prisma/schema.prisma`.
2. Run `pnpm db:migrate --name what_changed` and commit the new folder in `prisma/migrations`.
3. Run `pnpm db:generate` to update the Prisma client.

Never edit a migration that has already been applied. Browse the data with `pnpm db:studio`.

## Example requests

POST http://localhost:3000/api/sign-up
Content-Type: application/json

{
  "email": "tester3",
  "password": "123456",
  "retypePassword": "123456"
}

###

POST http://localhost:3000/api/login
Content-Type: application/json

{
  "email": "tester3",
  "password": "123456"
}

###

GET http://localhost:3000/api/secret-route
Authorization: Bearer <your-token>
# Main Branch
**dev**


# Contributors
- Tariqul Islam Rony
  - Github: https://github.com/TIRony 

- Sakil Sazzad Joy
  - Github: https://github.com/ss-joy