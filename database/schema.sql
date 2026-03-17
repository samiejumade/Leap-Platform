-- ============================================================================
-- MetaLearn Certificate Platform — PostgreSQL Database Schema
-- ============================================================================
-- Run with: psql -U postgres -d metalearn -f schema.sql
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────────────────────────────────────
-- ENUM TYPES
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TYPE user_role         AS ENUM ('student', 'instructor', 'admin');
CREATE TYPE enrollment_status AS ENUM ('active', 'completed', 'cancelled', 'paused');
CREATE TYPE content_type      AS ENUM ('video', 'article', 'pdf', 'quiz');
CREATE TYPE cert_status       AS ENUM ('pending', 'generating', 'issued', 'failed', 'revoked');
CREATE TYPE exam_status       AS ENUM ('not_started', 'in_progress', 'passed', 'failed');

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE: users
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE users (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(255) NOT NULL,
    role            user_role   NOT NULL DEFAULT 'student',
    avatar_url      TEXT,
    is_active       BOOLEAN     NOT NULL DEFAULT TRUE,
    email_verified  BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email  ON users(email);
CREATE INDEX idx_users_role   ON users(role);

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE: courses
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE courses (
    id                UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    title             VARCHAR(500) NOT NULL,
    slug              VARCHAR(500) NOT NULL UNIQUE,
    description       TEXT,
    instructor_id     UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    category          VARCHAR(100),
    difficulty        VARCHAR(50) DEFAULT 'beginner',   -- beginner | intermediate | advanced
    thumbnail_url     TEXT,
    duration_hours    INTEGER     DEFAULT 0,
    -- Completion rules: { "min_lesson_pct": 80, "require_exam": true, "min_exam_score": 70 }
    completion_rules  JSONB       NOT NULL DEFAULT '{"min_lesson_pct": 100, "require_exam": true, "min_exam_score": 70}',
    is_published      BOOLEAN     NOT NULL DEFAULT FALSE,
    price             DECIMAL(10,2) DEFAULT 0.00,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_courses_instructor ON courses(instructor_id);
CREATE INDEX idx_courses_category   ON courses(category);
CREATE INDEX idx_courses_published  ON courses(is_published);

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE: lessons
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE lessons (
    id               UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id        UUID        NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title            VARCHAR(500) NOT NULL,
    content_type     content_type NOT NULL DEFAULT 'video',
    content_url      TEXT,
    description      TEXT,
    duration_minutes INTEGER     DEFAULT 0,
    order_index      INTEGER     NOT NULL,
    is_required      BOOLEAN     NOT NULL DEFAULT TRUE,
    is_published     BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(course_id, order_index)
);

CREATE INDEX idx_lessons_course ON lessons(course_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE: enrollments
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE enrollments (
    id            UUID              PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id    UUID              NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id     UUID              NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    status        enrollment_status NOT NULL DEFAULT 'active',
    enrolled_at   TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
    completed_at  TIMESTAMPTZ,
    UNIQUE(student_id, course_id)
);

CREATE INDEX idx_enrollments_student ON enrollments(student_id);
CREATE INDEX idx_enrollments_course  ON enrollments(course_id);
CREATE INDEX idx_enrollments_status  ON enrollments(status);

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE: lesson_progress
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE lesson_progress (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    enrollment_id       UUID        NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    lesson_id           UUID        NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    is_completed        BOOLEAN     NOT NULL DEFAULT FALSE,
    time_spent_seconds  INTEGER     DEFAULT 0,
    completed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(enrollment_id, lesson_id)
);

CREATE INDEX idx_progress_enrollment ON lesson_progress(enrollment_id);
CREATE INDEX idx_progress_completed  ON lesson_progress(enrollment_id, is_completed);

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE: exams  (one per course)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE exams (
    id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id     UUID        NOT NULL REFERENCES courses(id) ON DELETE CASCADE UNIQUE,
    title         VARCHAR(500) NOT NULL,
    description   TEXT,
    passing_score INTEGER     NOT NULL DEFAULT 70,   -- percentage
    max_attempts  INTEGER     NOT NULL DEFAULT 3,
    time_limit_minutes INTEGER DEFAULT 60,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exams_course ON exams(course_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE: exam_questions
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE exam_questions (
    id              UUID    PRIMARY KEY DEFAULT uuid_generate_v4(),
    exam_id         UUID    NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    question_text   TEXT    NOT NULL,
    -- options: [{ "id": "a", "text": "..." }, ...]
    options         JSONB   NOT NULL,
    correct_answer  VARCHAR(10) NOT NULL,
    points          INTEGER NOT NULL DEFAULT 1,
    order_index     INTEGER NOT NULL
);

CREATE INDEX idx_questions_exam ON exam_questions(exam_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE: exam_results
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE exam_results (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    exam_id         UUID        NOT NULL REFERENCES exams(id),
    enrollment_id   UUID        NOT NULL REFERENCES enrollments(id),
    student_id      UUID        NOT NULL REFERENCES users(id),
    -- answers: { "questionId": "selectedOptionId" }
    answers         JSONB       NOT NULL,
    score           INTEGER     NOT NULL,       -- percentage score
    passed          BOOLEAN     NOT NULL,
    attempt_number  INTEGER     NOT NULL DEFAULT 1,
    status          exam_status NOT NULL DEFAULT 'passed',
    completed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_results_enrollment ON exam_results(enrollment_id);
CREATE INDEX idx_results_student    ON exam_results(student_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE: certificates
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE certificates (
    id                    UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    certificate_id        VARCHAR(100) NOT NULL UNIQUE,  -- CERT-{YEAR}-{NANOID}
    student_id            UUID        NOT NULL REFERENCES users(id),
    course_id             UUID        NOT NULL REFERENCES courses(id),
    enrollment_id         UUID        NOT NULL REFERENCES enrollments(id) UNIQUE,
    institution_name      VARCHAR(255) NOT NULL DEFAULT 'MetaLearn Academy',
    ipfs_hash             VARCHAR(255),    -- IPFS CID of the certificate PDF
    blockchain_tx_hash    VARCHAR(100),    -- Besu transaction hash
    blockchain_block_num  BIGINT,
    status                cert_status NOT NULL DEFAULT 'pending',
    issued_at             TIMESTAMPTZ,
    expires_at            TIMESTAMPTZ,     -- NULL = never expires
    metadata              JSONB,           -- extra metadata stored alongside
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(student_id, course_id)
);

CREATE INDEX idx_certs_student        ON certificates(student_id);
CREATE INDEX idx_certs_course         ON certificates(course_id);
CREATE INDEX idx_certs_certificate_id ON certificates(certificate_id);
CREATE INDEX idx_certs_status         ON certificates(status);
CREATE INDEX idx_certs_tx_hash        ON certificates(blockchain_tx_hash);

-- ─────────────────────────────────────────────────────────────────────────────
-- UPDATED_AT TRIGGER (auto-update)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_users
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_updated_at_courses
    BEFORE UPDATE ON courses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_updated_at_certificates
    BEFORE UPDATE ON certificates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- SEED DATA — Demo admin user (password: Admin@123)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO users (email, password_hash, full_name, role, is_active, email_verified)
VALUES (
    'admin@metalearn.io',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCO/qJxkr6tHoqU3qhROHpUwCM5A7oBx.y', -- Admin@123
    'MetaLearn Admin',
    'admin',
    TRUE,
    TRUE
);
