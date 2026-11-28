
-- =========================================================
-- HanZi: flashcards
-- Persistent FSRS-7 scheduling state.
-- Review history remains in learning_records.
-- =========================================================

create table public.flashcards (
    id uuid primary key,

    user_id uuid not null default auth.uid()
        references auth.users (id) on delete cascade,

    item_kind text not null,
    item_id text not null,

    direction text not null,

    scheduler jsonb not null,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint flashcards_item_kind
        check (item_kind in ('character', 'vocabulary')),

    constraint flashcards_item_id
        check (length(trim(item_id)) > 0),

    constraint flashcards_direction
        check (
            direction in (
                'chinese-to-meaning',
                'meaning-to-chinese'
            )
        ),

    constraint flashcards_scheduler_object
        check (jsonb_typeof(scheduler) = 'object'),

    constraint flashcards_scheduler_required_fields
        check (
            scheduler ?& array[
                'cardId',
                'stability',
                'stabilityFast',
                'difficulty',
                'state',
                'scheduleStatus',
                'dueAt',
                'lastReviewAt',
                'reps',
                'lapses',
                'scheduledDays',
                'learningStep'
            ]
        ),

    constraint flashcards_scheduler_card_id
        check (
            jsonb_typeof(scheduler -> 'cardId') = 'string'
            and length(trim(scheduler ->> 'cardId')) > 0
        ),

    constraint flashcards_scheduler_dates
        check (
            jsonb_typeof(scheduler -> 'dueAt') = 'string'
            and (
                scheduler -> 'lastReviewAt' = 'null'::jsonb
                or jsonb_typeof(scheduler -> 'lastReviewAt') = 'string'
            )
        ),

    constraint flashcards_scheduler_counters
        check (
            jsonb_typeof(scheduler -> 'reps') = 'number'
            and jsonb_typeof(scheduler -> 'lapses') = 'number'
            and jsonb_typeof(scheduler -> 'scheduledDays') = 'number'
            and jsonb_typeof(scheduler -> 'learningStep') = 'number'
        ),

    constraint flashcards_user_item_direction_unique
        unique (user_id, item_kind, item_id, direction)
);

-- ---------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------

create index flashcards_user_due_at_idx
    on public.flashcards (user_id, (scheduler ->> 'dueAt'));

create index flashcards_user_item_idx
    on public.flashcards (user_id, item_kind, item_id);

create index flashcards_user_direction_idx
    on public.flashcards (user_id, direction);

-- ---------------------------------------------------------
-- Updated-at trigger
-- ---------------------------------------------------------

create trigger flashcards_set_updated_at
before update on public.flashcards
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------

alter table public.flashcards enable row level security;

create policy "Users can read their own flashcards"
on public.flashcards
for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Users can create their own flashcards"
on public.flashcards
for insert
to authenticated
with check (user_id = (select auth.uid()));

create policy "Users can update their own flashcards"
on public.flashcards
for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------
-- Explicit table privileges
-- ---------------------------------------------------------

revoke all on public.flashcards from anon, authenticated;

grant select, insert, update
on public.flashcards to authenticated;
