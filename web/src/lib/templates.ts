// Os templates continuam na pasta /templates da raiz do repositório (fonte única).
// O Vite inlina o conteúdo no bundle como string via ?raw.
import descricaoCalota from "../../../templates/descricao_calota.txt?raw";
import descricaoGrupoCalotas from "../../../templates/descricao_grupo_calotas.txt?raw";
import descricaoGrupoRodas from "../../../templates/descricao_grupo_rodas.txt?raw";
import descricaoRodaFerro from "../../../templates/descricao_roda_ferro.txt?raw";

export const TEMPLATES = {
  descricaoRodaFerro,
  descricaoGrupoRodas,
  descricaoCalota,
  descricaoGrupoCalotas,
} as const;
