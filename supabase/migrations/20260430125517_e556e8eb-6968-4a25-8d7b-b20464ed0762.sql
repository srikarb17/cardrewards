do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'card_overrides'
  ) then
    delete from public.card_overrides a
    using public.card_overrides b
    where a.card_id = b.card_id
      and a.ctid < b.ctid;

    if not exists (
      select 1
      from pg_constraint
      where conname = 'card_overrides_card_id_key'
        and conrelid = 'public.card_overrides'::regclass
    ) then
      alter table public.card_overrides
      add constraint card_overrides_card_id_key unique (card_id);
    end if;
  end if;
end $$;