# WhyX database

The canonical schema is `schema.prisma` and targets MySQL 8. All monetary fields use integer paise. Application timestamps are persisted in UTC; user-facing schedules carry the `Asia/Kolkata` timezone name.

From `apps/api`:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

`prisma:seed` is safe to rerun: stable roles, users, locations, catalogue records, and serviceability mappings are upserted.
