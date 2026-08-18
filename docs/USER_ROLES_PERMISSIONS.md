# User Roles and Permissions

Roles group permissions; they do not replace them. The API checks explicit permissions and actor ownership at runtime.

| Capability | Customer | Employee / contractor | Manager | Accounts | Admin | Super admin |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| View own profile/bookings/quotes | Own | No | Operational | Finance-limited | Yes | Yes |
| Update assigned job state/evidence | No | Assigned jobs | Override with reason | No | Override with reason | Override with reason |
| Approve additional work as customer | Own request | Propose only | Audited override if granted | No | Audited override | Audited override |
| Manage catalogue/serviceability | No | No | If granted | No | Yes | Yes |
| Assign/reassign workforce | No | Acknowledge only | Yes | No | Yes | Yes |
| Prepare/revise quotations | Respond | Supply job facts | Yes | Read amounts | Yes | Yes |
| Record/reconcile payments/refunds | Pay own | Record permitted collection | Limited | Yes | Yes | Yes |
| Manage system users | No | No | No | No | If granted `users.*` | Yes |
| Govern roles/permissions | No | No | No | No | No | Yes |
| Manage notification templates | No | No | If granted `notifications.manage` (read only) | No | If granted (read/write) | Yes |
| Inspect safe media inventory | No | No | No | No | No | Yes |
| Read audit records | No | Own relevant actions | Operational | Finance subset | Yes | Yes |

## Enforcement rules

- Customers can access only resources related to their customer ID.
- Employees see only currently or historically assigned jobs necessary for their work; customer data is minimized.
- Managers receive operational permissions, not role-name shortcuts.
- Accounts users do not receive catalogue or identity administration by default.
- Permission and role changes themselves require permission and are audit logged.
- Roles have immutable names and mutable description/active state. Complete role-permission replacement and system-user multi-role replacement are atomic and audited; only active roles contribute permissions.
- System governance routes are Super Admin-only. The API forbids deactivating the `SUPER_ADMIN` role, removing it from oneself, or leaving the platform without an active Super Admin. Replacing a user's role assignments revokes that user's refresh sessions.
- Each protected request loads the active actor and current active roles/permissions from the database. The browser session is not trusted as the authorization source.
- Notification-template listing requires `notifications.manage` and an allowed operations role; writes are limited to Admin/Super Admin. Media inventory is safe metadata only and private content retains its separate ownership/role checks.
- System users cannot self-register. The seeded master admin is `7756873424`; first production access must follow an operational identity-verification process.
