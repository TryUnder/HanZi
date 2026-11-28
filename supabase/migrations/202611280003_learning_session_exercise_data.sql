
-- =========================================================
-- HanZi: learning session exercise data
--
-- Stores exercise-specific persistent data.
-- Flashcard sessions use this column to preserve their queue
-- and progress across application restarts.
-- =========================================================

-- ---------------------------------------------------------
-- Exercise data
-- ---------------------------------------------------------

alter table public.learning_sessions
    add column if not exists exercise_data jsonb;

alter table public.learning_sessions
    add constraint learning_sessions_exercise_data
    check (
        exercise_data is null
        or jsonb_typeof(exercise_data) = 'object'
    );

-- ---------------------------------------------------------
-- Explicit column privileges
-- ---------------------------------------------------------

-- The original migration grants UPDATE only on:
-- status, completed_at and completed_items.
-- Add permission for the new exercise_data column.
-- Existing column-level permissions remain unchanged.

grant update (exercise_data)
on public.learning_sessions
to authenticated;
