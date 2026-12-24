import { casosDe } from '@/cases';
import { ESPECIALIDADES } from '@/cases/schema';
import { fotoRecepcion, LUGAR, luzDe } from '@/centro/lugar';
import { fotoSillon, fotosPaciente } from '@/paciente/fotos';
import { llueveEn } from '@/paciente/vivo';

describe('recepción', () => {
  it('cada objeto queda dentro de la foto', () => {
    for (const k of ['archivo', 'afiche', 'servicio', 'puerta', 'biblioteca', 'supervision', 'agenda', 'tv', 'reloj'] as const) {
      const [x, y, w, h] = LUGAR[k];
      expect(x, k).toBeGreaterThanOrEqual(0);
      expect(y, k).toBeGreaterThanOrEqual(0);
      expect(x + w, k).toBeLessThanOrEqual(100);
      expect(y + h, k).toBeLessThanOrEqual(100);
    }
  });

  it('hay silla y foto para todos los pacientes de cada especialidad', () => {
    for (const e of ESPECIALIDADES) {
      expect(casosDe(e).length, e).toBeLessThanOrEqual(LUGAR.sillas.length);
      expect(fotoSillon(e), e).toBeTruthy();
      for (const c of casosDe(e)) expect(fotosPaciente(c).neutral, c.id).toBeTruthy();
    }
  });

  it('la luz sigue la hora y el clima, y siempre hay foto', () => {
    for (let h = 0; h < 24; h++) {
      const d = new Date(2026, 11, 23, h);
      const luz = luzDe(d);
      expect(fotoRecepcion(luz), luz).toBeTruthy();
      if (h >= 5 && h < 18) expect(luz === 'lluvia').toBe(llueveEn(d));
      else expect(luz).toBe('noche');
    }
  });
});
