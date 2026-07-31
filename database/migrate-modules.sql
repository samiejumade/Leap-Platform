-- ============================================================================
-- Leap Platform — Schema Migration: Modules & Chapters
-- Run: psql -U postgres -d metalearn -f database/migrate-modules.sql
-- ============================================================================

-- ─── New ENUMs ───────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE chapter_content_type AS ENUM ('video', 'article', 'ppt', 'quiz');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ─── TABLE: modules ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS modules (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id       UUID        NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title           VARCHAR(500) NOT NULL,
    description     TEXT,
    order_index     INTEGER     NOT NULL DEFAULT 1,
    passing_score   INTEGER     NOT NULL DEFAULT 70,   -- % needed on quiz to pass
    is_published    BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(course_id, order_index)
);

CREATE INDEX IF NOT EXISTS idx_modules_course ON modules(course_id);

-- ─── TABLE: chapters (replaces/extends lessons) ───────────────────────────────
CREATE TABLE IF NOT EXISTS chapters (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    module_id       UUID        NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    title           VARCHAR(500) NOT NULL,
    content_type    chapter_content_type NOT NULL DEFAULT 'video',
    -- Video
    video_url       TEXT,                  -- YouTube/Vimeo embed URL or uploaded path
    video_duration  INTEGER     DEFAULT 0, -- seconds
    -- Article / PPT
    article_content TEXT,                  -- HTML/Markdown content
    ppt_url         TEXT,                  -- uploaded PPT/PDF URL
    -- Quiz (stored inline as JSONB for simplicity)
    -- Format: [{ "question": "...", "options": ["A","B","C","D"], "correct": "A", "explanation": "..." }]
    quiz_questions  JSONB,
    -- Meta
    order_index     INTEGER     NOT NULL DEFAULT 1,
    duration_minutes INTEGER    DEFAULT 0,
    is_free_preview BOOLEAN     NOT NULL DEFAULT FALSE,
    is_published    BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(module_id, order_index)
);

CREATE INDEX IF NOT EXISTS idx_chapters_module ON chapters(module_id);

-- ─── TABLE: chapter_progress ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chapter_progress (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    enrollment_id   UUID        NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    chapter_id      UUID        NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    is_completed    BOOLEAN     NOT NULL DEFAULT FALSE,
    completed_at    TIMESTAMPTZ,
    time_spent_secs INTEGER     DEFAULT 0,
    quiz_score      INTEGER,               -- null if not a quiz chapter
    quiz_passed     BOOLEAN,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(enrollment_id, chapter_id)
);

CREATE INDEX IF NOT EXISTS idx_chaprogress_enrollment ON chapter_progress(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_chaprogress_chapter    ON chapter_progress(chapter_id);

-- ─── TABLE: module_completions ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS module_completions (
    id               UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    enrollment_id    UUID        NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    module_id        UUID        NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    quiz_score       INTEGER,
    completed_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    certificate_id   UUID        REFERENCES certificates(id),
    UNIQUE(enrollment_id, module_id)
);

CREATE INDEX IF NOT EXISTS idx_modcomp_enrollment ON module_completions(enrollment_id);

-- ─── Add module_id to certificates (nullable — null = full course cert) ──────
DO $$ BEGIN
  ALTER TABLE certificates ADD COLUMN module_id UUID REFERENCES modules(id);
EXCEPTION WHEN duplicate_column THEN null; END $$;

-- ─── Add tag/category fields to courses ──────────────────────────────────────
DO $$ BEGIN
  ALTER TABLE courses ADD COLUMN what_you_learn JSONB DEFAULT '[]';
EXCEPTION WHEN duplicate_column THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE courses ADD COLUMN requirements JSONB DEFAULT '[]';
EXCEPTION WHEN duplicate_column THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE courses ADD COLUMN language VARCHAR(50) DEFAULT 'English';
EXCEPTION WHEN duplicate_column THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE courses ADD COLUMN total_students INTEGER DEFAULT 0;
EXCEPTION WHEN duplicate_column THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE courses ADD COLUMN rating DECIMAL(3,2) DEFAULT 0.0;
EXCEPTION WHEN duplicate_column THEN null; END $$;

-- ─── Seed: Create modules for each existing course ───────────────────────────
DO $$
DECLARE
  course_rec RECORD;
  mod_titles TEXT[] := ARRAY[
    'Getting Started & Foundations',
    'Core Concepts & Principles',
    'Practical Application',
    'Advanced Topics & Case Studies',
    'Capstone & Assessment'
  ];
  i INTEGER;
BEGIN
  FOR course_rec IN SELECT id FROM courses LOOP
    FOR i IN 1..5 LOOP
      INSERT INTO modules (course_id, title, order_index, is_published, passing_score)
      VALUES (course_rec.id, mod_titles[i], i, TRUE, 70)
      ON CONFLICT (course_id, order_index) DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- ─── Seed: Add sample chapters to each module ────────────────────────────────
DO $$
DECLARE
  mod_rec RECORD;
BEGIN
  FOR mod_rec IN SELECT id, order_index FROM modules LOOP
    -- Chapter 1: Introduction Video
    INSERT INTO chapters (module_id, title, content_type, video_url, duration_minutes, order_index, is_published)
    VALUES (
      mod_rec.id,
      'Introduction & Overview',
      'video',
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
      5, 1, TRUE
    ) ON CONFLICT (module_id, order_index) DO NOTHING;

    -- Chapter 2: Reading Article
    INSERT INTO chapters (module_id, title, content_type, article_content, duration_minutes, order_index, is_published)
    VALUES (
      mod_rec.id,
      'Key Concepts & Theory',
      'article',
      '<h2>Key Concepts</h2><p>In this chapter you will explore the foundational concepts of this module. Study each section carefully before proceeding to the quiz.</p><h3>Core Principles</h3><ul><li>Principle 1: Understanding the foundation</li><li>Principle 2: Applying concepts in practice</li><li>Principle 3: Evaluating outcomes</li></ul>',
      10, 2, TRUE
    ) ON CONFLICT (module_id, order_index) DO NOTHING;

    -- Chapter 3: Quiz
    INSERT INTO chapters (module_id, title, content_type, quiz_questions, duration_minutes, order_index, is_published)
    VALUES (
      mod_rec.id,
      'Module Quiz',
      'quiz',
      '[
        {"question": "What is the primary purpose of blockchain technology?", "options": ["Storing images", "Decentralized trust and immutability", "Encrypting emails", "Building websites"], "correct": "Decentralized trust and immutability", "explanation": "Blockchain provides a decentralized, immutable ledger that creates trust without a central authority."},
        {"question": "Which consensus mechanism does Hyperledger Besu support?", "options": ["Proof of Work", "QBFT and IBFT2", "Proof of Stake only", "Delegated PoS"], "correct": "QBFT and IBFT2", "explanation": "Hyperledger Besu supports enterprise consensus mechanisms like QBFT and IBFT2 for private networks."},
        {"question": "What does IPFS stand for?", "options": ["Internet Protocol File System", "InterPlanetary File System", "International Public File Storage", "Integrated Peer File Sharing"], "correct": "InterPlanetary File System", "explanation": "IPFS is a distributed peer-to-peer protocol for storing and sharing files in a decentralized network."}
      ]',
      10, 3, TRUE
    ) ON CONFLICT (module_id, order_index) DO NOTHING;
  END LOOP;
END $$;

SELECT 'Migration completed successfully. Modules, chapters, and sample content created.' AS status;
