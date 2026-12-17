// Carrega o próprio CSV do usuário (validado em src/lib/csv.ts).
// Nada é enviado a servidor: tudo acontece no navegador.
import { useRef, useState } from 'react';
import { exampleCsv, parseDeliveriesCsv } from '../lib/csv';
import type { Delivery } from '../lib/types';

export default function CsvUpload({
  onLoad,
  onReset,
}: {
  onLoad: (d: Delivery[]) => void;
  onReset: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setErrors(['O arquivo precisa ser um CSV (.csv).']);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors(['Arquivo muito grande (limite de 2 MB).']);
      return;
    }
    const text = await file.text();
    const { deliveries, errors: errs } = parseDeliveriesCsv(text);
    setErrors(errs);
    if (deliveries.length > 0) {
      onLoad(deliveries);
      setMessage(
        `${deliveries.length} entregas carregadas do seu CSV${errs.length > 0 ? ` — ${errs.length} linha(s) rejeitada(s), veja abaixo.` : '.'}`,
      );
    } else if (errs.length === 0) {
      setMessage('Nenhuma entrega no arquivo — o CSV veio só com o cabeçalho. Adicione linhas e tente de novo; o pátio continua com os dados atuais.');
    } else {
      setMessage(null);
    }
  };

  const downloadExample = () => {
    const blob = new Blob([exampleCsv()], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mapa-vivo-exemplo.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="csv-upload">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
          e.target.value = '';
        }}
      />
      <button type="button" onClick={() => inputRef.current?.click()}>
        Carregar meu CSV
      </button>
      <button type="button" onClick={downloadExample}>
        Baixar CSV de exemplo
      </button>
      <button type="button" onClick={() => { onReset(); setMessage(null); setErrors([]); }}>
        Voltar aos dados de exemplo
      </button>
      {message && <p role="status">{message}</p>}
      {errors.length > 0 && (
        <ul aria-label="Erros do CSV" className="csv-errors">
          {errors.slice(0, 10).map((e, i) => (
            <li key={i}>{e}</li>
          ))}
          {errors.length > 10 && <li>… e mais {errors.length - 10} erro(s).</li>}
        </ul>
      )}
    </div>
  );
}
