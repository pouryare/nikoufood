'use client'

import { useActionState } from 'react'
import { submitRating } from '@/app/actions/submit-rating'

export function RatingForm({ productId }: { productId: number }) {
  const [message, action, pending] = useActionState(submitRating.bind(null, productId), '')
  return (
    <form action={action} className="grid gap-4 mt-6">
      <label>نام شما<input className="block w-full rounded border p-2" name="reviewer" required maxLength={100} /></label>
      <fieldset>
        <legend>امتیاز شما</legend>
        <div className="flex flex-wrap gap-4">
          {[1, 2, 3, 4, 5].map((stars) => <label key={stars}><input type="radio" name="stars" value={stars} required /> {stars.toLocaleString('fa-IR')} ★</label>)}
        </div>
      </fieldset>
      <label>نظر شما (اختیاری)<textarea className="block w-full rounded border p-2" name="comment" maxLength={1500} rows={3} /></label>
      <div hidden><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <label><input type="checkbox" name="consent" required /> تجربه واقعی خود را ثبت می‌کنم و با انتشار نام و نظر پس از بررسی موافقم.</label>
      <button type="submit" disabled={pending} className="rounded border p-3 font-bold">{pending ? 'در حال ثبت…' : 'ثبت امتیاز'}</button>
      <p role="status">{message}</p>
    </form>
  )
}
