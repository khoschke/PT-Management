-- Google Drive copies of verified documents (Karl and Georgio, 9 Dec 2026).
--
-- When a document is verified, the portal copies it into the trainer's folder
-- in the gym's shared drive ("PT's / [Trainer] / Certifications / ..."). See
-- src/lib/drive/. These columns record where each copy went, so a file is
-- copied once, and why a copy failed, so the daily cron can retry it.
--
-- One-way and add-only: the portal never moves, renames or deletes anything
-- in the Drive, and the portal's own copy stays the master.
--
-- Rows that share one stored file (First Aid and CPR on one certificate)
-- share one Drive copy, so they carry the same drive_file_id.

alter table trainer_documents add column if not exists drive_file_id text;
alter table trainer_documents add column if not exists drive_synced_at timestamptz;
alter table trainer_documents add column if not exists drive_sync_error text
  check (length(drive_sync_error) <= 500);

-- What the daily catch-up looks for.
create index if not exists trainer_documents_drive_pending_idx
  on trainer_documents (trainer_id, file_path)
  where status = 'verified' and drive_file_id is null;
