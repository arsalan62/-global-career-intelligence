# Global Career Intelligence

A free, static Android-installable PWA starter for career research, vacancy tracking, visa evidence and CV records.

## Deployment
A GitHub Actions workflow is included at .github/workflows/pages.yml. In the repository, open Settings → Pages and set Build and deployment → Source to GitHub Actions. The workflow then deploys the site on pushes to main.

## Current feature limits
- This dashboard imports a JSON research report; it does not automatically connect to the scheduled ChatGPT research task.
- It does not independently search job sites, generate downloadable tailored CVs, send push notifications or submit applications.
- sample-report.json is demonstration data only, not a real vacancy.
- Vacancy status and imported records are stored in browser localStorage on this device. Local browser storage is not encrypted; do not store sensitive information on shared devices.
- Never upload the user's CV or personal application records to this public repository.

## Import format
JSON object with report_date, vacancies array, optional visa array and optional cvs array. Each vacancy can include id, title, employer, country, summary, match_score, visa_status, deadline, checked_at, url, eligibility, gaps and status.

## Career rules
Search Europe including UK/EU/Switzerland, Canada, Australia, New Zealand, Greenland, Iceland and Islamabad. Prioritize governance, risk, controls, technology risk, audit remediation, compliance, loan/grant disbursement, programme/operations, analytics and reporting. Verify roles on employer websites; distinguish confirmed sponsorship, possible sponsorship, skilled migration possibility, unclear status and existing work-authorisation requirements. Never invent vacancies or imply job guarantees visa/PR. Tailor a separate CV for each strong match without inventing facts. Consolidate Business Development Manager into Regional Business Manager, Jan 2015–Jan 2021; do not list it separately. Application submission always requires explicit user approval.