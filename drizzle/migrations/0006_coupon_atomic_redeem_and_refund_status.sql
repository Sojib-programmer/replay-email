alter table public.payment_requests drop constraint if exists payment_requests_status_check;
alter table public.payment_requests add constraint payment_requests_status_check
  check (status in ('requested','paid','activated','failed','cancelled','refunded'));

create or replace function public.replay_redeem_coupon(p_coupon uuid, p_user uuid, p_domain text)
returns text
language plpgsql
security invoker
set search_path = public
as $$
begin
  -- Row lock + increment against the stored count: concurrent redeemers
  -- queue here and each re-checks the cap on the committed value.
  update public.coupons
     set redeemed_count = redeemed_count + 1
   where id = p_coupon
     and active
     and (expires_at is null or expires_at > now())
     and (max_redemptions is null or redeemed_count < max_redemptions);
  if not found then
    return 'full';
  end if;
  begin
    insert into public.coupon_redemptions (coupon_id, user_id, domain)
    values (p_coupon, p_user, p_domain);
  exception when unique_violation then
    update public.coupons set redeemed_count = redeemed_count - 1 where id = p_coupon;
    return 'duplicate';
  end;
  return 'ok';
end;
$$;

revoke all on function public.replay_redeem_coupon(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.replay_redeem_coupon(uuid, uuid, text) to service_role;