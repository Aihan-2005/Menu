'use client';

import { Activity, BadgeDollarSign, ClipboardList, Sparkles } from 'lucide-react';
import { useCallback, useRef, useState, type FormEvent } from 'react';
import { analyticsAPI, type AnalyticsReport, type AnalyticsMessage, type ReportDays } from '@/lib/api/analyticsAPI';
import { messageOf } from '@/lib/api';
import { useResource } from '@/hooks/useResource';
import { ErrorBanner, Notice, price, inputClass } from '@/components/phase1/ui';
import { dashboardAction, dashboardPrimary, localDate, Metric, number, OrderBadge, shortDate } from './dashboardUI';

const dateLabel = (date: string) => shortDate.format(new Date(`${date}T12:00:00Z`));

function Trends({ report }: { report: AnalyticsReport }) {
  const max = Math.max(1, ...report.daily.map(day => day.count));
  return (
    <section className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
      <h3 className="font-extrabold">تعداد سفارش روزانه</h3>
      <div aria-hidden="true" className="mt-4 flex h-28 items-end gap-0.5 border-b border-stone-200 sm:gap-1">
        {report.daily.map(day => (
          <div key={day.date} className="flex h-full min-w-0 flex-1 items-end" title={`${dateLabel(day.date)} · ${number(day.count)} سفارش`}>
            <span className={`w-full rounded-t-sm ${day.count ? 'bg-[#2e7662]' : 'bg-stone-200'}`}
              style={{ height: day.count ? `max(4px, ${day.count / max * 100}%)` : '2px' }} />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-2 flex justify-between text-xs text-stone-600">
        <span>{dateLabel(report.daily[0].date)}</span>
        <span>{dateLabel(report.daily[report.daily.length - 1].date)}</span>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer rounded py-2 font-bold text-[#16473a]">جزئیات روزانه</summary>
        <ul className="max-h-60 divide-y overflow-auto">
          {[...report.daily].reverse().map(day => (
            <li key={day.date} className="flex flex-wrap justify-between gap-2 py-2">
              <span>{dateLabel(day.date)}</span><span>{number(day.count)} سفارش</span><strong>{price(day.total)}</strong>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

export default function AnalyticsPanel() {
  const [days, setDays] = useState<ReportDays>(7);
  const load = useCallback(() => analyticsAPI.report(days), [days]);
  const report = useResource<AnalyticsReport | null>(load, null);
  const [insight, setInsight] = useState<{ insight: string; asOf: string } | null>(null);
  const [messages, setMessages] = useState<AnalyticsMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [insightError, setInsightError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  async function generate(prompt?: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setInsightError('');
    try {
      const result = await analyticsAPI.insight(days, prompt, prompt ? messages.slice(-6) : []);
      if (prompt) {
        setMessages(old => [...old, { role: 'user', text: prompt }, { role: 'assistant', text: result.insight.slice(0, 3000) }]);
        setQuestion('');
      } else setInsight(result);
      report.replace(previous => previous ? {
        ...previous, aiBalance: result.aiBalance,
        aiAvailable: previous.aiAvailable && result.aiBalance >= previous.aiCost,
      } : previous);
      void report.reload();
    }
    catch (error) { setInsightError(messageOf(error)); }
    finally { lock.current = false; setBusy(false); }
  }

  function selectDays(value: ReportDays) {
    if (value === days) return;
    setDays(value);
    setMessages([]);
    setQuestion('');
    setInsight(null);
    setInsightError('');
  }

  function ask(event: FormEvent) {
    event.preventDefault();
    if (question.trim()) void generate(question.trim());
  }

  const data = report.data?.days === days ? report.data : null;
  const peak = data?.daily.reduce((best, day) => day.count > best.count ? day : best, data.daily[0]);

  return (
    <section aria-labelledby="analytics-title" className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="analytics-title" className="text-2xl font-black sm:text-3xl">تحلیل عملکرد</h2>
          <p className="mt-1 text-sm text-stone-600">آمار سفارش‌های ثبت‌شده بر اساس روز تهران</p>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="بازهٔ گزارش">
          {([7, 30] as const).map(value => (
            <button key={value} type="button" aria-pressed={days === value} disabled={busy}
              className={days === value ? dashboardPrimary : dashboardAction} onClick={() => selectDays(value)}>
              {number(value)} روز اخیر
            </button>
          ))}
          <button type="button" className={dashboardAction} onClick={() => void report.reload()}>به‌روزرسانی</button>
        </div>
      </header>

      <ErrorBanner message={report.error} />
      {report.loading ? <Notice>در حال دریافت گزارش…</Notice> : data && <>
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Metric label="تعداد سفارش" icon={<ClipboardList />}>{number(data.orderCount)}</Metric>
          <Metric label="مبلغ سفارش‌های ثبت‌شده" icon={<BadgeDollarSign />}>{price(data.totalAmount)}</Metric>
          <Metric label="میانگین مبلغ سفارش" icon={<Activity />}>{price(data.averageAmount)}</Metric>
          <Metric label="تعداد اقلام سفارش‌داده‌شده">{number(data.units)}</Metric>
          <Metric label="مبلغ سفارش‌های بسته‌شده">{price(data.closedAmount)}</Metric>
          <Metric label="شلوغ‌ترین ساعت تهران">
            {data.peakHour ? <><bdi>{number(data.peakHour.hour)}:۰۰</bdi> · {number(data.peakHour.count)} سفارش</> : '—'}
          </Metric>
        </dl>
        <div className="flex flex-wrap gap-2 text-sm" aria-label="تفکیک وضعیت سفارش‌ها">
          {(Object.keys(data.statuses) as (keyof AnalyticsReport['statuses'])[]).map(status => (
            <div key={status} className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white p-2">
              <OrderBadge status={status} /><strong>{number(data.statuses[status])}</strong>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
            <h3 className="font-extrabold">مقایسه با بازهٔ قبلی</h3>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-stone-600">سفارش قبلی</dt><dd className="font-bold">{number(data.previous.count)}</dd></div>
              <div><dt className="text-stone-600">تغییر تعداد</dt><dd className="font-bold">{data.previous.count > 0
                ? `${number(Math.round((data.orderCount - data.previous.count) / data.previous.count * 100))}٪` : '—'}</dd></div>
              <div><dt className="text-stone-600">مبلغ قبلی</dt><dd className="break-words font-bold">{price(data.previous.total)}</dd></div>
              <div><dt className="text-stone-600">تغییر مبلغ</dt><dd className="font-bold">{data.previous.total > 0
                ? `${number(Math.round((data.totalAmount - data.previous.total) / data.previous.total * 100))}٪` : '—'}</dd></div>
            </dl>
          </section>
          <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
            <h3 className="font-extrabold">میز در برابر پیشخوان</h3>
            <dl className="mt-3 space-y-2 text-sm">
              {(['table', 'counter'] as const).map(channel => (
                <div key={channel} className="flex flex-wrap justify-between gap-2">
                  <dt>{channel === 'table' ? 'سفارش میز' : 'تحویل از پیشخوان'}</dt>
                  <dd className="font-bold">{number(data.channels[channel].count)} سفارش · {price(data.channels[channel].total)}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        {data.orderCount === 0 ? <Notice>در این بازه سفارشی ثبت نشده است.</Notice> : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Trends report={data} />
            <section className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
              <h3 className="font-extrabold">محصولات پرطرفدار</h3>
              <ol className="mt-2 divide-y divide-stone-100">
                {data.products.map(product => (
                  <li key={product.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div className="min-w-0 break-words">
                      <strong>{product.name}</strong>
                      <p className="text-sm text-stone-600">{number(product.quantity)} عدد</p>
                    </div>
                    <strong className="text-sm">{price(product.total)}</strong>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
        <section className="space-y-3 rounded-2xl border border-[#cbded2] bg-[#eaf4ed] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-extrabold text-[#16473a]"><Sparkles className="size-4" aria-hidden="true" /> جمع‌بندی و تحلیل هوش مصنوعی</h3>
              {peak && peak.count > 0 && <p className="mt-1 text-sm text-stone-700">پرترافیک‌ترین روز این بازه {dateLabel(peak.date)} با {number(peak.count)} سفارش بود.</p>}
            </div>
            {data.aiAvailable && <button className={dashboardPrimary} disabled={busy || data.orderCount === 0} onClick={() => void generate()}>{busy ? 'در حال تحلیل…' : 'تحلیل با AI'}</button>}
          </div>
          <p className="text-sm text-stone-700">اعتبار مجموعه · {number(data.aiBalance)} | هر درخواست تحلیل · {number(data.aiCost)} اعتبار</p>
          {!data.aiAvailable && <p className="text-sm text-stone-700">برای چت تحلیل، فعال‌سازی سرویس و اعتبار کافی از مدیریت مرکزی لازم است.</p>}
          <ErrorBanner message={insightError} />
          <div className="space-y-3 rounded-xl border border-[#cbded2] bg-white p-3 sm:p-4">
            <h4 className="font-extrabold text-[#16473a]">چت دربارهٔ گزارش</h4>
            <div role="log" aria-label="گفت‌وگوی تحلیل" className="max-h-72 space-y-2 overflow-y-auto">
              {messages.map((message, index) => <p key={index} className={`w-fit max-w-[95%] whitespace-pre-wrap break-words rounded-xl p-3 text-sm leading-7 ${message.role === 'user' ? 'mr-auto bg-[#16473a] text-white' : 'bg-stone-100 text-stone-800'}`}>{message.text}</p>)}
            </div>
            <form onSubmit={ask} className="flex flex-wrap gap-2">
              <input aria-label="پرسش دربارهٔ گزارش" placeholder="مثلاً کدام محصول بیشترین سفارش را داشت؟"
                className={`${inputClass} min-w-0 flex-1 basis-44`} maxLength={500} value={question}
                disabled={!data.aiAvailable || !data.orderCount || busy} onChange={event => setQuestion(event.target.value)} />
              <button className={dashboardPrimary} disabled={!data.aiAvailable || !data.orderCount || busy || !question.trim()}>ارسال پرسش</button>
            </form>
          </div>
          {insight && <div className="rounded-xl bg-white p-4">
            <p role="status" className="whitespace-pre-wrap break-words text-sm leading-7">{insight.insight}</p>
            <p className="mt-2 text-xs text-stone-500">بر اساس داده‌های {localDate.format(new Date(insight.asOf))}</p>
          </div>}
        </section>
      </>}
    </section>
  );
}
