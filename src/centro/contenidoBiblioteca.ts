import { t } from '@/i18n';

/** Contenido de la biblioteca. Añadir entradas aquí las muestra sin tocar la vista. */
export const LINEAS = [
  {
    nombre: 'Línea 106',
    detalle:
      'Orientación, apoyo psicológico inicial e intervención en crisis. Gratuita, confidencial, 24 horas, 7 días.',
  },
  {
    nombre: 'Línea 123',
    detalle: 'Número único de emergencias. Úsalo cuando el riesgo es inminente.',
  },
];

export const GUIAS = [
  {
    titulo: 'Guía de práctica clínica para la prevención, diagnóstico y tratamiento de la ideación y/o conducta suicida',
    fuente: 'Ministerio de Salud y Protección Social · IETS, 2017',
    url: 'https://www.minsalud.gov.co/sites/rid/Lists/BibliotecaDigital/RIDE/DE/CA/gpc-profesionales-conducta-suicida.pdf',
  },
  {
    titulo: 'Guía de intervención mhGAP para servicios no especializados (versión 2.0)',
    fuente: 'OPS / OMS, 2017',
    url: 'https://www.paho.org/es/documents/temas/salud-mental-atencion-primaria',
  },
  {
    titulo: 'Ley 1090 de 2006: Código Deontológico y Bioético de la Psicología',
    fuente: 'Congreso de la República de Colombia',
    url: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=66205',
  },
  {
    titulo: 'Directorio de líneas territoriales de salud mental',
    fuente: 'Ministerio de Salud y Protección Social',
    url: t.ayuda.urlMinsalud,
  },
];

export const GLOSARIO = [
  {
    termino: 'Problema principal',
    definicion: 'La dificultad central que trae la persona, descrita en términos observables y en sus propias palabras.',
  },
  {
    termino: 'Factores predisponentes',
    definicion: 'Condiciones previas que aumentan la vulnerabilidad: historia, temperamento, episodios anteriores.',
  },
  {
    termino: 'Factores precipitantes',
    definicion: 'Lo que desencadenó el problema en este momento: cambios, pérdidas, eventos recientes.',
  },
  {
    termino: 'Factores mantenedores',
    definicion: 'Lo que hace que el problema siga presente: conductas de evitación, rumiación, contexto.',
  },
  {
    termino: 'Factores protectores',
    definicion: 'Recursos personales y de la red de apoyo que reducen el riesgo y favorecen el cambio.',
  },
];
