import { casoPorId, casos, casosDe } from '@/cases';
import { ESPECIALIDADES } from '@/cases/schema';
import { sesionNueva } from '@/engine/engine';
import type { SesionEstado } from '@/engine/types';
import es from '@/i18n/es.json';
import { NIVELES, inicioSemana, novedadesEntre, progresoDe, sugerirCaso } from '@/progreso/progreso';

const MIE = new Date(2026, 11, 23, 15);
const dia = (d: number, h = 10) => new Date(2026, 11, d, h);

function cerrada(casoId: string, total: number, fecha: Date, mas: Partial<SesionEstado> = {}): SesionEstado {
  const p = total / 100;
  return {
    ...sesionNueva(casoPorId(casoId)!),
    nota: { alianza: 20 * p, riesgo: 25 * p, formulacion: 20 * p, plan: 20 * p, tiempo: 15 * p, total },
    fechaFin: fecha.toISOString(),
    ...mas,
  };
}
const [a, b, c, d] = casosDe('general').map((x) => x.id);

describe('niveles', () => {
  it('empieza en ingreso y sube con pacientes distintos y casos logrados', () => {
    expect(progresoDe([], MIE).nivel).toBe(0);
    expect(progresoDe([cerrada(a, 30, dia(21))], MIE).nivel).toBe(1);
    expect(progresoDe([a, b, c].map((id) => cerrada(id, 60, dia(21))), MIE).nivel).toBe(1);
    expect(progresoDe([cerrada(a, 75, dia(21)), cerrada(b, 40, dia(21)), cerrada(c, 40, dia(21))], MIE).nivel).toBe(2);
    // Repetir el mismo caso no cuenta como otro paciente.
    expect(progresoDe([1, 2, 3].map(() => cerrada(a, 90, dia(21))), MIE).nivel).toBe(1);
  });

  it('nunca baja al agregar una sesión, por mala que sea', () => {
    const historial: SesionEstado[] = [];
    let nivel = 0;
    let ganados = 0;
    casos.forEach((x, i) => {
      for (const total of [88, 5]) {
        historial.push(cerrada(x.id, total, new Date(2026, 8, 1 + i, total)));
        const p = progresoDe(historial, MIE);
        const n = p.reconocimientos.filter((r) => r.lista).length;
        expect(p.nivel).toBeGreaterThanOrEqual(nivel);
        expect(n).toBeGreaterThanOrEqual(ganados);
        nivel = p.nivel;
        ganados = n;
      }
    });
    expect(nivel).toBe(NIVELES.length - 1);
    expect(progresoDe(historial, MIE)).toMatchObject({ avance: 1, requisitos: [] });
  });

  it('todos los niveles se pueden alcanzar con los casos que hay', () => {
    for (const { pide } of NIVELES) {
      const p = pide as Record<string, number>;
      expect(Math.max(p.pacientes ?? 0, p.logrados ?? 0, p.riesgo ?? 0)).toBeLessThanOrEqual(casos.length);
      expect(p.especialidades ?? 0).toBeLessThanOrEqual(ESPECIALIDADES.length);
    }
  });
});

describe('metas de la semana', () => {
  it('cuentan desde el lunes y no cambian a mitad de semana', () => {
    expect(inicioSemana(MIE)).toEqual(new Date(2026, 11, 21));
    expect(inicioSemana(new Date(2026, 11, 27, 23, 59))).toEqual(new Date(2026, 11, 21));
    const antes = [cerrada(a, 80, dia(20, 23))];
    const lunes = progresoDe(antes, dia(21)).metas;
    expect(lunes[0]).toMatchObject({ id: 'ritmo', valor: 0, meta: 2 });
    const despues = progresoDe([...antes, cerrada(b, 20, dia(21)), cerrada(c, 90, dia(22))], MIE).metas;
    expect(despues.map((m) => m.id)).toEqual(lunes.map((m) => m.id));
    expect(despues[0].lista).toBe(true);
  });

  it('una apunta a la competencia más floja', () => {
    const s = cerrada(a, 90, dia(15));
    s.nota!.plan = 4;
    expect(progresoDe([s], MIE).metas[1].id).toBe('plan');
    expect(progresoDe([], MIE).metas[1].id).toBe('encuadre');
  });

  it('siempre hay tres distintas, sin repetir y con texto', () => {
    for (let i = 0; i < 60; i++) {
      const f = new Date(2026, 0, 1 + i * 7);
      for (const h of [[], [cerrada(a, 50, new Date(2025, 5, 1))], casos.map((x) => cerrada(x.id, 50, new Date(2025, 5, 1)))]) {
        const ids = progresoDe(h, f).metas.map((m) => m.id);
        expect(new Set(ids).size).toBe(3);
        for (const id of ids) expect(es.progreso.metas[id], id).toBeTruthy();
      }
    }
  });
});

describe('reconocimientos y novedades', () => {
  it('el encuadre se reconoce en tres pacientes distintos', () => {
    const encuadre = ['presentacion', 'confidencialidad', 'consentimiento'];
    const tres = [a, b, c].map((id) => cerrada(id, 50, dia(21), { encuadre }));
    const de = (h: SesionEstado[]) => progresoDe(h, MIE).reconocimientos.find((r) => r.id === 'encuadre')!;
    expect(de([tres[0], tres[0], tres[0]])).toMatchObject({ valor: 1, lista: false });
    expect(de(tres).lista).toBe(true);
  });

  it('cada nivel y reconocimiento tiene su texto', () => {
    for (const n of NIVELES) expect(es.progreso.niveles[n.id]).toBeTruthy();
    for (const r of progresoDe([], MIE).reconocimientos) expect(es.progreso.reconocimientos[r.id]).toBeTruthy();
  });

  it('solo se anuncia lo nuevo y al tercer caso del día se sugiere descansar', () => {
    const h = [cerrada(a, 80, dia(23, 8))];
    const p0 = progresoDe([], MIE);
    const p1 = progresoDe(h, MIE);
    expect(novedadesEntre(p0, p1)).toMatchObject({ nivel: 1, descansar: false });
    expect(novedadesEntre(p0, p1)!.reconocimientos).toContain('primera');
    expect(novedadesEntre(p1, p1)).toBeNull();
    const p3 = progresoDe([...h, cerrada(b, 10, dia(23, 9)), cerrada(d, 10, dia(23, 10))], MIE);
    expect(p3.sesionesHoy).toBe(3);
    expect(novedadesEntre(p3, p3)!.descansar).toBe(true);
  });

  it('las sesiones antiguas o de casos que ya no existen no rompen nada', () => {
    const vieja = cerrada(a, 70, dia(1));
    delete vieja.encuadre;
    delete vieja.cierre;
    delete vieja.notasPropias;
    const perdida = { ...cerrada(a, 90, dia(2)), casoId: 'ya-no-existe' };
    const sinNota = { ...cerrada(b, 90, dia(2)), nota: null };
    expect(progresoDe([vieja, perdida, sinNota], MIE).mejores).toEqual(new Map([[a, 70]]));
  });

  it('sugiere primero a alguien nuevo y luego el caso con más por mejorar', () => {
    const lista = casosDe('general');
    expect(sugerirCaso(lista, new Map([[a, 50]]))!.id).not.toBe(a);
    expect(sugerirCaso(lista, new Map(lista.map((x) => [x.id, x.id === c ? 40 : 90])))!.id).toBe(c);
  });
});
