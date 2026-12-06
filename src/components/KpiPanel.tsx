// Painéis laterais com Apache ECharts: entregas por hora e no prazo por região.
import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import type { Delivery, RegionKpis } from '../lib/types';
import { minutesToClock } from '../lib/time';

export default function KpiPanel({
  deliveries,
  kpis,
  timeMin,
}: {
  deliveries: Delivery[];
  kpis: RegionKpis[];
  timeMin: number;
}) {
  const hourlyRef = useRef<HTMLDivElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hourlyRef.current;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    const hours: number[] = [];
    for (let h = 6; h <= 22; h++) hours.push(h);
    const counts = hours.map(
      (h) => deliveries.filter((d) => Math.floor(d.departPlanned / 60) === h).length,
    );
    chart.setOption({
      backgroundColor: 'transparent',
      textStyle: { color: '#c8d8e8', fontFamily: 'Inter, sans-serif' },
      tooltip: { trigger: 'axis' },
      grid: { left: 36, right: 12, top: 28, bottom: 28 },
      title: { text: 'Entregas por hora', left: 0, textStyle: { color: '#e8f1f8', fontSize: 14 } },
      xAxis: { type: 'category', data: hours.map((h) => `${h}h`), axisLine: { lineStyle: { color: '#1e3a56' } } },
      yAxis: { type: 'value', axisLine: { show: false }, splitLine: { lineStyle: { color: '#132c47' } } },
      series: [
        {
          type: 'bar',
          data: counts,
          itemStyle: { color: '#00D4B8', borderRadius: [4, 4, 0, 0] },
        },
      ],
    });
    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.dispose();
    };
  }, [deliveries]);

  useEffect(() => {
    const el = regionRef.current;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chart.setOption({
      backgroundColor: 'transparent',
      textStyle: { color: '#c8d8e8', fontFamily: 'Inter, sans-serif' },
      tooltip: { trigger: 'axis', formatter: (p: Array<{ value: number }>) => `${p[0].value}% no prazo` },
      grid: { left: 70, right: 24, top: 28, bottom: 28 },
      title: { text: 'No prazo por região', left: 0, textStyle: { color: '#e8f1f8', fontSize: 14 } },
      xAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' }, splitLine: { lineStyle: { color: '#132c47' } } },
      yAxis: {
        type: 'category',
        data: kpis.map((k) => k.regionName),
        axisLine: { lineStyle: { color: '#1e3a56' } },
      },
      series: [
        {
          type: 'bar',
          data: kpis.map((k) => ({
            value: k.onTimePct,
            itemStyle: { color: k.status === 'ok' ? '#00D4B8' : k.status === 'atencao' ? '#FFB020' : '#ff5c5c', borderRadius: [0, 4, 4, 0] },
          })),
        },
      ],
    });
    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.dispose();
    };
  }, [kpis]);

  return (
    <section aria-label="Gráficos de apoio">
      <div ref={hourlyRef} style={{ width: '100%', height: 220 }} role="img" aria-label={`Gráfico de entregas por hora. Agora são ${minutesToClock(timeMin)}.`} />
      <div ref={regionRef} style={{ width: '100%', height: 220 }} role="img" aria-label="Gráfico de percentual no prazo por região" />
      <table className="kpi-table">
        <caption>KPIs por região — alternativa em texto aos gráficos</caption>
        <thead>
          <tr>
            <th scope="col">Região</th>
            <th scope="col">Entregues</th>
            <th scope="col">No prazo</th>
            <th scope="col">Prazo médio</th>
            <th scope="col">Atraso médio</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {kpis.map((k) => (
            <tr key={k.region}>
              <th scope="row">{k.regionName}</th>
              <td>{k.delivered}/{k.total}</td>
              <td>{k.onTimePct}%</td>
              <td>{k.avgLeadMin} min</td>
              <td>{k.avgDelayMin} min</td>
              <td>{k.status === 'ok' ? 'OK' : k.status === 'atencao' ? 'Atenção' : 'Crítico'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
