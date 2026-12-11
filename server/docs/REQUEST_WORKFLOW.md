# Request Workflow

The backend canonical request statuses are defined in `src/constants/statuses.js`. The transition validator is implemented in `src/utils/workflow.js`. Frontend labels must use the same stored values.

| Status                       | Allowed next statuses                          | Allowed role                                                  |
| ---------------------------- | ---------------------------------------------- | ------------------------------------------------------------- |
| `draft`                      | `pending_head_approval`                        | requester                                                     |
| `pending_clerk_verification` | `submitted`, `returned_for_correction`         | clerk                                                         |
| `returned_for_correction`    | `submitted`                                    | clerk                                                         |
| `pending_head_approval`      | `approved_head`, `rejected_head`, `cancelled`  | responsible department head; requester for cancellation      |
| `approved_head`              | `approved_head`, `authorized`, `rejected_head` | head for revision/rejection; property_admin for authorization |
| `pending_authorization`      | `authorized`                                   | property_admin                                                |
| `authorized`                 | `assigned`                                     | property_admin                                                |
| `assigned`                   | `ready`                                        | storekeeper                                                   |
| `ready`                      | `partially_issued`, `issued`                   | storekeeper                                                   |
| `partially_issued`           | `partially_issued`, `issued`                   | storekeeper                                                   |
| `issued`                     | `transaction_recorded`                         | clerk                                                         |
| `transaction_recorded`       | `completed`                                    | clerk                                                         |
| `rejected_head`              | none                                           | terminal                                                      |
| `completed`                  | none                                           | terminal                                                      |
| `cancelled`                  | none                                           | terminal                                                      |

New requester submissions resolve the active Head for the authenticated requester's department, store that user as `responsibleHead`, and notify only that Head. Department ownership and responsible-head identity are both required for Head transitions and reads. Other role checks are enforced by the transition validator and remain additionally protected by route authorization and permissions. Admin has global administrative visibility but is not a property authorization actor in the current BDU policy because its canonical role permissions do not include `request.authorize` or `request.assign`.

`pending_authorization` remains a canonical supported state for existing records and future explicit workflow use. The current deployed workflow preserves the existing direct `approved_head` to `authorized` path.
