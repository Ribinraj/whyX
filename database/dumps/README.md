# Database handoff dump

`whyx_seed_2026-08-18.sql` is a portable MySQL dump created on 18 August 2026 from a fresh isolated MySQL 8.0.42 database.

Creation process:

1. Created an empty `whyx` database using `utf8mb4`.
2. Applied all four committed Prisma migrations with `prisma migrate deploy`.
3. Ran the canonical idempotent seed in `database/seed.ts`.
4. Exported schema and data with a single-transaction `mysqldump`.

The dump contains development/sample Mysuru data. At export time, `otp_requests` and `refresh_sessions` had zero rows. No local environment files, provider credentials, signing material, or runtime uploads are part of this database export.

SHA-256:

```text
d24020f9fa4986643fa2aef8a64c425a001a24fbf106c8903e35d2d110b5ebbc  whyx_seed_2026-08-18.sql
```

Restore with an account permitted to create the database:

```bash
mysql -u root -p < database/dumps/whyx_seed_2026-08-18.sql
```

For production, prefer the committed Prisma migrations as the release mechanism and import only explicitly approved business data. Do not seed development accounts or sample transactions into production without review.
