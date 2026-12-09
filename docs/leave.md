# Leave and attendance

Nexus handles leave requests with approvals and balances, company holidays, and a daily check-in and check-out. It is a module: turn it off in **Settings → Modules** if you do not need it.

## Who can do what

| Who | What they can do |
|---|---|
| Everyone on the team | Request and cancel their own leave, see their balances, check in and out, and see who is away on the team calendar |
| A reporting manager | Approve or decline leave for the people who report to them, and see their leave and attendance |
| Roles with **Manage leave and attendance** (Super Admin, Admin and HR to start with) | Set up leave types, the work week and holidays, decide any request, adjust balances, and see everyone's leave and attendance |

Nobody can approve their own leave or adjust their own balance.

## 1. Set up leave

Open **Leave → Settings**.

- **Leave types**: add each kind of leave your company offers, for example *Annual leave*, *Sick leave* and *Unpaid leave*.
  - **Days per year** is the allowance. Leave it empty for no limit.
  - **Carry forward up to** moves unused days into the next year, up to this many. Use 0 to turn it off.
  - **Paid leave** is shown on balances.
  - Turn a type **off** to stop new requests without losing history. Only types that have never been requested can be deleted.
- **Work week**: tick the days people work. Sunday to Friday is the default.
- **Holidays**: add company-wide days off for the year.

Leave requests skip days off and holidays, so a Thursday-to-Monday request with a Saturday off costs four days.

## 2. Requesting leave

Open **Leave** and click **Request leave**. Choose the type, the first and last day, and optionally a reason. For a single day you can request the first or second half.

A request is refused when:

- it is longer than the days left of that type (waiting requests count too);
- it overlaps leave that is already waiting or approved;
- it crosses 31 December (make one request per year);
- it covers only days off and holidays.

The person's manager is notified in the app and by email. If they have no manager, or their manager has left, everyone who can manage leave is notified instead.

People can cancel a waiting request at any time, and approved leave until the day it starts.

## 3. Approving leave

Open **Leave → Approvals**. **Approve** decides straight away; **Decline** asks for a short note, which is sent to the person.

## Balances

Balances run from 1 January to 31 December:

> days per year + adjustments − approved − waiting = days left

To add or remove days, for example for working on a holiday, open the person, go to **Leave and attendance** and click **Adjust balance**. The reason is kept in the account history.

On the first daily run of each year, Nexus carries unused days into the new year as an adjustment, up to each type's limit. Only leave types and people that existed for the whole of the previous year are carried forward.

## Attendance

Open **Attendance** and click **Check in** when you start and **Check out** when you finish. Each person can check in once a day.

Each day of the month is shown as one of:

| Status | Meaning |
|---|---|
| Present | Checked in that day |
| On leave | Approved leave on a working day |
| Holiday | A company holiday |
| Day off | Not in the work week |
| Absent | A working day before today with no check-in and no approved leave |
| Not tracked | Before the person joined, or before anyone at the company had checked in |

People who manage leave see everyone's monthly totals under **Attendance → Team**, and each person's days on their profile.

The day changes at midnight in the server's time zone. Set `TZ` in `.env`, for example `TZ=Asia/Kathmandu`; see [Deployment](deployment.md).
