import { FormEvent, useEffect, useState } from 'react';
import { ApiError, api } from '../api';
import { useAuth } from '../auth';
import { Campo, Cargando, Encabezado, Errores, Insignia, Kv, money, pct, useCarga } from '../ui';

interface Param { id: string; clave: string; valor: string; vigenteDesde: string; vigenteHasta: string | null; vigente: boolean }
interface Parametros { parametros: Param[]; limites: { limiteMaximoCredito: number; maxCuotas: number } }
interface Tienda { id: string; ruc: string; razonSocial: string; nombreComercial: string; giroNegocio: string; direccion: string; estado: string; teaInteres: string; teaMora: string }

function DatosTienda() {
  const { datos: t, cargando, error, recargar } = useCarga(() => api.get<Tienda>('/tiendas/mi'), []);
  const [f, setF] = useState({ razonSocial: '', nombreComercial: '', giroNegocio: '', direccion: '' });
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  useEffect(() => {
    if (t) setF({ razonSocial: t.razonSocial, nombreComercial: t.nombreComercial, giroNegocio: t.giroNegocio, direccion: t.direccion });
  }, [t]);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    try {
      await api.patch('/tiendas/mi', f);
      setMsg({ ok: true, texto: 'Datos guardados.' });
      recargar();
    } catch (err) {
      setMsg({ ok: false, texto: err instanceof ApiError ? err.mensajes.join(' · ') : 'No se pudo guardar' });
    }
  }
  if (cargando) return <Cargando />;
  if (error || !t) return <Errores error={error} />;
  return (
    <form className="card" style={{ flex: 1 }} onSubmit={guardar}>
      <h2>Datos de la tienda</h2>
      <Campo label="RUC" ayuda="RUC de la tienda. Lo registró el administrador del sistema y no se puede cambiar aquí."><input value={t.ruc} disabled /></Campo>
      <Campo label="Razón social" ayuda="Nombre legal de la empresa."><input value={f.razonSocial} onChange={(e) => setF({ ...f, razonSocial: e.target.value })} required maxLength={150} /></Campo>
      <Campo label="Nombre comercial" ayuda="Nombre con el que te conocen tus clientes."><input value={f.nombreComercial} onChange={(e) => setF({ ...f, nombreComercial: e.target.value })} required maxLength={100} /></Campo>
      <Campo label="Giro del negocio" ayuda="Tipo de negocio: bodega, panadería, pollería, peluquería, spa…"><input value={f.giroNegocio} onChange={(e) => setF({ ...f, giroNegocio: e.target.value })} required maxLength={60} /></Campo>
      <Campo label="Dirección" ayuda="Dirección del local."><input value={f.direccion} onChange={(e) => setF({ ...f, direccion: e.target.value })} required maxLength={200} /></Campo>
      <Kv k="Estado" v={<Insignia estado={t.estado} />} />
      {msg && <div className={`note ${msg.ok ? 'good' : 'err'}`}>{msg.texto}</div>}
      <button className="btn pri mt16">Guardar</button>
    </form>
  );
}

/** Tasa efectiva de `dias` días (base 360) a partir de una TEA en %: (1+TEA)^(dias/360) − 1, en %. */
const tasaDias = (teaPct: number, dias: number) => ((1 + teaPct / 100) ** (dias / 360) - 1) * 100;

