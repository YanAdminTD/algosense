-- ============================================================
-- AlgoSense Trading MVP — Initial Schema
-- Run in: Supabase Dashboard → SQL Editor
-- Or via: supabase db push
-- ============================================================

-- Extensions
create extension if not exists "uuid-ossp";

-- Enums
create type signal_direction as enum ('BUY', 'SELL', 'WAIT');
create type signal_status    as enum ('active', 'triggered', 'expired', 'invalidated');
create type trade_direction  as enum ('BUY', 'SELL');
create type trade_result     as enum ('win', 'loss', 'breakeven', 'open');
create type trade_symbol     as enum ('XAUUSD', 'EURUSD', 'BTCUSD', 'NAS100');

-- ─── PROFILES ────────────────────────────────────────────────────────────────
create table public.profiles (
  id               uuid        primary key references auth.users(id) on delete cascade,
  email            text        not null,
  account_balance  numeric     not null default 10000 check (account_balance >= 0),
  risk_percent     numeric     not null default 1.0   check (risk_percent > 0 and risk_percent <= 10),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute procedure public.set_updated_at();

-- ─── SIGNALS ─────────────────────────────────────────────────────────────────
create table public.signals (
  id                uuid             primary key default uuid_generate_v4(),
  user_id           uuid             not null references public.profiles(id) on delete cascade,
  symbol            trade_symbol     not null,
  direction         signal_direction not null,
  status            signal_status    not null default 'active',
  entry_price       numeric          check (entry_price > 0),
  stop_loss         numeric          check (stop_loss > 0),
  take_profit       numeric          check (take_profit > 0),
  risk_reward       numeric          check (risk_reward >= 0),
  confidence_score  integer          check (confidence_score between 0 and 100),
  explanation       text,
  invalidation      text,
  created_at        timestamptz      not null default now(),
  updated_at        timestamptz      not null default now(),
  expires_at        timestamptz,
  constraint signals_rr_check check (
    direction = 'WAIT' or (
      entry_price is not null and stop_loss is not null and
      take_profit is not null and risk_reward >= 2.0
    )
  )
);

create trigger signals_updated_at before update on public.signals
  for each row execute procedure public.set_updated_at();

create index idx_signals_user_id on public.signals(user_id);
create index idx_signals_symbol  on public.signals(symbol);
create index idx_signals_status  on public.signals(status);
create index idx_signals_created on public.signals(created_at desc);

-- ─── TRADES ──────────────────────────────────────────────────────────────────
create table public.trades (
  id                uuid            primary key default uuid_generate_v4(),
  user_id           uuid            not null references public.profiles(id) on delete cascade,
  signal_id         uuid            references public.signals(id) on delete set null,
  symbol            trade_symbol    not null,
  direction         trade_direction not null,
  entry_price       numeric         not null check (entry_price > 0),
  stop_loss         numeric         not null check (stop_loss > 0),
  take_profit       numeric         not null check (take_profit > 0),
  lot_size          numeric         not null check (lot_size > 0),
  risk_percent      numeric         not null check (risk_percent > 0 and risk_percent <= 10),
  result            trade_result    not null default 'open',
  profit_loss       numeric         not null default 0,
  screenshot_url    text,
  reason_for_entry  text,
  mistake           text,
  lesson            text,
  created_at        timestamptz     not null default now(),
  updated_at        timestamptz     not null default now()
);

create trigger trades_updated_at before update on public.trades
  for each row execute procedure public.set_updated_at();

create index idx_trades_user_id on public.trades(user_id);
create index idx_trades_symbol  on public.trades(symbol);
create index idx_trades_result  on public.trades(result);
create index idx_trades_created on public.trades(created_at desc);

-- ─── ROW LEVEL SECURITY ───────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.signals   enable row level security;
alter table public.trades    enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "signals_select_own" on public.signals for select using (auth.uid() = user_id);
create policy "signals_insert_own" on public.signals for insert with check (auth.uid() = user_id);
create policy "signals_update_own" on public.signals for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "signals_delete_own" on public.signals for delete using (auth.uid() = user_id);

create policy "trades_select_own" on public.trades for select using (auth.uid() = user_id);
create policy "trades_insert_own" on public.trades for insert with check (auth.uid() = user_id);
create policy "trades_update_own" on public.trades for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "trades_delete_own" on public.trades for delete using (auth.uid() = user_id);

-- ─── TRADE STATS VIEW ────────────────────────────────────────────────────────
create or replace view public.trade_stats as
select
  user_id,
  count(*)                                                         as total_trades,
  count(*) filter (where result = 'win')                           as wins,
  count(*) filter (where result = 'loss')                          as losses,
  count(*) filter (where result = 'breakeven')                     as breakevens,
  count(*) filter (where result = 'open')                          as open_trades,
  coalesce(sum(profit_loss), 0)                                    as total_pnl,
  round(
    count(*) filter (where result = 'win')::numeric /
    nullif(count(*) filter (where result in ('win','loss','breakeven')), 0) * 100, 1
  )                                                                as win_rate_pct,
  coalesce(avg(profit_loss) filter (where result = 'win'),  0)    as avg_win,
  coalesce(avg(profit_loss) filter (where result = 'loss'), 0)    as avg_loss,
  coalesce(sum(profit_loss) filter (where created_at >= date_trunc('day',   now())), 0) as pnl_today,
  coalesce(sum(profit_loss) filter (where created_at >= date_trunc('week',  now())), 0) as pnl_week,
  coalesce(sum(profit_loss) filter (where created_at >= date_trunc('month', now())), 0) as pnl_month
from public.trades
group by user_id;
