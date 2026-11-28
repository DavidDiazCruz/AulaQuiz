-- =====================================================================
-- AulaQuiz - Esquema relacional inicial (PostgreSQL)
-- =====================================================================

CREATE TABLE roles (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(30) NOT NULL UNIQUE
);

CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    full_name     VARCHAR(120) NOT NULL,
    email         VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    role_id       BIGINT       NOT NULL REFERENCES roles (id),
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    demo          BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_users_email_lower CHECK (email = lower(email))
);

CREATE TABLE categories (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(60)  NOT NULL UNIQUE,
    description VARCHAR(255),
    color       VARCHAR(9)   NOT NULL DEFAULT '#5B5BF0',
    icon        VARCHAR(40)  NOT NULL DEFAULT 'bi-book'
);

CREATE TABLE trivias (
    id            BIGSERIAL PRIMARY KEY,
    title         VARCHAR(150) NOT NULL,
    description   TEXT,
    category_id   BIGINT       REFERENCES categories (id) ON DELETE SET NULL,
    owner_id      BIGINT       NOT NULL REFERENCES users (id),
    status        VARCHAR(20)  NOT NULL DEFAULT 'DRAFT',
    access_code   VARCHAR(8)   UNIQUE,
    allow_retries BOOLEAN      NOT NULL DEFAULT TRUE,
    demo          BOOLEAN      NOT NULL DEFAULT FALSE,
    published_at  TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_trivias_status CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
    CONSTRAINT chk_trivias_published_code CHECK (status <> 'PUBLISHED' OR access_code IS NOT NULL)
);
CREATE INDEX idx_trivias_owner ON trivias (owner_id);
CREATE INDEX idx_trivias_status ON trivias (status);

CREATE TABLE questions (
    id                 BIGSERIAL PRIMARY KEY,
    trivia_id          BIGINT       NOT NULL REFERENCES trivias (id) ON DELETE CASCADE,
    type               VARCHAR(20)  NOT NULL,
    text               VARCHAR(500) NOT NULL,
    time_limit_seconds INT          NOT NULL DEFAULT 20,
    points             INT          NOT NULL DEFAULT 1000,
    position           INT          NOT NULL,
    image_url          VARCHAR(500),
    video_url          VARCHAR(500),
    resource_url       VARCHAR(500),
    explanation        VARCHAR(500),
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_questions_type CHECK (type IN ('MULTIPLE_CHOICE', 'TRUE_FALSE')),
    CONSTRAINT chk_questions_time CHECK (time_limit_seconds BETWEEN 5 AND 300),
    CONSTRAINT chk_questions_points CHECK (points BETWEEN 0 AND 10000),
    CONSTRAINT chk_questions_position CHECK (position >= 0)
);
CREATE INDEX idx_questions_trivia ON questions (trivia_id, position);