function TasasTienda() {
  const { datos: t, cargando, error, recargar } = useCarga(() => api.get<Tienda>('/tiendas/mi'), []);
  const [tea, setTea] = useState('');
  const [mora, setMora] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  useEffect(() => {
    if (t) { setTea(String(Number(t.teaInteres))); setMora(String(Number(t.teaMora))); }
  }, [t]);

  const nTea = Number(tea);
  const nMora = Number(mora);
  const listas = tea !== '' && mora !== '' && nTea > 0 && nMora > 0;
  const moraInvalida = listas && nMora <= nTea;

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (moraInvalida) return;
    try {
      await api.patch('/tiendas/mi', { teaInteres: nTea, teaMora: nMora });
      setMsg({ ok: true, texto: 'Tasas guardadas. Se aplican a las compras nuevas y a los pagos con mora.' });
      recargar();
    } catch (err) {
      setMsg({ ok: false, texto: err instanceof ApiError ? err.mensajes.join(' · ') : 'No se pudo guardar' });
    }
  }
  if (cargando) return <Cargando />;
  if (error || !t) return <Errores error={error} />;
  return (
    <form className="card" style={{ flex: 1 }} onSubmit={guardar}>
      <h2>Tasas de la tienda</h2>
      <div className="sub mb20">Valen para todos tus clientes. La app calcula sola la tasa efectiva diaria, y de ahí la de cada periodo de pago.</div>
      <Campo label="TEA de interés (%)" ayuda="Tasa efectiva anual que se cobra por el crédito (ej. 22 para 22 %). Con ella se calcula la tasa diaria de cada plan de pagos.">
        <input type="number" step="0.0000001" min="0.0000001" max="1000" value={tea} onChange={(e) => setTea(e.target.value)} required />
      </Campo>
      <Campo label="Tasa moratoria TEA (%)" ayuda="Tasa efectiva anual que se cobra por atraso en una cuota. Debe ser mayor que la TEA de interés (ej. 44 si la TEA es 22).">
        <input type="number" step="0.0000001" min="0.0000001" max="1000" value={mora} onChange={(e) => setMora(e.target.value)} required />
      </Campo>
      {moraInvalida && <div className="note err">La tasa moratoria ({nMora} %) debe ser mayor que la TEA ({nTea} %).</div>}
      {listas && (
        <div className="mt16">
          <Kv k="Tasa diaria de interés (TED)" v={pct(tasaDias(nTea, 1), 7)} grande />
          <Kv k="Tasa diaria de mora" v={pct(tasaDias(nMora, 1), 7)} grande />
          <Kv k="Interés a 7 / 14 / 21 / 30 días" v={[7, 14, 21, 30].map((d) => pct(tasaDias(nTea, d), 4)).join(' · ')} />
          <Kv k="Mora a 7 / 14 / 21 / 30 días" v={[7, 14, 21, 30].map((d) => pct(tasaDias(nMora, d), 4)).join(' · ')} />
        </div>
      )}
      {msg && <div className={`note ${msg.ok ? 'good' : 'err'}`}>{msg.texto}</div>}
      <button className="btn pri mt16" disabled={moraInvalida}>Guardar tasas</button>
    </form>
  );
}

function Reglas() {
  const { datos, cargando, error } = useCarga(() => api.get<Parametros>('/parametros'), []);
  if (cargando) return <Cargando />;
  if (error || !datos) return <Errores error={error} />;
  const base = datos.parametros.filter((p) => !p.clave.startsWith('tope'));
  return (
    <div className="card" style={{ flex: 1 }}>
      <h2>Reglas de cálculo</h2>
      <div className="sub mb20">Convenciones fijas del Anexo A. Todo es en soles (S/).</div>
      {base.map((p) => <Kv key={p.id} k={p.clave} v={p.valor} />)}
      <div className="b mt16 mb20">Límites de los créditos</div>
      <Kv k="Crédito máximo por cliente" v={money(datos.limites.limiteMaximoCredito)} />
    </div>
  );
}

export default function Parametros() {
  const { usuario } = useAuth();
  const sistema = usuario?.rol === 'ADMIN_SISTEMA';
  return (
    <>
      <Encabezado ruta="Parámetros" titulo="Parámetros" sub={sistema ? 'Reglas de cálculo vigentes.' : 'Datos de tu tienda, tasas y reglas de cálculo vigentes.'} />
      <div className="row">
        {!sistema && <DatosTienda />}
        {!sistema && <TasasTienda />}
        <Reglas />
      </div>
    </>
  );
}
