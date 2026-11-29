import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { apiRequest } from '../lib/api';
import { TactileButton, TactileCard } from './Tactile3D';
import { AnimatedNumber, LabLoader, MiniHelixMark } from './TelemetryCharts';
import type { DashboardData, OffTargetEvent } from '../types';

interface OverviewViewProps {
  token: string;
  dashboard: DashboardData | null;
  onNavigate: (tab: 'lineage' | 'mutations' | 'experiments' | 'settings') => void;
}

export function OverviewView({ token, dashboard, onNavigate }: OverviewViewProps) {
  const [events, setEvents] = useState<OffTargetEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiRequest<{ events: OffTargetEvent[] }>('/api/mutations', { token })
      .then((res) => {
        if (!cancelled) setEvents(res.events);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const riskCounts = useMemo(() => {
    const high = events.filter((e) => e.risk_level === 'HIGH').length;
    const med = events.filter((e) => e.risk_level === 'MEDIUM').length;
    const low = events.filter((e) => e.risk_level === 'LOW').length;
    const total = Math.max(1, events.length);
    return { high, med, low, total };
  }, [events]);

  if (loading && !dashboard) {
    return <LabLoader label="Loading dashboard summary..." />;
  }

  return (
    <div className="space-y-6">
      {/* 4-column Summary KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <TactileCard
          intensity="compact"
          className="p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17] rounded-lg"
        >
          <div className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
            Tracked Cell Samples
          </div>
          <div className="mt-1.5 text-3xl sm:text-[34px] leading-none font-mono font-semibold text-slate-900 dark:text-slate-100 text-3d-relief">
            <AnimatedNumber value={dashboard?.totals.samples ?? 0} />
          </div>
          <div className="mt-2 text-xs font-mono text-slate-500 dark:text-slate-400">
            Parent-child lineage nodes
          </div>
        </TactileCard>

        <TactileCard
          intensity="compact"
          className="p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17] rounded-lg"
        >
          <div className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
            Off-Target Mutations
          </div>
          <div className="mt-1.5 text-3xl sm:text-[34px] leading-none font-mono font-semibold text-cyan-700 dark:text-cyan-400 text-3d-relief">
            <AnimatedNumber value={dashboard?.totals.mutations ?? events.length} />
          </div>
          <div className="mt-2 text-xs font-mono text-slate-500 dark:text-slate-400">
            Recorded unintended edits
          </div>
        </TactileCard>

        <TactileCard
          intensity="compact"
          className="p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17] rounded-lg"
        >
          <div className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
            High-Risk Alerts (≥ 5%)
          </div>
          <div className="mt-1.5 text-3xl sm:text-[34px] leading-none font-mono font-semibold text-rose-600 dark:text-rose-400 text-3d-relief">
            <AnimatedNumber value={dashboard?.totals.alerts ?? 0} />
          </div>
          <div className="mt-2 text-xs font-mono text-amber-600 dark:text-amber-400">
            {dashboard?.totals.high_risk ?? riskCounts.high} high-risk mutations
          </div>
        </TactileCard>

        <TactileCard
          intensity="compact"
          className="p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17] rounded-lg flex items-center justify-between gap-3"
        >
          <div>
            <div className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
              Active Experiments
            </div>
            <div className="mt-1.5 text-3xl sm:text-[34px] leading-none font-mono font-semibold text-emerald-600 dark:text-emerald-400 text-3d-relief">
              <AnimatedNumber value={dashboard?.totals.experiments ?? 0} />
            </div>
            <div className="mt-2 text-xs font-mono text-slate-500 dark:text-slate-400">
              {dashboard?.totals.guides ?? 0} guide RNAs
            </div>
          </div>
          <MiniHelixMark className="w-16 h-14 shrink-0 opacity-85 hidden sm:block" />
        </TactileCard>
      </section>

      {/* Main 2-Column Overview: Cas9 Comparison + Recent Mutations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <TactileCard
          intensity="panel"
          className="lg:col-span-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17] rounded-lg p-5 flex flex-col justify-between gap-5"
        >
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                Cas9 Variant Fidelity Comparison
              </h2>
              <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
                Compares average off-target mutation frequency between Standard and High-Fidelity Cas9
              </p>
            </div>

            <div className="space-y-4">
              {(dashboard?.fidelityStats ?? []).map((item, idx) => {
                const barPct = Math.min(100, (Number(item.avg_freq) / 5) * 100);
                return (
                  <div key={item.fidelity} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {item.fidelity} Fidelity Cas9
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {item.mutations} events · {Number(item.avg_freq).toFixed(2)}% avg ·{' '}
                        {Number(item.max_freq).toFixed(2)}% max
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 dark:bg-[#06080D] border border-slate-200 dark:border-slate-800 rounded-sm overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: 0.6,
                          delay: idx * 0.1,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={`h-full ${
                          item.fidelity === 'High'
                            ? 'bg-emerald-600 dark:bg-emerald-500'
                            : 'bg-cyan-700 dark:bg-cyan-500'
                        }`}
                        style={{ width: `${Math.max(4, barPct)}%`, transformOrigin: 'left' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Risk Level Breakdown
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {events.length} total mutations
                </span>
              </div>

              <div className="h-2.5 w-full rounded-sm bg-slate-100 dark:bg-[#06080D] border border-slate-200 dark:border-slate-800 overflow-hidden flex">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    width: `${(riskCounts.high / riskCounts.total) * 100}%`,
                    transformOrigin: 'left',
                  }}
                  className="bg-rose-500"
                />
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    width: `${(riskCounts.med / riskCounts.total) * 100}%`,
                    transformOrigin: 'left',
                  }}
                  className="bg-amber-500"
                />
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    width: `${(riskCounts.low / riskCounts.total) * 100}%`,
                    transformOrigin: 'left',
                  }}
                  className="bg-emerald-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] font-mono tabular-nums">
                <span className="text-rose-600 dark:text-rose-400">▲ High: {riskCounts.high}</span>
                <span className="text-amber-600 dark:text-amber-400">◆ Medium: {riskCounts.med}</span>
                <span className="text-emerald-600 dark:text-emerald-400">● Low: {riskCounts.low}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Mutation Types Recorded
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(dashboard?.mutationDistribution ?? []).map((dist) => (
                <div
                  key={dist.mutation_type}
                  className="p-2.5 border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#06080D] rounded-md"
                >
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {dist.mutation_type}
                  </div>
                  <div className="mt-0.5 text-lg font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {dist.cnt}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TactileCard>

        <TactileCard
          intensity="panel"
          className="lg:col-span-7 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17] rounded-lg p-5 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  Recent Off-Target Mutations
                </h2>
                <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Latest rows from SQL view <code className="font-mono">v_offtarget_report</code>
                </p>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.04, x: 1 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onNavigate('mutations')}
                className="text-[13px] font-medium text-cyan-700 dark:text-cyan-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>Open Full Log</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </motion.button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3">Sample</th>
                    <th className="py-2 pr-3">Gene / Region</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3 text-right">Allele Freq</th>
                    <th className="py-2 text-right">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {events.slice(0, 6).map((ev) => (
                    <tr
                      key={ev.event_id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {ev.sample_code}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-xs">
                        <span className="text-slate-800 dark:text-slate-200 font-medium">
                          {ev.hit_gene ?? `chr${ev.chromosome}`}
                        </span>
                        <span className="ml-1.5 text-slate-400">· {ev.region_type}</span>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {ev.mutation_type}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-xs tabular-nums text-right font-semibold text-slate-900 dark:text-slate-100">
                        {Number(ev.allele_freq).toFixed(2)}%
                      </td>
                      <td
                        className={`py-2.5 text-right font-mono text-xs font-semibold ${
                          ev.risk_level === 'HIGH'
                            ? 'text-rose-600 dark:text-rose-400'
                            : ev.risk_level === 'MEDIUM'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {ev.risk_level === 'HIGH'
                          ? '▲ HIGH'
                          : ev.risk_level === 'MEDIUM'
                            ? '◆ MED'
                            : '● LOW'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
            <TactileButton
              onClick={() => onNavigate('lineage')}
              className="btn-3d-secondary px-3.5 py-2 text-[13px] font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-[#101622] border border-slate-300 dark:border-slate-700 rounded-md whitespace-nowrap"
            >
              Inspect Lineage Tree
            </TactileButton>
            <TactileButton
              onClick={() => onNavigate('mutations')}
              className="btn-3d-secondary px-3.5 py-2 text-[13px] font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-[#101622] border border-slate-300 dark:border-slate-700 rounded-md whitespace-nowrap"
            >
              Log Mutation &amp; Alerts
            </TactileButton>
            <TactileButton
              onClick={() => onNavigate('settings')}
              className="btn-3d-secondary px-3.5 py-2 text-[13px] font-medium text-cyan-700 dark:text-cyan-400 bg-white dark:bg-[#101622] border border-slate-300 dark:border-slate-700 rounded-md whitespace-nowrap"
            >
              View ER Diagram
            </TactileButton>
          </div>
        </TactileCard>
      </div>

      {/* Plain-English DBMS Project Guide */}
      <TactileCard
        intensity="panel"
        interactiveScale={false}
        className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17] rounded-lg p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            How Each Tab Maps to DBMS Concepts
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            3NF Normalized Schema · 13 Tables
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 text-[13px]">
          <div className="space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              1. Lineage Tree
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Uses a self-referencing foreign key (<code className="font-mono">parent_sample_id</code>) and recursive CTEs to trace parent ancestors and child sub-clones.
            </p>
          </div>

          <div className="space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              2. Mutations &amp; Alerts
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Reads from SQL view <code className="font-mono">v_offtarget_report</code>. Logging a mutation with ≥ 5.0% frequency fires trigger <code className="font-mono">trg_high_freq_alert</code>.
            </p>
          </div>

          <div className="space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              3. Experiments &amp; Guides
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Aggregates runs via <code className="font-mono">v_experiment_summary</code> and connects experiments to guide RNAs through M:N table <code className="font-mono">experiment_guide</code>.
            </p>
          </div>

          <div className="space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              4. Settings &amp; ER Diagram
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Interactive ER diagram of all 13 tables showing primary keys, foreign keys, and how transitive dependencies were normalized to 3NF.
            </p>
          </div>
        </div>
      </TactileCard>
    </div>
  );
}
