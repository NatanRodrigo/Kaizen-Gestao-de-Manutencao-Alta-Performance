// Popula o banco de DESENVOLVIMENTO pela própria API (backend rodando em localhost:8080).
// Uso (na pasta pcm_java):  node dev/popular-banco.mjs
// Só cadastra o que ainda não existe, então pode rodar mais de uma vez.
//
// Senha dos usuários de teste: SENHA_TESTE abaixo. Não use em produção.

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const API = process.env.API_URL ?? "http://localhost:8080";
const SENHA_TESTE = "kaizen-dev-123";
const aqui = dirname(fileURLToPath(import.meta.url));

// Mesma equipe do Mapa ao Vivo (kaizen-frontend/src/MapaAoVivo/dados/tecnicos.js)
const USUARIOS = [
  { nomeCompleto: "João Silva", nomeLogin: "joao.silva", cargo: "Mecânico" },
  { nomeCompleto: "Paula Ribeiro", nomeLogin: "paula.ribeiro", cargo: "Supervisor de Manutenção" },
  { nomeCompleto: "Ana Souza", nomeLogin: "ana.souza", cargo: "Eletricista" },
  { nomeCompleto: "Carlos Mendes", nomeLogin: "carlos.mendes", cargo: "Mecânico" },
  { nomeCompleto: "Marcos Lima", nomeLogin: "marcos.lima", cargo: "Lubrificador" },
  { nomeCompleto: "Beatriz Rocha", nomeLogin: "beatriz.rocha", cargo: "Técnica de Preditiva" },
  { nomeCompleto: "Rafael Costa", nomeLogin: "rafael.costa", cargo: "Eletricista" },
  { nomeCompleto: "Fernanda Alves", nomeLogin: "fernanda.alves", cargo: "Mecânica" },
  { nomeCompleto: "Diego Martins", nomeLogin: "diego.martins", cargo: "Mecânico" },
];

const PECAS = [
  { codigoPeca: "ROL-6205", nomePeca: "Rolamento 6205 2RS", fabricante: "SKF", quantidadeEstoque: 24 },
  { codigoPeca: "ROL-22216", nomePeca: "Rolamento autocompensador 22216", fabricante: "FAG", quantidadeEstoque: 6 },
  { codigoPeca: "COR-A60", nomePeca: "Correia em V A60", fabricante: "Gates", quantidadeEstoque: 15 },
  { codigoPeca: "CAN-200", nomePeca: "Caneca plástica 200 mm (elevador)", fabricante: "Tapco", quantidadeEstoque: 120 },
  { codigoPeca: "OLE-ISO220", nomePeca: "Óleo de engrenagem ISO VG 220 (20 L)", fabricante: "Mobil", quantidadeEstoque: 8 },
  { codigoPeca: "GRX-EP2", nomePeca: "Graxa EP2 (balde 18 kg)", fabricante: "Shell", quantidadeEstoque: 5 },
  { codigoPeca: "MAT-PEL-6", nomePeca: "Matriz da peletizadora 6 mm", fabricante: "CPM", quantidadeEstoque: 2 },
  { codigoPeca: "SEN-IND-18", nomePeca: "Sensor indutivo M18", fabricante: "Sick", quantidadeEstoque: 10 },
];

async function obter(caminho) {
  const r = await fetch(`${API}${caminho}`);
  if (!r.ok) throw new Error(`GET ${caminho}: ${r.status}`);
  return r.json();
}

async function enviarJson(caminho, corpo) {
  const r = await fetch(`${API}${caminho}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
  if (!r.ok) throw new Error(`POST ${caminho}: ${r.status} ${await r.text()}`);
  return r.json();
}

async function equipamentos() {
  const existentes = await obter("/equipamentos");
  if (existentes.length) return console.log(`Equipamentos: já existem ${existentes.length}, nada a fazer`);
  const lista = JSON.parse(readFileSync(resolve(aqui, "../../bancoJson/listaEquipamentos.json"), "utf-8"));
  const salvos = await enviarJson("/equipamentos/lote", lista);
  console.log(`Equipamentos: ${salvos.length} cadastrados`);
}

async function usuarios() {
  const existentes = new Set((await obter("/api/usuarios")).map((u) => u.nomeLogin));
  let novos = 0;
  for (const u of USUARIOS) {
    if (existentes.has(u.nomeLogin)) continue;
    const form = new FormData();
    form.append("nomeCompleto", u.nomeCompleto);
    form.append("nomeLogin", u.nomeLogin);
    form.append("senha", SENHA_TESTE);
    form.append("cargo", u.cargo);
    form.append("emailEmpresarial", `${u.nomeLogin}@kaizen.test`);
    form.append("gestor", "Paula Ribeiro");
    const r = await fetch(`${API}/api/usuarios`, { method: "POST", body: form });
    if (!r.ok) throw new Error(`POST /api/usuarios (${u.nomeLogin}): ${r.status} ${await r.text()}`);
    novos += 1;
  }
  console.log(`Usuários: ${novos} cadastrados (${existentes.size} já existiam)`);
}

async function pecas() {
  const existentes = new Set((await obter("/api/pecas")).map((p) => p.codigoPeca));
  const faltando = PECAS.filter((p) => !existentes.has(p.codigoPeca)).map((p) => ({
    ...p,
    dataUltimaEntrada: new Date().toISOString().slice(0, 10),
  }));
  if (faltando.length) await enviarJson("/api/pecas/lote", faltando);
  console.log(`Peças: ${faltando.length} cadastradas (${existentes.size} já existiam)`);
}

try {
  await equipamentos();
  await usuarios();
  await pecas();
} catch (erro) {
  console.error(`Falhou: ${erro.message}`);
  console.error(`O backend está rodando em ${API}?`);
  process.exitCode = 1;
}
