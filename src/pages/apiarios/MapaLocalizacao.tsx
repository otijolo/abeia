import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerUrl from '../../assets/figma/marcador.svg'
import styles from '../../components/ui/MapPreview.module.css'
import { coordenadasDoApiario } from '../../data/coordenadas'
import localizacoes from '../../data/localizacoes.json'

type LocalizacaoUf = { centro: number[]; cidades: Partial<Record<string, number[]>> }
const localizacoesPorUf: Partial<Record<string, LocalizacaoUf>> = localizacoes

export default function MapaLocalizacao({ uf, cidade, latitude, longitude, onMover, className, to, statusLegenda }: {
  uf: string
  cidade: string
  latitude: string
  longitude: string
  onMover?: (latitude: string, longitude: string) => void
  className?: string
  to?: string
  statusLegenda?: string
}) {
  const container = useRef<HTMLDivElement>(null)
  const mapa = useRef<L.Map | null>(null)
  const ultimoPontoArrastado = useRef<[number, number] | null>(null)
  const estado = localizacoesPorUf[uf]
  const pontoCidade = estado && Object.hasOwn(estado.cidades, cidade) ? estado.cidades[cidade] : undefined
  const pontoApiario = coordenadasDoApiario({ latitude, longitude })
  const [lat, lng] = pontoApiario ?? pontoCidade ?? estado?.centro ?? [-14, -52]
  const zoom = pontoApiario ? 15 : pontoCidade ? 12 : estado ? 6 : 4
  const temPontoExato = pontoApiario !== null
  const rotulo = temPontoExato
    ? 'Coordenadas do apiário'
    : pontoCidade ? `Centro de ${cidade} – ${uf}` : `Mapa de ${estado ? uf : 'Brasil'}`

  useEffect(() => {
    const elemento = container.current
    if (!elemento) return
    const instancia = L.map(elemento, {
      inertia: false,
      dragging: Boolean(onMover),
      zoomControl: false,
      scrollWheelZoom: onMover ? 'center' : false,
      doubleClickZoom: false,
      touchZoom: onMover ? 'center' : false,
      boxZoom: false,
      keyboard: false,
    })
    mapa.current = instancia
    if (onMover) instancia.on('drag', () => {
      const centro = instancia.getCenter().wrap()
      const latitude = centro.lat.toFixed(5)
      const longitude = centro.lng.toFixed(5)
      ultimoPontoArrastado.current = [Number(latitude), Number(longitude)]
      onMover(latitude, longitude)
    })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(instancia)
    const observer = new ResizeObserver(() => instancia.invalidateSize())
    observer.observe(elemento)
    return () => {
      observer.disconnect()
      instancia.remove()
      mapa.current = null
      ultimoPontoArrastado.current = null
    }
  }, [onMover])

  useEffect(() => {
    const instancia = mapa.current
    if (!instancia) return
    const pontoArrastado = ultimoPontoArrastado.current
    // A atualização dos campos pelo arraste não deve mover o mapa de volta nem mudar o zoom.
    if (temPontoExato && pontoArrastado?.[0] === lat && pontoArrastado[1] === lng) return
    ultimoPontoArrastado.current = null
    instancia.setView([lat, lng], zoom, { animate: false })
    if (!onMover && temPontoExato) {
      const pin = L.marker([lat, lng], {
        icon: L.icon({ iconUrl: markerUrl, iconSize: [32, 40], iconAnchor: [16, 40] }),
        alt: 'Localização do apiário',
        interactive: false,
        keyboard: false,
      }).addTo(instancia)
      return () => { pin.remove() }
    }
  }, [lat, lng, zoom, temPontoExato, onMover])

  return (
    <figure className={styles.preview} aria-label={rotulo}>
      <div className={styles.mapFrame}>
        <div ref={container} className={[styles.liveMap, className].filter(Boolean).join(' ')} />
        {to && <Link to={to} className={styles.mapLink} aria-label="Abrir mapa dos apiários" />}
        {onMover && <img className={styles.centerPin} src={markerUrl} alt="" />}
      </div>
      <figcaption className={styles.caption}>
        {onMover ? rotulo + '. Arraste o mapa para ajustar o pino.' : temPontoExato ? rotulo : rotulo + '. Apiário sem coordenadas cadastradas.'}
        {statusLegenda !== undefined && <span role="status">{statusLegenda ? " " + statusLegenda : ""}</span>}
      </figcaption>
    </figure>
  )
}
