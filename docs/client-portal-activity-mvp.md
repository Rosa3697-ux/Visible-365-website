# Client portal activity MVP
Extends the existing authentication sandbox, not production. No L&D personal data, live payment, analytics, or private documents appear in this repository. The staff queue is restricted to allowlisted MFA administrators. A staff member can record a client-visible activity and optionally update onboarding/design/review stage. Accounts see the latest 50 of their own activity entries, ordered newest first. Stage changes and audit entries are transactional. No live or approved status transitions from this action; launch approval is a separate gate. Existing client authentication, intake, support requests and language switch are retained. The customer workspace no longer makes display of an already-live project depend on a Stripe subscription.

## Before production
1. Reconcile the divergent feature branch with main and confirm deploy root; no direct main merge or live deployment performed here.
2. Review/apply the new migration in the sandbox, deploy the updated edge function and test the activity workflow with two fictional accounts and an MFA staff account.
3. Configure a separate production database/auth origin and real OTP sender; verify client isolation, MFA and data backups. Provision real clients in private production storage only.
4. Confirm service agreement/setup payment manually before creating real client workspace. Stripe stays disabled.
5. Private documents, actual analytics and production invitations remain separate milestones. Do not show unmeasured numbers as zero.

## Candidate checks (December 17)
Six backend tests passed locally. The browser test was extended to check bilingual activity rendering; full Chromium run blocked by the missing browser executable. An additional Node DOM-rendering fixture covers text escaping and independent billing/project status. Database migration and live provider tests have not been performed.
