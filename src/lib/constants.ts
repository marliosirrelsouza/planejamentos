export const CAMPOS: Record<string, string> = {
  'O EU': 'O eu, o outro e o nós', 'CORPO': 'Corpo, gestos e movimentos', 'TRAÇOS': 'Traços, sons, cores e formas',
  'ESCUTA': 'Escuta, fala, pensamento e imaginação', 'ESPAÇOS': 'Espaços, tempos, quantidades, relações e transformações'
};
export const FAIXAS = ['0 a 6 meses', '7 a 12 meses', '1 a 2 anos', '2 a 3 anos'];
export const CATS = ['Equilíbrio','Coordenação motora ampla','Coordenação motora fina','Deslocamentos','Engatinhar','Rastejar','Rolar','Caminhar','Correr','Saltar','Pular','Arremessar','Chutar','Agarrar','Lançar','Subir e descer','Esquema corporal','Orientação espacial',
  'Exploração de texturas','Exploração de sons','Percepção visual','Consciência corporal','Expressão corporal','Ritmo e musicalidade','Danças e movimentos','Imitação de animais','Brincadeiras simbólicas','Circuitos motores','Brincadeiras com bolas','Brincadeiras com tecidos','Exploração de obstáculos'];
export const NIVEIS = ['Baixo', 'Médio', 'Alto'];
export const FORMATOS = ['Individual', 'Em duplas', 'Em grupo', 'Ambos'];
export const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const campoName = (k?: string) => (k && CAMPOS[k]) || k || '';
