
-- =========================================================
-- HanZi: atomic flashcard review
--
-- Updates the FSRS scheduling state and appends the
-- corresponding learning record in a single transaction.
-- =========================================================

create or replace function public.review_flashcard(
    p_flashcard jsonb,
    p_learning_record jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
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

    v_occurred_at timestamptz;
    v_existing_record jsonb;
    v_updated_id uuid;
begin
    -- -----------------------------------------------------
    -- Authentication
    -- -----------------------------------------------------

    if v_user_id is null then
        raise exception 'Authentication required.'
            using errcode = '42501';
    end if;

    -- -----------------------------------------------------
    -- Payload validation
    -- -----------------------------------------------------

    if jsonb_typeof(p_flashcard) <> 'object'
        or jsonb_typeof(p_learning_record) <> 'object'
    then
        raise exception 'Invalid review payload.'
            using errcode = '22023';
    end if;

    v_card_id :=
        nullif(p_flashcard -> 'scheduler' ->> 'cardId', '')::uuid;

    v_record_id :=
        nullif(p_learning_record ->> 'id', '')::uuid;

    v_item_kind :=
        p_flashcard -> 'item' ->> 'kind';

    v_item_id :=
        p_flashcard -> 'item' ->> 'id';

    v_direction :=
        p_flashcard ->> 'direction';

    v_record_item_kind :=
        p_learning_record -> 'item' ->> 'kind';

    v_record_item_id :=
        p_learning_record -> 'item' ->> 'id';

    v_record_activity :=
        p_learning_record ->> 'activity';

    v_record_type :=
        p_learning_record ->> 'recordType';

    if v_card_id is null
        or v_record_id is null
        or v_item_kind not in ('character', 'vocabulary')
        or nullif(trim(v_item_id), '') is null
        or v_direction not in (
            'chinese-to-meaning',
            'meaning-to-chinese'
        )
    then
        raise exception 'Invalid flashcard identity.'
            using errcode = '22023';
    end if;

    if v_record_type <> 'attempt'
        or v_record_activity <> 'flashcard'
        or v_record_item_kind <> v_item_kind
        or v_record_item_id <> v_item_id
    then
        raise exception 'Learning record does not match the flashcard.'
            using errcode = '22023';
    end if;

    if p_learning_record -> 'details' ->> 'rating'
        not in ('again', 'hard', 'good', 'easy')
    then
        raise exception 'Invalid flashcard rating.'
            using errcode = '22023';
    end if;

    if p_flashcard -> 'scheduler' ->> 'cardId'
        <> v_card_id::text
    then
        raise exception 'Scheduler card ID mismatch.'
            using errcode = '22023';
    end if;

    v_occurred_at :=
        (p_learning_record ->> 'occurredAt')::timestamptz;

    -- -----------------------------------------------------
    -- Update existing flashcard
    -- -----------------------------------------------------

    update public.flashcards
    set scheduler = p_flashcard -> 'scheduler'
    where user_id = v_user_id
      and id = v_card_id
      and item_kind = v_item_kind
      and item_id = v_item_id
      and direction = v_direction
    returning id into v_updated_id;

    if v_updated_id is null then
        raise exception 'Flashcard not found or inaccessible.'
            using errcode = 'P0002';
    end if;

    -- -----------------------------------------------------
    -- Append learning record
    -- -----------------------------------------------------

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
    )
    on conflict (id) do nothing;

    -- -----------------------------------------------------
    -- Idempotency verification
    -- -----------------------------------------------------

    select record_data
    into v_existing_record
    from public.learning_records
    where id = v_record_id
      and user_id = v_user_id;

    if v_existing_record is null
        or v_existing_record is distinct from p_learning_record
    then
        raise exception 'Learning record ID conflict.'
            using errcode = '23505';
    end if;
end;
$$;

-- ---------------------------------------------------------
-- Function privileges
-- ---------------------------------------------------------

revoke all
on function public.review_flashcard(jsonb, jsonb)
from public, anon, authenticated;

grant execute
on function public.review_flashcard(jsonb, jsonb)
to authenticated;
