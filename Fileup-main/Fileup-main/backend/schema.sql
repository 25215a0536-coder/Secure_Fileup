-- Create users table for custom JWT auth (passwords are bcrypt hashes only).
create table if not exists public.app_users (
  id uuid primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- Create encrypted file metadata table.
create table if not exists public.file_metadata (
  id uuid primary key,
  user_id uuid not null,
  original_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null,
  iv_b64 text not null,
  auth_tag_b64 text not null,
  algorithm text not null default 'aes-256-gcm',
  key_salt_b64 text,
  key_iterations integer,
  key_digest text,
  latest_version integer not null default 1,
  created_at timestamptz not null default now()
);

create index if not exists idx_file_metadata_user_id on public.file_metadata(user_id);

-- Migration: add latest_version to existing file_metadata tables (safe to re-run).
alter table public.file_metadata add column if not exists latest_version integer not null default 1;

-- File versions table — stores every version of an uploaded file.
create table if not exists public.file_versions (
  id uuid primary key,
  file_id uuid not null references public.file_metadata(id) on delete cascade,
  version_number integer not null,
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null,
  iv_b64 text not null,
  auth_tag_b64 text not null,
  algorithm text not null default 'aes-256-gcm',
  key_salt_b64 text,
  key_iterations integer,
  key_digest text,
  checksum_hash text,
  upload_date timestamptz not null default now(),
  unique (file_id, version_number)
);

create index if not exists idx_file_versions_file_id on public.file_versions(file_id);

-- If RLS is enabled in your project, service-role backend bypasses policies.
-- For client-side access, keep RLS strict and only allow owner rows.
