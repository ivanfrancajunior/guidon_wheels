// Templates próprios da interface web (normalizados e com o placeholder {titulo}).
// Os templates da raiz continuam servindo ao app Streamlit/Python até a migração terminar.
import descricaoCalota from "../templates/descricao_calota.txt?raw";
import descricaoGrupoCalotas from "../templates/descricao_grupo_calotas.txt?raw";
import descricaoGrupoRodas from "../templates/descricao_grupo_rodas.txt?raw";
import descricaoRodaFerro from "../templates/descricao_roda_ferro.txt?raw";

export const TEMPLATES = {
  descricaoRodaFerro,
  descricaoGrupoRodas,
  descricaoCalota,
  descricaoGrupoCalotas,
} as const;
