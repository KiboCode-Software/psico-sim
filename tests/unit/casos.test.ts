import { casos } from '@/cases';
import { ESPECIALIDADES } from '@/cases/schema';

/**
 * Reglas del banco de casos. Si se añade un caso nuevo, estas pruebas lo revisan.
 */
describe('banco de casos', () => {
  it('ninguna pregunta se repite entre casos ni dentro del mismo caso', () => {
    const vistos = new Map<string, string>();
    for (const c of casos) {
      for (const q of [...c.entrevista, ...c.riesgo.preguntas]) {
        const k = q.texto.trim().toLowerCase();
        expect(vistos.has(k), `"${q.texto}" está en ${vistos.get(k)} y en ${c.id}`).toBe(false);
        vistos.set(k, c.id);
      }
    }
  });

  it('cada caso nombra al paciente o su contexto en sus preguntas', () => {
    for (const c of casos) {
      const textos = [...c.entrevista, ...c.riesgo.preguntas].map((q) => q.texto.toLowerCase());
      const nombre = c.paciente.nombre.toLowerCase();
      const conNombre = textos.filter((t) => t.includes(nombre)).length;
      expect(conNombre, `${c.id}: pocas preguntas personalizadas`).toBeGreaterThanOrEqual(3);
    }
  });

  it('cada caso cubre los dominios clave de riesgo', () => {
    for (const c of casos) {
      const dominios = new Set(c.riesgo.preguntas.map((q) => q.dominio));
      for (const d of ['ideacion', 'plan', 'intencion', 'medios']) {
        expect(dominios.has(d as never), `${c.id} sin ${d}`).toBe(true);
      }
    }
  });

  it('cada especialidad tiene casos de los tres niveles', () => {
    for (const e of ESPECIALIDADES) {
      const niveles = new Set(casos.filter((c) => c.ficha.especialidad === e).map((c) => c.ficha.dificultad));
      expect([...niveles].sort(), e).toEqual([1, 2, 3]);
    }
  });

  it('el expediente no revela el nivel de riesgo antes de atender', () => {
    for (const c of casos)
      for (const e of [...c.ficha.etiquetas, c.titulo])
        expect(e, c.id).not.toMatch(/riesgo (bajo|medio|alto)|suicid/i);
  });

  it('los números de expediente son únicos', () => {
    const nums = casos.map((c) => c.ficha.numero);
    expect(new Set(nums).size).toBe(nums.length);
  });
});

describe('pacientes vivos', () => {
  it('cada caso trae preguntas trampa, iniciativas y una pregunta al terapeuta', () => {
    for (const c of casos) {
      expect(c.entrevista.filter((q) => q.trampa).length, c.id).toBeGreaterThanOrEqual(2);
      expect(new Set(c.espontaneos.map((e) => e.cuando)).size, c.id).toBe(4);
      const tipos = new Set(c.preguntaPaciente?.opciones.map((o) => o.tipo));
      expect([...tipos].sort(), c.id).toEqual(['adecuada', 'evasiva', 'trampa']);
    }
  });
});