CREATE TABLE answer_options (
    id          BIGSERIAL PRIMARY KEY,
    question_id BIGINT       NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    text        VARCHAR(200) NOT NULL,
    correct     BOOLEAN      NOT NULL DEFAULT FALSE,
    position    INT          NOT NULL,
    CONSTRAINT uq_answer_options_id_question UNIQUE (id, question_id),
    -- Como máximo una opción correcta por pregunta (verificado al confirmar la transacción)
    CONSTRAINT ex_answer_options_single_correct
        EXCLUDE USING btree (question_id WITH =) WHERE (correct) DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX idx_answer_options_question ON answer_options (question_id, position);

CREATE TABLE trivia_sessions (
    id                     BIGSERIAL PRIMARY KEY,
    trivia_id              BIGINT      NOT NULL REFERENCES trivias (id),
    host_id                BIGINT      NOT NULL REFERENCES users (id),
    mode                   VARCHAR(20) NOT NULL,
    status                 VARCHAR(20) NOT NULL,
    join_code              VARCHAR(8) UNIQUE,
    current_question_index INT         NOT NULL DEFAULT -1,
    question_open          BOOLEAN     NOT NULL DEFAULT FALSE,
    question_started_at    TIMESTAMPTZ,
    total_questions        INT         NOT NULL,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    started_at             TIMESTAMPTZ,
    ended_at               TIMESTAMPTZ,
    CONSTRAINT chk_sessions_mode CHECK (mode IN ('INDIVIDUAL', 'GROUP')),
    CONSTRAINT chk_sessions_status CHECK (status IN ('WAITING', 'IN_PROGRESS', 'FINISHED', 'CANCELLED')),
    CONSTRAINT chk_sessions_group_code CHECK (mode <> 'GROUP' OR join_code IS NOT NULL),
    CONSTRAINT chk_sessions_total CHECK (total_questions > 0),
    CONSTRAINT chk_sessions_index CHECK (current_question_index >= -1 AND current_question_index < total_questions)
);
CREATE INDEX idx_sessions_trivia ON trivia_sessions (trivia_id);
CREATE INDEX idx_sessions_host ON trivia_sessions (host_id);

CREATE TABLE session_participants (
    id                         BIGSERIAL PRIMARY KEY,
    session_id                 BIGINT      NOT NULL REFERENCES trivia_sessions (id) ON DELETE CASCADE,
    user_id                    BIGINT      NOT NULL REFERENCES users (id),
    nickname                   VARCHAR(60) NOT NULL,
    score                      INT         NOT NULL DEFAULT 0,
    current_question_index     INT         NOT NULL DEFAULT 0,
    current_question_served_at TIMESTAMPTZ,
    joined_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at                TIMESTAMPTZ,
    CONSTRAINT uq_participant_session_user UNIQUE (session_id, user_id),
    CONSTRAINT chk_participant_score CHECK (score >= 0),
    CONSTRAINT chk_participant_index CHECK (current_question_index >= 0)
);
CREATE INDEX idx_participants_user ON session_participants (user_id);

CREATE TABLE participant_answers (
    id                 BIGSERIAL PRIMARY KEY,
    participant_id     BIGINT      NOT NULL REFERENCES session_participants (id) ON DELETE CASCADE,
    question_id        BIGINT      NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    selected_option_id BIGINT,
    correct            BOOLEAN     NOT NULL,
    points_awarded     INT         NOT NULL DEFAULT 0,
    response_time_ms   INT,
    answered_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_answer_participant_question UNIQUE (participant_id, question_id),
    -- La opción elegida debe pertenecer a la misma pregunta
    CONSTRAINT fk_answer_option_same_question FOREIGN KEY (selected_option_id, question_id)
        REFERENCES answer_options (id, question_id) ON DELETE SET NULL (selected_option_id),
    CONSTRAINT chk_answer_points CHECK (points_awarded >= 0),
    CONSTRAINT chk_answer_points_only_if_correct CHECK (correct OR points_awarded = 0),
    CONSTRAINT chk_answer_time CHECK (response_time_ms IS NULL OR response_time_ms >= 0)
);

CREATE TABLE results (
    id               BIGSERIAL PRIMARY KEY,
    participant_id   BIGINT       NOT NULL UNIQUE REFERENCES session_participants (id) ON DELETE CASCADE,
    session_id       BIGINT       NOT NULL REFERENCES trivia_sessions (id) ON DELETE CASCADE,
    user_id          BIGINT       NOT NULL REFERENCES users (id),
    trivia_id        BIGINT       NOT NULL REFERENCES trivias (id),
    score            INT          NOT NULL,
    max_score        INT          NOT NULL,
    correct_count    INT          NOT NULL,
    incorrect_count  INT          NOT NULL,
    unanswered_count INT          NOT NULL,
    total_questions  INT          NOT NULL,
    percentage       NUMERIC(5, 2) NOT NULL,
    duration_seconds INT,
    rank_position    INT,
    completed_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_results_non_negative CHECK (score >= 0 AND max_score >= 0 AND correct_count >= 0
        AND incorrect_count >= 0 AND unanswered_count >= 0 AND total_questions > 0),
    CONSTRAINT chk_results_counts CHECK (correct_count + incorrect_count + unanswered_count = total_questions),
    CONSTRAINT chk_results_score CHECK (score <= max_score),
    CONSTRAINT chk_results_percentage CHECK (percentage BETWEEN 0 AND 100),
    CONSTRAINT chk_results_duration CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
    CONSTRAINT chk_results_rank CHECK (rank_position IS NULL OR rank_position >= 1)
);
CREATE INDEX idx_results_user ON results (user_id, completed_at DESC);
CREATE INDEX idx_results_trivia ON results (trivia_id);
CREATE INDEX idx_results_session ON results (session_id);

-- Datos base obligatorios (no son datos de demostración)
INSERT INTO roles (name) VALUES ('ROLE_ADMIN'), ('ROLE_TEACHER'), ('ROLE_STUDENT');

INSERT INTO categories (name, description, color, icon) VALUES
    ('Matemáticas', 'Aritmética, álgebra, geometría y lógica', '#5B5BF0', 'bi-calculator'),
    ('Ciencias Naturales', 'Biología, química y física', '#10B981', 'bi-flower1'),
    ('Lenguaje', 'Gramática, ortografía y comprensión lectora', '#F59E0B', 'bi-chat-quote'),
    ('Historia', 'Historia universal y local', '#EF4444', 'bi-hourglass-split'),
    ('Geografía', 'Países, capitales y territorios', '#0EA5E9', 'bi-globe-americas'),
    ('Tecnología', 'Informática, programación y cultura digital', '#8B5CF6', 'bi-cpu'),
    ('Inglés', 'Vocabulario y gramática en inglés', '#EC4899', 'bi-translate'),
    ('Cultura General', 'Preguntas variadas de conocimiento general', '#14B8A6', 'bi-lightbulb');
