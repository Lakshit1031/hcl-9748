# HRMS Frontend

This React workspace uses the HRMS Gateway for employee lookup and creation, attendance entry and monthly totals, and salary structures and payroll history.

## Run locally

1. Start MySQL, Eureka on 8761, Attendance on 8081, Payroll on 8082, and the Gateway on 8080.
2. Confirm Eureka lists ATTENDANCE-SERVICE and PAYROLL. Configure the Gateway routes as follows.

   | Path | Gateway destination |
   | --- | --- |
   | /v1/user/api/** | lb://attendance-service |
   | /api/payroll/** | lb://payroll |

3. Install Node.js 22.12+ or use Node.js 24. In this folder run:

   ```powershell
   npm ci
   npm run dev
   ```

4. Open http://localhost:5173 and look up an existing employee ID, such as 101.

## Test the workflow

Open Employees and look up a test employee. Use Attendance to mark a day and confirm the monthly count. In Payroll, load the existing salary structure or create one if it is missing. Calculate payroll for the same month and load history to confirm the saved record. Payroll allows one calculation per employee and month.

The supplied backend login handler is a stub. Employee lookup selects a workspace without authenticating the user. Use this workspace only with local development data until the backend implements authentication and authorization. The browser stores no password or session credentials in local storage.

## API configuration

Vite forwards both API paths unchanged. By default the target is http://localhost:8080. For a direct-to-service development setup, create `.env.local` with:

```dotenv
HRMS_ATTENDANCE_URL=http://localhost:8081
HRMS_PAYROLL_URL=http://localhost:8082
```

You can also set HRMS_GATEWAY_URL to change the default Gateway target. Restart Vite after changing the settings.

Run `npm run build` for the production bundle. If hosting the build, configure the web server to proxy both API path prefixes to the Gateway on the same origin.

## Verification

`npm run lint` and `npm run build` check the frontend. Live integration requires the local backend services and database.
