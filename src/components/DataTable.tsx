// Tabela de dados alternativa (WCAG 2.2): todo o 3D tem equivalente legível.
import { WAREHOUSES } from '../lib/data';
import { minutesToClock } from '../lib/time';
import type { Delivery } from '../lib/types';

const STATUS_LABEL: Record<string, string> = {
  agendada: 'Agendada',
  carregando: 'Carregando',
  em_rota: 'Em rota',
  descarregando: 'Descarregando',
  entregue: 'Entregue',
  atrasada: 'Atrasada',
};

export default function DataTable({ deliveries }: { deliveries: Delivery[] }) {
  const warehouseName = (id: string) =>
    WAREHOUSES.find((w) => w.id === id)?.shortName ?? id;
  return (
    <section aria-label="Tabela de entregas" className="table-wrap">
      <h2>Entregas do dia (tabela — alternativa ao mapa 3D)</h2>
      <table>
        <caption>Lista completa das entregas com origem, região, horários, status, carga e custo.</caption>
        <thead>
          <tr>
            <th scope="col">Entrega</th>
            <th scope="col">Origem</th>
            <th scope="col">Região</th>
            <th scope="col">Partida prevista</th>
            <th scope="col">Chegada prevista</th>
            <th scope="col">Status</th>
            <th scope="col">Carga (un.)</th>
            <th scope="col">Custo (R$)</th>
          </tr>
        </thead>
        <tbody>
          {deliveries.map((d) => (
            <tr key={d.id}>
              <th scope="row">{d.id}</th>
              <td>{warehouseName(d.originId)}</td>
              <td>{d.region}</td>
              <td>{minutesToClock(d.departPlanned)}</td>
              <td>{minutesToClock(d.arrivePlanned)}</td>
              <td>{STATUS_LABEL[d.status] ?? d.status}</td>
              <td>{d.loadUnits}</td>
              <td>{d.costBrl.toFixed(2).replace('.', ',')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
