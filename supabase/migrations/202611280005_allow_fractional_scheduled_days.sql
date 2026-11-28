do $migration$
declare
    v_function_definition text;
    v_old_condition text;
    v_new_condition text;
    v_occurrences integer;
begin
    v_function_definition := pg_get_functiondef(
        'public.review_flashcard(jsonb,jsonb,uuid,timestamp with time zone)'::regprocedure
    );

    v_old_condition := $old$
        or (v_scheduler ->> 'scheduledDays')::numeric <>
            trunc((v_scheduler ->> 'scheduledDays')::numeric)
$old$;

    v_new_condition := '';

    v_occurrences := (
        length(v_function_definition)
        - length(replace(v_function_definition, v_old_condition, ''))
    ) / length(v_old_condition);

    if v_occurrences <> 1 then
        raise exception
            'Expected exactly one scheduledDays integer validation, found %.',
            v_occurrences;
    end if;

    execute replace(
        v_function_definition,
        v_old_condition,
        v_new_condition
    );
end;
$migration$;