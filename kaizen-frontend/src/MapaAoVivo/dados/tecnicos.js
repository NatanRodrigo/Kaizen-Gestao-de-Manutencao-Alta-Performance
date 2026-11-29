// Equipe de manutenção do protótipo (nomes fictícios).
// especialidade: MEC (mecânica), ELE (elétrica), LUB (lubrificação), PRED (preditiva)
// pulseira: identificador do rastreador que vai no pulso (RTLS UWB/BLE no mundo real)

export const TECNICOS = [
  { id: 1, nome: "João Silva", cargo: "Mecânico", especialidade: "MEC", pulseira: "PUL-01", cor: "#2563eb" },
  { id: 2, nome: "Ana Souza", cargo: "Eletricista", especialidade: "ELE", pulseira: "PUL-02", cor: "#db2777" },
  { id: 3, nome: "Carlos Mendes", cargo: "Mecânico", especialidade: "MEC", pulseira: "PUL-03", cor: "#0891b2" },
  { id: 4, nome: "Marcos Lima", cargo: "Lubrificador", especialidade: "LUB", pulseira: "PUL-04", cor: "#d97706" },
  { id: 5, nome: "Beatriz Rocha", cargo: "Técnica de Preditiva", especialidade: "PRED", pulseira: "PUL-05", cor: "#7c3aed" },
  { id: 6, nome: "Rafael Costa", cargo: "Eletricista", especialidade: "ELE", pulseira: "PUL-06", cor: "#059669" },
  { id: 7, nome: "Fernanda Alves", cargo: "Mecânica", especialidade: "MEC", pulseira: "PUL-07", cor: "#e11d48" },
  { id: 8, nome: "Diego Martins", cargo: "Mecânico", especialidade: "MEC", pulseira: "PUL-08", cor: "#4f46e5" },
];

export const iniciais = (nome) =>
  nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

export const primeiroNomeESobrenome = (nome) => {
  const partes = nome.split(" ");
  return partes.length > 1 ? `${partes[0]} ${partes[1][0]}.` : nome;
};
