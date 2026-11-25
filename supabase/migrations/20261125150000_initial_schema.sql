CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  picture TEXT,
  google_id TEXT UNIQUE,
  auth_provider TEXT NOT NULL CHECK (auth_provider IN ('email', 'google')),
  password_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS classes (
  id UUID PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  days JSONB NOT NULL DEFAULT '[]'::JSONB,
  schedule TEXT NOT NULL DEFAULT '',
  schedule_by_day JSONB NOT NULL DEFAULT '[]'::JSONB,
  total_classes INTEGER NOT NULL DEFAULT 0,
  max_absences INTEGER,
  min_presence NUMERIC,
  average_grade NUMERIC,
  events JSONB NOT NULL DEFAULT '[]'::JSONB,
  absences INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS classes_user_id_idx ON classes (user_id);

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY,
  user_id TEXT NOT NULL,
  class_id TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  weight NUMERIC,
  grade NUMERIC,
  event_date TEXT NOT NULL DEFAULT '',
  event_time TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT 'red-alert',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS events_user_id_idx ON events (user_id);
CREATE INDEX IF NOT EXISTS events_user_date_idx ON events (user_id, event_date);
CREATE INDEX IF NOT EXISTS events_class_id_idx ON events (class_id);
