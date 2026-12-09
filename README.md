<div align="center">

# BTU Campus360

### A unified student lifecycle workspace for Bengaluru Tech University

Admissions, applications, academic programs, student fees, and geography—brought together in a Salesforce Lightning experience.

[![Salesforce](https://img.shields.io/badge/Salesforce-Lightning-00A1E0?logo=salesforce&logoColor=white)](https://developer.salesforce.com/)
[![Apex](https://img.shields.io/badge/Backend-Apex-1798C1)](https://developer.salesforce.com/docs/atlas.en-us.apexcode.meta/apexcode/)
[![Lightning Web Components](https://img.shields.io/badge/UI-Lightning%20Web%20Components-5C6BC0)](https://developer.salesforce.com/docs/platform/lwc/overview)
[![Tests](https://img.shields.io/badge/Tests-Jest%20%2B%20Apex-99425B)](https://jestjs.io/)

</div>

---

## Overview

BTU Campus360 provides an operational and analytics workspace for the student journey, from enquiry and application through admission, enrolment, and fee clearance. Its Salesforce dashboard combines live Salesforce records with interactive charts, filters, and an India state map.

## Explore the workspace

| Workspace | What you can do |
| --- | --- |
| **Student Lifecycle Dashboard** | Review admissions KPIs, leads, accounts, applications, enrolment, and fee collection. Explore campus and nationality summaries, demographic and lead-source doughnuts, and the interactive state map. |
| **Courses & Programs** | Compare program volume and entrance percentiles, then browse the course directory. |
| **Student Fees & Clearance** | Review fee collection, payment status, and student clearance records by fee category. |

### Day-to-day tools

- Filter records by stage, state, nationality, religion, gender, campus, source, course, round, and payment status.
- Create leads and applications from the dashboard.
- Import leads from CSV and export dashboard records to CSV.
- View applicant and lead details, including contact information.
- Inspect state-level record counts, courses, and religion summaries on the India map.

### Automation

The Salesforce metadata includes BTU-specific flows for lead lifecycle, application stage automation, merit scholarship evaluation, and fee receipt finance audit tasks.

## How it fits together

```mermaid
flowchart LR
    U[Admissions team] --> UI[Lightning dashboard]
    UI --> A[Apex controllers]
    A --> SF[(Salesforce Leads, Accounts, Applications, Tasks)]
    F[Salesforce flows] --> SF
    A -. optional sync .-> DB[(MySQL)]
```

| Layer | Components |
| --- | --- |
| **Lightning UI** | `btuAdmissionsDashboard` and `btuIndiaStateMap` |
| **Apex** | `AdmissionDashboardController`, `AdmissionStats`, and supporting controllers |
| **Automation** | BTU admissions, scholarship, and fee-related Salesforce flows |
| **Optional data sync** | `scripts/sync-to-mysql.js` for Salesforce-to-MySQL synchronization |

## Get started

### Prerequisites

- Salesforce CLI (`sf`)
- Node.js and npm
- Access to a Salesforce org configured for this project
- MySQL, only if using the optional sync script

### Install dependencies

```bash
npm install
```

### Authenticate and deploy

Authenticate to a development or sandbox org, then deploy the Salesforce source:

```bash
sf org login web --alias btu-dev --instance-url https://login.salesforce.com
sf project deploy start --source-dir force-app --target-org btu-dev
```

Use an org alias you are authorized to deploy to. For production, follow your team's release and testing process.

## Tests

Run the Lightning Web Component Jest tests:

```bash
npm run test:unit
```

Apex test classes are in `force-app/main/default/classes`, including `AdmissionDashboardControllerTest` and `AdmissionStatsTest`.

## Optional: sync Salesforce data to MySQL

The sync script creates and updates the `btu_accounts`, `btu_leads`, `btu_applications`, and `btu_tasks` tables. Configure your environment in a local `.env` file (it is ignored by Git):

```dotenv
SF_TARGET_ORG=btu-dev
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_DATABASE=btu_admissions
```

Run a full sync or only sync account and lead contact/demographic fields:

```bash
npm run sync:mysql
node scripts/sync-to-mysql.js --contacts-only
```

Keep credentials local; never commit `.env` or database passwords.

## Project structure

```text
force-app/main/default/
├── classes/       Apex controllers, services, and tests
├── flows/         Salesforce automation
├── lwc/           Dashboard and India state map components
├── objects/       Custom Salesforce fields
├── permissionsets/
└── tabs/          BTU workspace tabs
scripts/            Optional Salesforce-to-MySQL sync
geo-data/           India map geometry and data helpers
```
