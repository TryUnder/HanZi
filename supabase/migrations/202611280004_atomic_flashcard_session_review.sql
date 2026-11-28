
-- =========================================================
-- HanZi: atomic flashcard session review
--
-- Atomically:
-- 1. Updates the FSRS scheduling state.
-- 2. Appends the learning history record.
-- 3. Marks the queue entry as completed.
-- 4. Updates learning session progress.
--
-- Supports safe retries of an identical review.
-- =========================================================

drop function if exists public.review_flashcard(jsonb, jsonb);

create or replace function public.review_flashcard(
    p_flashcard jsonb,
    p_learning_record jsonb,
    p_session_id uuid,
    p_expected_updated_at timestamptz
)
returns void
language plpgsql
security invoker
set search_path to ''
as $function$
declare
    v_user_id uuid := auth.uid();

    v_card_id uuid;
    v_record_id uuid;

    v_item_kind text;
    v_item_id text;
    v_direction text;

    v_record_item_kind text;
    v_record_item_id text;
    v_record_activity text;
    v_record_type text;
    v_record_rating text;
    v_record_direction text;
    v_record_mode text;
    v_record_session_id uuid;

    v_occurred_at timestamptz;
    v_existing_record jsonb;

    v_card_updated_at timestamptz;
    v_session public.learning_sessions%rowtype;

    v_scheduler jsonb;

    v_cards jsonb;
    v_updated_cards jsonb;

    v_matching_cards integer;
    v_queue_count integer;
    v_queue_distinct_count integer;
    v_queue_completed_count integer;

    v_completed_items integer;
