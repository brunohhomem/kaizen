export type Db = {
  exec(sql: string): void;
  run(sql: string, params: unknown[]): void;
  all<T>(sql: string, params: unknown[]): T[];
};

/** One entry per schema version. Never edit an entry that already shipped: add a new one. */
export const MIGRATIONS = [
  `
  CREATE TABLE workout (
    id TEXT PRIMARY KEY NOT NULL,
    key TEXT NOT NULL,
    day TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    finished_at INTEGER,
    stop_reason TEXT,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE TABLE workout_exercise (
    id TEXT PRIMARY KEY NOT NULL,
    workout_id TEXT NOT NULL REFERENCES workout (id),
    position INTEGER NOT NULL,
    slug TEXT NOT NULL,
    sets INTEGER NOT NULL,
    target_kind TEXT NOT NULL,
    target_min INTEGER NOT NULL,
    target_max INTEGER NOT NULL,
    rest_seconds INTEGER NOT NULL,
    skipped INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER,
    UNIQUE (workout_id, position)
  );
  CREATE TABLE set_log (
    id TEXT PRIMARY KEY NOT NULL,
    workout_exercise_id TEXT NOT NULL REFERENCES workout_exercise (id),
    set_index INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    load_kg REAL,
    effort TEXT NOT NULL,
    logged_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER,
    UNIQUE (workout_exercise_id, set_index)
  );
  CREATE TABLE pain_log (
    id TEXT PRIMARY KEY NOT NULL,
    region TEXT NOT NULL,
    level INTEGER NOT NULL,
    exercise_slug TEXT,
    day TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE TABLE cardio_log (
    id TEXT PRIMARY KEY NOT NULL,
    day TEXT NOT NULL,
    kind TEXT NOT NULL,
    minutes INTEGER,
    rounds INTEGER,
    source TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE TABLE measurement (
    id TEXT PRIMARY KEY NOT NULL,
    day TEXT NOT NULL,
    weight_kg REAL NOT NULL,
    waist_cm REAL NOT NULL,
    hip_cm REAL,
    chest_cm REAL,
    arm_cm REAL,
    thigh_cm REAL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  `,
  `
  CREATE TABLE setting (
    id TEXT PRIMARY KEY NOT NULL,
    key TEXT NOT NULL UNIQUE,
    value INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE TABLE daily_steps (
    id TEXT PRIMARY KEY NOT NULL,
    day TEXT NOT NULL UNIQUE,
    steps INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  ALTER TABLE measurement ADD COLUMN arm_right_cm REAL;
  ALTER TABLE measurement ADD COLUMN arm_left_cm REAL;
  ALTER TABLE measurement ADD COLUMN forearm_right_cm REAL;
  ALTER TABLE measurement ADD COLUMN forearm_left_cm REAL;
  ALTER TABLE measurement ADD COLUMN thigh_right_cm REAL;
  ALTER TABLE measurement ADD COLUMN thigh_left_cm REAL;
  ALTER TABLE cardio_log ADD COLUMN started_at INTEGER;
  ALTER TABLE cardio_log ADD COLUMN ended_at INTEGER;
  ALTER TABLE cardio_log ADD COLUMN distance_m REAL;
  CREATE TABLE walk_segment (
    id TEXT PRIMARY KEY NOT NULL,
    cardio_id TEXT NOT NULL REFERENCES cardio_log (id),
    started_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    ended_at INTEGER,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE TABLE walk_point (
    id TEXT PRIMARY KEY NOT NULL,
    segment_id TEXT NOT NULL REFERENCES walk_segment (id),
    at INTEGER NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    accuracy REAL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE INDEX walk_point_segment ON walk_point (segment_id, at);
  `,
];

export function transaction(db: Db, work: () => void): void {
  db.exec("BEGIN");
  try {
    work();
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function migrate(db: Db): void {
  const version = db.all<{ user_version: number }>("PRAGMA user_version", [])[0]?.user_version ?? 0;
  for (let next = version; next < MIGRATIONS.length; next++) {
    transaction(db, () => {
      db.exec(MIGRATIONS[next]!);
      db.exec(`PRAGMA user_version = ${next + 1}`);
    });
  }
}
