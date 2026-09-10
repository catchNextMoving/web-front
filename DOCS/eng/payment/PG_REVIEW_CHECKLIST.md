# PG_REVIEW_CHECKLIST

This document lists frontend-facing items and operational checks for PG/card-company review.

It is not legal advice. Final business information and policies must match business registration, mail-order registration, PG guidance, and applicable laws.

## Purpose

Use this checklist to prepare for PortOne-based payment contracting and PG review.

Commonly reviewed items:

- Website accessibility
- Business information
- Terms of service
- Privacy policy
- Refund policy
- Real product listing
- Support/contact path

## Website Access

Checklist:

- Production domain is accessible.
- `https://www.catchnexttrading.com` is accessible.
- The root path `/` explains the service.
- `/terms`, `/privacy`, and `/refund-policy` are directly accessible.
- SPA fallback works on refresh.
- Key information is visible on mobile.

## Business Information

Related file:

- `src/modules/shell/components/BusinessFooter.tsx`

The footer should expose:

- Business name
- Representative name
- Business registration number
- Mail-order registration number
- Business address
- Customer center
- Email
- Privacy officer

Notes:

- Business information must match registration and reported information.
- Do not use a fake address.
- If exposing a home address is a concern, update the business registration to a valid office/virtual-office address before publishing it.
- Some PG reviewers may require a representative/customer-center phone number instead of a mobile number.

## Terms of Service

Path:

```text
/terms
```

Related file:

- `src/modules/legal/pages/LegalPage.tsx`

Check for:

- Service purpose
- Account and membership
- Paid services and tokens
- Use restrictions
- Liability limitations
- Terms changes

When payment is added, strengthen sections for products, payments, token use, cancellation, and refunds based on the real operating policy.

## Privacy Policy

Path:

```text
/privacy
```

Check for:

- Collected personal data
- Purpose of use
- Retention period
- Third-party provision and processing delegation
- User rights
- Privacy officer
- Contact email

When identity verification and payments are added, specify:

- PortOne identity verification processing
- Payment gateway delegation
- Cloud/infrastructure delegation
- Statutory retention periods

## Refund Policy

Path:

```text
/refund-policy
```

Current baseline for token products:

- Unused tokens can be refunded within the defined period.
- Used tokens and completed analysis jobs may be restricted from refund.
- Company-caused failures can be compensated by refund or token reissue.
- Refund request method is stated.

Before launching payments, finalize:

- Withdrawal/refund request period
- Unused/partially used/fully used criteria
- Fee deduction policy
- Refund processing period
- Payment cancellation and token clawback policy

## Product Listing

At least one real sellable product is usually needed for PG review.

Recommended example:

```text
Product name: 10 chart analysis tokens
Price: KRW 9,900
Delivery: Tokens are granted to the account after payment completion
Use condition: 1 token per chart analysis
Refund: Follows the refund policy for unused tokens
```

Avoid:

- `TEST` products
- Free `0 KRW` products
- Only showing "coming soon"
- No clear delivery method
- Product copy that conflicts with the refund policy

Even before final payment APIs and UI are ready, the review site may need to display at least one real planned product.

## Support

Current footer support link:

```text
mailto:support@catchnexttrading.com
```

Before PG review, confirm:

- The email is actively monitored.
- A representative/customer-center phone number is required or not.
- Business hours are required or not.
- The support path also accepts refund requests.

## PortOne Pre-Payment Checks

Related document:

- `DOCS/ko/payment/PORTONE_INTEGRATION_TODO_ko.md`

Checklist:

- Production domain is configured in PortOne.
- Payment redirect URL is configured.
- Identity verification redirect URL is configured.
- Backend webhook URL is configured.
- Do not expose Secret/API Secret in frontend env vars.
- Backend determines payment amounts.
- Payment completion and webhook handling are idempotent.

## Final Pre-Deploy Checklist

- [ ] Is the business address real and not `입력예정`?
- [ ] Is the mail-order registration number real?
- [ ] Does the customer center meet PG requirements?
- [ ] Is `/terms` accessible?
- [ ] Is `/privacy` accessible?
- [ ] Is `/refund-policy` accessible?
- [ ] Is at least one real product visible?
- [ ] Does product copy match the refund policy?
- [ ] Are footer and policy pages readable on mobile?
- [ ] Is HTTPS valid on the production domain?
