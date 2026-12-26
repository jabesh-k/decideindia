-- Run once in a dedicated Supabase project. Application access is server-only.
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;
set search_path = public,extensions;
create schema if not exists di;
revoke all on schema di from public,anon,authenticated;
create table if not exists di.meta (id boolean primary key check(id), rev bigint not null default 0);
insert into di.meta(id) values (true) on conflict do nothing;
create table if not exists di.entities (
 city text not null check(city in ('chennai','mumbai','bengaluru','kolkata','delhi')),kind text not null check(kind in ('workspace','users','ballots','projects','comments','threads','reports')),
 key text not null, body jsonb not null, changed timestamptz not null default now(),
 primary key(city,kind,key)
);
create index if not exists di_fts on di.entities using gin(to_tsvector('simple',coalesce(body->>'title','')||' '||coalesce(body->>'plan',''))) where kind='projects';
create index if not exists di_trgm on di.entities using gin((body->>'title') gin_trgm_ops) where kind='projects';
create index if not exists di_geo on di.entities using gist((st_setsrid(st_makepoint((body->>'lng')::float8,(body->>'lat')::float8),4326)::geography)) where kind='projects';
create table if not exists di.limits (bucket text primary key,hits int,expires timestamptz);
alter table di.entities enable row level security;
alter table di.meta enable row level security;
alter table di.limits enable row level security;
revoke all on all tables in schema di from public,anon,authenticated;

create or replace function public.di_limit(k text,cap integer) returns boolean language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 delete from di.limits where expires<now();
 insert into di.limits values(k,1,now()+interval '1 minute') on conflict(bucket) do update set hits=di.limits.hits+1 returning hits into n;
 return n<=cap;
end $$;
create or replace function public.di_read() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('rev',rev,'rows',coalesce((select jsonb_agg(jsonb_build_object('city',city,'kind',kind,'key',key,'body',body)) from di.entities),'[]'::jsonb)) from di.meta where id;
$$;
create or replace function public.di_commit(expected bigint,changes jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare
 v bigint; r jsonb; x jsonb; b jsonb; total int; pair record; uid text; metro text;
begin
 select rev into v from di.meta where id for update;
 if v is distinct from expected then return false; end if;

 for x in select value from jsonb_array_elements(changes) loop
  b:=x->'body';metro:=coalesce(x->>'city','chennai');
  if x->>'kind'='ballots' then
   select body->'round' into r from di.entities where city=metro and kind='workspace' and key='main';
   uid:=split_part(x->>'key','_',2);
   if r is null or b='null'::jsonb or (r->>'closed')::boolean or (r->>'deadline')::bigint<=extract(epoch from clock_timestamp())*1000 or
     (x->>'key') is distinct from ((r->>'start')||'_'||uid) or b->>'cycle' is distinct from r->>'start' or
     not exists(select from di.entities where city=metro and kind='users' and key=uid and (body->>'eligible')::boolean and not coalesce((body->>'disable')::boolean,false)) or jsonb_typeof(b->'votes') is distinct from 'object' then
     raise exception 'ineligible ballot'; end if;
   total:=0;
   for pair in select * from jsonb_each(b->'votes') loop
    if not ((r->'ids') ? pair.key) or jsonb_typeof(pair.value)<>'number' or pair.value::text !~ '^([1-9]|10)$' then raise exception 'invalid allocation';end if;
    total:=total+((pair.value::text)::int)^2;
   end loop;
   if total>100 then raise exception 'credit limit'; end if;
  end if;
  if b='null'::jsonb then
   delete from di.entities where city=metro and kind=x->>'kind' and key=x->>'key';
  else
   insert into di.entities(city,kind,key,body) values(metro,x->>'kind',x->>'key',b)
   on conflict(city,kind,key) do update set body=excluded.body,changed=now();
  end if;
 end loop;
 update di.meta set rev=rev+1 where id;
 return true;
end $$;
revoke execute on function public.di_read(),public.di_commit(bigint,jsonb),public.di_limit(text,int) from public,anon,authenticated;
grant execute on function public.di_read(),public.di_commit(bigint,jsonb),public.di_limit(text,int) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('civic-media','civic-media',false,3000000,array['image/webp','application/pdf'])
 on conflict(id) do nothing;
