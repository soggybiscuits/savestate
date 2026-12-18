-- Local reference data only. No fake download counts or approved files.
insert into public.platforms (id, label) values
  ('pc', 'PC'), ('ps4', 'PS4'), ('ps5', 'PS5'), ('xbox', 'Xbox')
on conflict (id) do nothing;
