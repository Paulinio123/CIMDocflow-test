-- Disable the automatic cron job since we're now using manual export
SELECT cron.unschedule('auto-export-docflowuit');