begin
    -- Authentication

    if v_user_id is null then
        raise exception 'Authentication required.'
            using errcode = '42501';
    end if;

    -- Payload validation

    if jsonb_typeof(p_flashcard) is distinct from 'object'
        or jsonb_typeof(p_learning_record) is distinct from 'object'
        or p_session_id is null
        or p_expected_updated_at is null
    then
        raise exception 'Invalid review payload.'
            using errcode = '22023';
    end if;

    if jsonb_typeof(p_flashcard -> 'item') is distinct from 'object'
        or jsonb_typeof(p_flashcard -> 'scheduler') is distinct from 'object'
        or jsonb_typeof(p_learning_record -> 'item') is distinct from 'object'
        or jsonb_typeof(p_learning_record -> 'details') is distinct from 'object'
    then
        raise exception 'Invalid review payload structure.'
            using errcode = '22023';
    end if;

    v_scheduler := p_flashcard -> 'scheduler';

    v_card_id :=
        nullif(v_scheduler ->> 'cardId', '')::uuid;

    v_record_id :=
        nullif(p_learning_record ->> 'id', '')::uuid;

    v_item_kind := p_flashcard -> 'item' ->> 'kind';
    v_item_id := p_flashcard -> 'item' ->> 'id';
    v_direction := p_flashcard ->> 'direction';

    v_record_item_kind := p_learning_record -> 'item' ->> 'kind';
    v_record_item_id := p_learning_record -> 'item' ->> 'id';
    v_record_activity := p_learning_record ->> 'activity';
    v_record_type := p_learning_record ->> 'recordType';

    v_record_rating := p_learning_record -> 'details' ->> 'rating';
    v_record_direction := p_learning_record -> 'details' ->> 'direction';
    v_record_mode := p_learning_record -> 'details' ->> 'mode';

    v_record_session_id :=
        nullif(p_learning_record -> 'details' ->> 'sessionId', '')::uuid;

    if v_card_id is null
        or v_record_id is null
        or v_item_kind is null
        or v_item_kind not in ('character', 'vocabulary')
        or nullif(trim(v_item_id), '') is null
        or v_direction is null
        or v_direction not in (
            'chinese-to-meaning',
            'meaning-to-chinese'
        )
    then
        raise exception 'Invalid flashcard identity.'
            using errcode = '22023';
    end if;

    if v_record_type is distinct from 'attempt'
        or v_record_activity is distinct from 'flashcard'
        or v_record_item_kind is distinct from v_item_kind
        or v_record_item_id is distinct from v_item_id
        or v_record_direction is distinct from v_direction
        or v_record_mode is distinct from 'my-learning'
        or v_record_session_id is distinct from p_session_id
    then
        raise exception 'Learning record does not match the flashcard session.'
            using errcode = '22023';
    end if;

    if v_record_rating is null
        or v_record_rating not in ('again', 'hard', 'good', 'easy')
    then
        raise exception 'Invalid flashcard rating.'
            using errcode = '22023';
    end if;

    if jsonb_typeof(p_learning_record -> 'occurredAt')
        is distinct from 'string'
        or nullif(trim(p_learning_record ->> 'occurredAt'), '') is null
    then
        raise exception 'Invalid learning record timestamp.'
            using errcode = '22023';
    end if;

    v_occurred_at :=
        (p_learning_record ->> 'occurredAt')::timestamptz;

    -- Scheduler validation

    if not (v_scheduler ? 'lastReviewAt')
        or jsonb_typeof(v_scheduler -> 'cardId') is distinct from 'string'
        or jsonb_typeof(v_scheduler -> 'stability') is distinct from 'number'
        or jsonb_typeof(v_scheduler -> 'stabilityFast') is distinct from 'number'
        or jsonb_typeof(v_scheduler -> 'difficulty') is distinct from 'number'
        or jsonb_typeof(v_scheduler -> 'state') is distinct from 'number'
        or jsonb_typeof(v_scheduler -> 'scheduleStatus') is distinct from 'string'
        or jsonb_typeof(v_scheduler -> 'dueAt') is distinct from 'string'
        or jsonb_typeof(v_scheduler -> 'lastReviewAt')
            not in ('string', 'null')
        or jsonb_typeof(v_scheduler -> 'reps') is distinct from 'number'
        or jsonb_typeof(v_scheduler -> 'lapses') is distinct from 'number'
        or jsonb_typeof(v_scheduler -> 'scheduledDays') is distinct from 'number'
        or jsonb_typeof(v_scheduler -> 'learningStep') is distinct from 'number'
    then
        raise exception 'Invalid flashcard scheduler data.'
            using errcode = '22023';
    end if;

    if v_scheduler ->> 'cardId' is distinct from v_card_id::text
        or nullif(trim(v_scheduler ->> 'scheduleStatus'), '') is null
        or (v_scheduler ->> 'stability')::numeric < 0
        or (v_scheduler ->> 'stabilityFast')::numeric < 0
        or (v_scheduler ->> 'difficulty')::numeric < 0
        or (v_scheduler ->> 'state')::numeric not between 0 and 3
        or (v_scheduler ->> 'state')::numeric <>
            trunc((v_scheduler ->> 'state')::numeric)
        or (v_scheduler ->> 'reps')::numeric < 0
        or (v_scheduler ->> 'lapses')::numeric < 0
        or (v_scheduler ->> 'scheduledDays')::numeric < 0
        or (v_scheduler ->> 'learningStep')::numeric < 0
        or (v_scheduler ->> 'reps')::numeric <>
            trunc((v_scheduler ->> 'reps')::numeric)
        or (v_scheduler ->> 'lapses')::numeric <>
            trunc((v_scheduler ->> 'lapses')::numeric)
        or (v_scheduler ->> 'scheduledDays')::numeric <>
            trunc((v_scheduler ->> 'scheduledDays')::numeric)
        or (v_scheduler ->> 'learningStep')::numeric <>
            trunc((v_scheduler ->> 'learningStep')::numeric)
    then
        raise exception 'Invalid flashcard scheduler values.'
            using errcode = '22023';
    end if;

    perform (v_scheduler ->> 'dueAt')::timestamptz;

    if jsonb_typeof(v_scheduler -> 'lastReviewAt') = 'string' then
        perform (v_scheduler ->> 'lastReviewAt')::timestamptz;
    end if;

    -- Lock the session.

    select *
    into v_session
    from public.learning_sessions
    where id = p_session_id
      and user_id = v_user_id
    for update;

    if not found then
        raise exception 'Learning session not found or inaccessible.'
            using errcode = 'P0002';
    end if;

    -- Idempotency check.
    -- Must precede active-session and pending-queue checks.

    select record_data
    into v_existing_record
    from public.learning_records
    where id = v_record_id
      and user_id = v_user_id;

    if found then
        if v_existing_record is distinct from p_learning_record then
            raise exception 'Learning record ID conflict.'
                using errcode = '23505';
        end if;

        return;
    end if;

    -- Session validation

    if v_session.exercise_type is distinct from 'flashcards'
        or v_session.status is distinct from 'in-progress'
    then
        raise exception 'Flashcard session is not active.'
            using errcode = '22023';
    end if;

    if v_session.total_items <= 0
        or v_session.completed_items < 0
        or v_session.completed_items > v_session.total_items
    then
        raise exception 'Invalid flashcard session progress.'
            using errcode = '22023';
    end if;

    if jsonb_typeof(v_session.exercise_data) is distinct from 'object'
        or v_session.exercise_data #>> '{flashcards,mode}'
            is distinct from 'my-learning'
    then
        raise exception 'Invalid flashcard session data.'
            using errcode = '22023';
    end if;

    v_cards := v_session.exercise_data #> '{flashcards,cards}';

    if jsonb_typeof(v_cards) is distinct from 'array' then
        raise exception 'Invalid flashcard session queue.'
            using errcode = '22023';
    end if;

    -- Validate every queue entry.

    if exists (
        select 1
        from jsonb_array_elements(v_cards) as entry(value)
        where jsonb_typeof(entry.value) is distinct from 'object'
            or jsonb_typeof(entry.value -> 'item')
                is distinct from 'object'
            or nullif(trim(entry.value ->> 'flashcardId'), '') is null
            or coalesce(
                entry.value -> 'item' ->> 'kind',
                ''
            ) not in ('character', 'vocabulary')
            or nullif(trim(entry.value -> 'item' ->> 'id'), '') is null
            or coalesce(
                entry.value ->> 'direction',
                ''
            ) not in (
                'chinese-to-meaning',
                'meaning-to-chinese'
            )
            or coalesce(
                entry.value ->> 'status',
                ''
            ) not in ('pending', 'completed')
    ) then
        raise exception 'Flashcard session queue contains an invalid entry.'
            using errcode = '22023';
    end if;

    -- Validate queue size, uniqueness and progress.

    select
        count(*)::integer,
        count(distinct entry.value ->> 'flashcardId')::integer,
        count(*) filter (
            where entry.value ->> 'status' = 'completed'
        )::integer
    into
        v_queue_count,
        v_queue_distinct_count,
        v_queue_completed_count
    from jsonb_array_elements(v_cards) as entry(value);

    if v_queue_count <> v_session.total_items
        or v_queue_distinct_count <> v_queue_count
        or v_queue_completed_count <> v_session.completed_items
    then
        raise exception 'Flashcard session queue is inconsistent.'
            using errcode = '22023';
    end if;

    -- Exactly one matching pending card must exist.

    select count(*)::integer
    into v_matching_cards
    from jsonb_array_elements(v_cards) as entry(value)
    where entry.value ->> 'flashcardId' = v_card_id::text
      and entry.value -> 'item' ->> 'kind' = v_item_kind
      and entry.value -> 'item' ->> 'id' = v_item_id
      and entry.value ->> 'direction' = v_direction
      and entry.value ->> 'status' = 'pending';

    if v_matching_cards <> 1 then
        raise exception 'Flashcard is not pending in this session.'
            using errcode = '22023';
    end if;

    -- Lock flashcard and verify optimistic concurrency.

    select updated_at
    into v_card_updated_at
    from public.flashcards
    where user_id = v_user_id
      and id = v_card_id
      and item_kind = v_item_kind
      and item_id = v_item_id
      and direction = v_direction
    for update;

    if not found then
        raise exception 'Flashcard not found or inaccessible.'
            using errcode = 'P0002';
    end if;

    if v_card_updated_at is distinct from p_expected_updated_at then
        raise exception 'Flashcard was modified by another review.'
            using errcode = '40001';
    end if;

    -- Update FSRS scheduler state.

    update public.flashcards
    set scheduler = v_scheduler
    where user_id = v_user_id
      and id = v_card_id;

    -- Append learning history record.

    insert into public.learning_records (
        id,
        record_type,
        activity,
        item_kind,
        item_id,
        occurred_at,
        record_data
    )
    values (
        v_record_id,
        'attempt',
        'flashcard',
        v_item_kind,
        v_item_id,
        v_occurred_at,
        p_learning_record
    );

    -- Mark queue entry as completed.

    select jsonb_agg(
        case
            when entry.value ->> 'flashcardId' = v_card_id::text
                then jsonb_set(
                    entry.value,
                    '{status}',
                    '"completed"'::jsonb
                )
            else entry.value
        end
        order by entry.ordinality
    )
    into v_updated_cards
    from jsonb_array_elements(v_cards)
        with ordinality as entry(value, ordinality);

    v_completed_items := v_session.completed_items + 1;

    -- Update session progress.

    update public.learning_sessions
    set
        exercise_data = jsonb_set(
            v_session.exercise_data,
            '{flashcards,cards}',
            v_updated_cards
        ),
        completed_items = v_completed_items,
        status = case
            when v_completed_items = v_session.total_items
                then 'completed'
            else 'in-progress'
        end,
        completed_at = case
            when v_completed_items = v_session.total_items
                then v_occurred_at
            else null
        end
    where id = p_session_id
      and user_id = v_user_id;
end;
$function$;

-- =========================================================
-- Function privileges
-- =========================================================

revoke all
on function public.review_flashcard(
    jsonb,
    jsonb,
    uuid,
    timestamptz
)
from public, anon;

grant execute
on function public.review_flashcard(
    jsonb,
    jsonb,
    uuid,
    timestamptz
)
to authenticated;
