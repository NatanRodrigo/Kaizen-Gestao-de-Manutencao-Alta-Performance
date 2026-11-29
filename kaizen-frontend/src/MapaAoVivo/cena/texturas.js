import * as THREE from "three";

// Texto pintado no piso (sem baixar fontes 3D): desenha num canvas e vira textura.
export function criarTexturaTexto(texto, { cor = "#5b6b8a", peso = 700, tamanho = 96 } = {}) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const fonte = `${peso} ${tamanho}px Poppins, "Segoe UI", sans-serif`;
  ctx.font = fonte;
  const espacamento = tamanho * 0.08;
  const larguraTexto = [...texto].reduce((s, ch) => s + ctx.measureText(ch).width + espacamento, 0);
  canvas.width = Math.ceil(larguraTexto + tamanho * 0.6);
  canvas.height = Math.ceil(tamanho * 1.4);

  ctx.font = fonte;
  ctx.fillStyle = cor;
  ctx.textBaseline = "middle";
  let x = tamanho * 0.3;
  for (const ch of texto) {
    ctx.fillText(ch, x, canvas.height / 2);
    x += ctx.measureText(ch).width + espacamento;
  }

  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  return { textura, proporcao: canvas.width / canvas.height };
}
