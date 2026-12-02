package br.unifor.abeia.service;

import br.unifor.abeia.model.Alerta;
import br.unifor.abeia.model.Colmeia;
import br.unifor.abeia.model.Inspecao;
import br.unifor.abeia.repository.AlertaRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

/**
 * Alertas inteligentes: transforma o resultado de uma inspeção em um alerta.
 *
 * Regras (simples de propósito):
 *  1. Inspeção "critico" ou "atencao" -> abre (ou atualiza) o alerta automático da colmeia.
 *  2. Inspeção "normal" -> se havia alerta automático ativo, marca como resolvido.
 *
 * Cada colmeia tem no máximo UM alerta automático, com id fixo "auto-{colmeiaId}".
 * Assim, inspeções repetidas não enchem a lista de alertas duplicados.
 */
@Service
public class AlertaInteligenteService {

    private final AlertaRepository alertaRepository;

    public AlertaInteligenteService(AlertaRepository alertaRepository) {
        this.alertaRepository = alertaRepository;
    }

    public void avaliarInspecao(Inspecao inspecao, Colmeia colmeia) {
        String status = inspecao.getStatus();
        String idAlerta = "auto-" + colmeia.getId();

        if ("critico".equals(status) || "atencao".equals(status)) {
            alertaRepository.salvar(montarAlerta(idAlerta, inspecao, colmeia));
            return;
        }

        // Regra 2: colmeia voltou ao normal -> resolve o alerta automático que estava aberto.
        Optional<Alerta> existente = alertaRepository.buscarPorId(idAlerta);
        existente.filter(alerta -> "ativo".equals(alerta.getEstado())).ifPresent(alerta -> {
            alerta.setEstado("resolvido");
            alertaRepository.salvar(alerta);
        });
    }

    private Alerta montarAlerta(String id, Inspecao inspecao, Colmeia colmeia) {
        boolean critico = "critico".equals(inspecao.getStatus());
        String titulo = critico
                ? "Problema crítico na " + colmeia.getNome()
                : "Ponto de atenção na " + colmeia.getNome();

        List<String> pragas = inspecao.getPragas();
        String sinais = (pragas == null || pragas.isEmpty())
                ? "sem sintomas específicos marcados"
                : "sinais observados: " + String.join(", ", pragas);

        String data = formatarData(inspecao.getData());
        String motivo = "Gerado automaticamente pela inspeção de " + data + " ("
                + sinais + "). "
                + (critico ? "Revise a colmeia o quanto antes." : "Acompanhe na próxima visita.");

        return new Alerta(id, titulo, titulo, colmeia.getNome(), "Agora", data,
                inspecao.getStatus(), "ativo", motivo, List.of(colmeia.getNome()), colmeia.getId());
    }

    /** "2026-12-01" -> "01/12/2026"; outros formatos ficam como vieram. */
    private String formatarData(String data) {
        if (data == null) return "";
        return data.matches("\\d{4}-\\d{2}-\\d{2}") ? data.substring(8) + "/" + data.substring(5, 7) + "/" + data.substring(0, 4) : data;
    }
}
