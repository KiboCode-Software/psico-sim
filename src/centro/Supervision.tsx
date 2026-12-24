import { ir } from '@/app/router';
import { Docente } from '@/teacher/Docente';

export function Supervision() {
  return <Docente volver={() => ir('/')} />;
}
