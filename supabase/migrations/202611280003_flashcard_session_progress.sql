
-- =========================================================
-- HanZi: persistent exercise session data
--
-- Stores resumable exercise state, including the exact
-- flashcard queue and its completion progress.
-- =========================================================

-- ---------------------------------------------------------
-- Exercise data
-- ---------------------------------------------------------

alter table public.learning_sessions
    add column exercise_data jsonb;

alter table public.learning_sessions
    add constraint learning_sessions_exercise_data
    check (
        exercise_data is null
        or jsonb_typeof(exercise_data) = 'object'
    );

comment on column public.learning_sessions.exercise_data is
    'Exercise-specific persistent data. Flashcards store their exact queue and progress here.';

-- ---------------------------------------------------------
-- Explicit column privileges
-- ---------------------------------------------------------

-- The review_flashcard RPC uses SECURITY INVOKER.
-- It therefore needs permission to update exercise_data
-- together with the existing mutable session columns.

grant update (exercise_data)
on public.learning_sessions to authenticated;
