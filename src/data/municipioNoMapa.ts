import limitesPorUf from './limitesPorUf.json' with { type: 'json' }

type Ponto = [longitude: number, latitude: number]
type Limites = [oeste: number, sul: number, leste: number, norte: number]
type Poligono = [limites: Limites, aneis: Ponto[][]]
type Municipio = [cidade: string, limites: Limites, poligonos: Poligono[]]

const malhas = new Map<string, Promise<Municipio[]>>()

function carregarMalha(uf: string) {
  let malha = malhas.get(uf)
  if (!malha) {
    malha = fetch(`/malhas-municipais/${uf}.json`)
      .then((resposta) => {
        if (!resposta.ok) throw new Error('Não foi possível carregar a malha municipal.')
        return resposta.json() as Promise<Municipio[]>
      })
      .catch((erro: unknown) => {
        malhas.delete(uf)
        throw erro
      })
    malhas.set(uf, malha)
  }
  return malha
}

function nosLimites([lng, lat]: Ponto, [oeste, sul, leste, norte]: number[]) {
  return lng >= oeste && lng <= leste && lat >= sul && lat <= norte
}

function dentroDoAnel([lng, lat]: Ponto, anel: Ponto[]) {
  let dentro = false
  for (let i = 1; i < anel.length; i++) {
    const [x1, y1] = anel[i - 1]
    const [x2, y2] = anel[i]
    if ((y1 > lat) !== (y2 > lat) && lng < x1 + (x2 - x1) * (lat - y1) / (y2 - y1)) {
      dentro = !dentro
    }
  }
  return dentro
}

// Malhas municipais simplificadas do IBGE, consultadas localmente com as coordenadas do ponto.
export async function municipioNoMapa(latitude: number, longitude: number) {
  const ponto: Ponto = [longitude, latitude]
  const candidatas = Object.entries(limitesPorUf).filter(([, limites]) => nosLimites(ponto, limites))
  const resultados = await Promise.allSettled(candidatas.map(async ([uf]) => {
    const municipios = await carregarMalha(uf)
    const municipio = municipios.find(([, limites, poligonos]) =>
      nosLimites(ponto, limites) && poligonos.some(([caixa, [contorno, ...vazios]]) =>
        nosLimites(ponto, caixa) && dentroDoAnel(ponto, contorno) &&
        !vazios.some((vazio) => dentroDoAnel(ponto, vazio)),
      ),
    )
    return municipio ? { uf, cidade: municipio[0] } : null
  }))
  for (const resultado of resultados) {
    if (resultado.status === 'fulfilled' && resultado.value) return resultado.value
  }
  if (resultados.some((resultado) => resultado.status === 'rejected')) {
    throw new Error('Não foi possível consultar a malha municipal.')
  }
  return null
}
