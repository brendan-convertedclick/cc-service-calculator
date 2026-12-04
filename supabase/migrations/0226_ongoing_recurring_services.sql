-- 0226_ongoing_recurring_services.sql
-- Apply via the Management API (name: ongoing_recurring_services)
--
-- Admin routines (the schools' account-owner rhythms, stand-ups, status prep)
-- were provisioned as a dated task per occurrence: 57 of December's 157
-- provisioned tasks. Rize now tracks time into each task, so a task per day
-- records nothing a single task would not. An ongoing service gets ONE
-- undated "[Ongoing]" task per assignee, made the first month it runs and
-- reused every month after. Time logged on it counts in the month it was
-- logged, like any other tracked time.

alter table public.retainer_recurring_services
  add column if not exists is_ongoing boolean not null default false;

comment on column public.retainer_recurring_services.is_ongoing is
  'True = one undated [Ongoing] task per assignee, created once and reused every month (0226). Cadence, occurrences and dates are ignored.';

alter table public.provisioned_tasks
  drop constraint if exists provisioned_tasks_mode_check;
alter table public.provisioned_tasks
  add constraint provisioned_tasks_mode_check check (mode in ('live', 'manual', 'ongoing'));

-- The admin routines, switched over (Brendan, 2026-12-04). December keeps the
-- dated tasks it already has; January is the first month on the new task.
update public.retainer_recurring_services r
set is_ongoing = true
from public.services s
where s.id = r.service_id
  and (s.name like 'Schools Account Owner%'
    or s.name in ('Daily Stand Up', 'Monday Status Prep', 'Bi-Weekly Catch Up Meeting'));
